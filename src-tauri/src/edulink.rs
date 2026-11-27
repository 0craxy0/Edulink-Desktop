//! Edulink One JSON-RPC client, exposed to the UI as Tauri commands.
//!
//! Ported from the client in https://github.com/carpet/edulink
//! (custom_components/edulink/api.py). Edulink has no public API: these are
//! the same calls the Edulink website makes, so they may change without notice.
//!
//! The HTTP requests are made here in Rust rather than in the webview, so the
//! auth token never reaches page JavaScript and CORS does not apply.

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder};
use tokio::sync::Mutex;

const PROVISIONING_URL: &str = "https://provisioning.edulinkone.com/";
const KEYRING_SERVICE: &str = "EdulinkDesktop";
const CONFIG_FILE: &str = "account.json";

// Errors come back as HTTP 200 with result.success = false.
const ERR_NOT_LOGGED_IN: &str = "You are not logged in";
const ERR_NO_AUTHTOKEN: &str = "Authtoken not present";
const ERR_NOT_AUTHORISED: &str = "You are not authorised";
const ERR_LOGIN_FAILED: &str = "Login failed";

/// Methods the UI may call through `call`. Everything except
/// HomeworkCompleted only reads data.
const ALLOWED_METHODS: &[&str] = &[
    "EduLink.Timetable",
    "EduLink.Homework",
    "EduLink.HomeworkDetails",
    "EduLink.HomeworkCompleted",
    "EduLink.Catering",
    "EduLink.Achievement",
    "EduLink.Behaviour",
    "EduLink.AchievementBehaviourLookups",
    "EduLink.Attendance",
    "EduLink.Clubs",
    "EduLink.Status",
];

#[derive(Debug, Serialize)]
#[serde(tag = "kind", content = "message")]
pub enum ApiError {
    Connection(String),
    RateLimited(String),
    Auth(String),
    Permission(String),
    SchoolNotFound(String),
    SessionExpired(String),
    Other(String),
}

impl ApiError {
    fn message(&self) -> &str {
        match self {
            ApiError::Connection(m)
            | ApiError::RateLimited(m)
            | ApiError::Auth(m)
            | ApiError::Permission(m)
            | ApiError::SchoolNotFound(m)
            | ApiError::SessionExpired(m)
            | ApiError::Other(m) => m,
        }
    }
}

struct Session {
    server: String,
    establishment_id: String,
    username: String,
    /// None for Google/Microsoft sign-in: those sessions cannot be renewed
    /// silently, so the user is asked to sign in again when one expires.
    password: Option<String>,
    token: Option<String>,
}

type SsoResult = Result<(String, Option<String>), String>;

pub struct AppState {
    http: reqwest::Client,
    session: Mutex<Option<Session>>,
    /// The sign-in window currently waiting for Edulink's idp_token:
    /// (window generation, channel back to the waiting command).
    sso: std::sync::Mutex<Option<(u32, tokio::sync::oneshot::Sender<SsoResult>)>>,
    sso_gen: AtomicU32,
    /// The last successful login result (minus the token), so a window
    /// reopened from the tray can carry on without signing in again.
    last_login: Mutex<Option<Value>>,
}

/// A normal Edge user agent, so Google treats the sign-in window like a browser.
const BROWSER_UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";

/// Non-secret account details kept between runs. The password, if remembered,
/// lives in the OS credential store (Windows Credential Manager), not here.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SavedAccount {
    pub school_code: String,
    pub school_name: String,
    pub server: String,
    pub establishment_id: String,
    pub username: String,
    #[serde(default)]
    pub has_password: bool,
    /// "password", "google" or "microsoft".
    #[serde(default)]
    pub method: String,
    /// Edulink's single sign-on link, for Google/Microsoft accounts.
    #[serde(default)]
    pub sso_url: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct SchoolInfo {
    server: String,
    establishment_id: String,
    name: String,
    idp_only: bool,
    google: Option<String>,
    microsoft: Option<String>,
}

/// Normalise a server URL so that "?method=X" can be appended.
fn server_url(server: &str) -> String {
    let mut s = server.trim_end_matches('/').to_string();
    if !s.ends_with("/api") {
        s.push_str("/api");
    }
    s.push('/');
    s
}

async fn post(
    http: &reqwest::Client,
    url: &str,
    method: &str,
    params: Value,
    token: Option<&str>,
) -> Result<Value, ApiError> {
    let payload = json!({
        "jsonrpc": "2.0",
        "id": "1",
        "uuid": uuid::Uuid::new_v4().to_string(),
        "method": method,
        "params": params,
    });
    let mut req = http
        .post(format!("{url}?method={method}"))
        .header("X-API-Method", method)
        .json(&payload);
    if let Some(t) = token {
        req = req.bearer_auth(t);
    }

    let resp = req
        .send()
        .await
        .map_err(|e| ApiError::Connection(format!("{method}: {e}")))?;
    if resp.status().as_u16() == 429 {
        let wait = resp
            .headers()
            .get("Retry-After")
            .and_then(|v| v.to_str().ok())
            .unwrap_or("")
            .to_string();
        return Err(ApiError::RateLimited(if wait.is_empty() {
            "Edulink asked us to slow down. Try again in a few minutes.".into()
        } else {
            format!("Edulink asked us to slow down. Retry after {wait}.")
        }));
    }
    let resp = resp
        .error_for_status()
        .map_err(|e| ApiError::Connection(format!("{method}: {e}")))?;
    let body: Value = resp
        .json()
        .await
        .map_err(|e| ApiError::Connection(format!("{method}: {e}")))?;

    let result = match body.get("result") {
        Some(r) if r.is_object() => r.clone(),
        _ => {
            return Err(ApiError::Connection(format!(
                "{method}: malformed response"
            )))
        }
    };
    if result
        .get("success")
        .and_then(Value::as_bool)
        .unwrap_or(false)
    {
        return Ok(result);
    }
    let error = result
        .get("error")
        .and_then(Value::as_str)
        .unwrap_or("unknown error")
        .to_string();
    if error.starts_with(ERR_NOT_LOGGED_IN) || error.starts_with(ERR_NO_AUTHTOKEN) {
        return Err(ApiError::SessionExpired(error));
    }
    if error.starts_with(ERR_NOT_AUTHORISED) {
        return Err(ApiError::Permission(format!("{method}: {error}")));
    }
    if method == "EduLink.Login" && error.starts_with(ERR_LOGIN_FAILED) {
        return Err(ApiError::Auth(error));
    }
    Err(ApiError::Other(format!("{method}: {error}")))
}

async fn do_login(http: &reqwest::Client, s: &Session) -> Result<Value, ApiError> {
    let Some(password) = s.password.as_deref() else {
        return Err(ApiError::Auth(
            "Your Edulink session has expired. Please sign in again.".into(),
        ));
    };
    post(
        http,
        &s.server,
        "EduLink.Login",
        json!({
            "establishment_id": s.establishment_id,
            "from_app": false,
            "username": s.username,
            "password": password,
        }),
        None,
    )
    .await
}

/// Log in again unless another request already replaced the stale token.
async fn relogin(state: &AppState, stale: Option<&str>) -> Result<String, ApiError> {
    let mut guard = state.session.lock().await;
    let s = guard
        .as_mut()
        .ok_or_else(|| ApiError::Auth("Not signed in".into()))?;
    if let Some(t) = &s.token {
        if Some(t.as_str()) != stale {
            return Ok(t.clone());
        }
    }
    let result = do_login(&state.http, s).await?;
    let token = result
        .get("authtoken")
        .and_then(Value::as_str)
        .ok_or_else(|| ApiError::Auth("Login returned no auth token".into()))?
        .to_string();
    s.token = Some(token.clone());
    Ok(token)
}

/// Strip the token before handing the login result to the UI.
fn public_login(mut result: Value) -> Value {
    if let Some(obj) = result.as_object_mut() {
        obj.remove("authtoken");
    }
    result
}

fn config_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|d| d.join(CONFIG_FILE))
}

fn read_saved(app: &AppHandle) -> Option<SavedAccount> {
    let path = config_path(app)?;
    let text = std::fs::read_to_string(path).ok()?;
    serde_json::from_str(&text).ok()
}

fn write_saved(app: &AppHandle, acct: &SavedAccount) {
    if let Some(path) = config_path(app) {
        if let Some(dir) = path.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        if let Ok(text) = serde_json::to_string_pretty(acct) {
            let _ = std::fs::write(path, text);
        }
    }
}

fn keyring_entry(username: &str, establishment_id: &str) -> Option<keyring::Entry> {
    keyring::Entry::new(KEYRING_SERVICE, &format!("{username}@{establishment_id}")).ok()
}

// ------------------------------------------------------------------ commands

/// Resolve a school code or postcode to its server, then fetch its name.
#[tauri::command]
async fn find_school(state: State<'_, AppState>, code: String) -> Result<SchoolInfo, ApiError> {
    let code = code.trim().to_string();
    if code.is_empty() {
        return Err(ApiError::SchoolNotFound(
            "Enter your school code or postcode.".into(),
        ));
    }
    let result = post(
        &state.http,
        PROVISIONING_URL,
        "School.FromCode",
        json!({ "code": code }),
        None,
    )
    .await
    .map_err(|e| match e {
        ApiError::Connection(_) | ApiError::RateLimited(_) => e,
        other => ApiError::SchoolNotFound(other.message().to_string()),
    })?;

    let school = result.get("school").cloned().unwrap_or(Value::Null);
    let server = school.get("server").and_then(Value::as_str).unwrap_or("");
    let id = match school.get("school_id") {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => n.to_string(),
        _ => String::new(),
    };
    if server.is_empty() || id.is_empty() {
        return Err(ApiError::SchoolNotFound(format!(
            "No Edulink school found for \"{code}\"."
        )));
    }
    let server = server_url(server);

    let details = post(
        &state.http,
        &server,
        "EduLink.SchoolDetails",
        json!({ "establishment_id": id, "from_app": false }),
        None,
    )
    .await
    .unwrap_or(Value::Null);
    let est = details.get("establishment").cloned().unwrap_or(Value::Null);
    let idp = est.get("idp_login").cloned().unwrap_or(Value::Null);
    let link = |keys: &[&str]| {
        keys.iter()
            .find_map(|k| idp.get(*k).and_then(Value::as_str))
            .filter(|u| !u.is_empty())
            .map(str::to_string)
    };
    Ok(SchoolInfo {
        google: link(&["google"]),
        microsoft: link(&["microsoftonline", "microsoft"]),
        server,
        establishment_id: id,
        name: est
            .get("name")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string(),
        idp_only: est
            .get("idp_only")
            .and_then(Value::as_bool)
            .unwrap_or(false),
    })
}

#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn login(
    app: AppHandle,
    state: State<'_, AppState>,
    school_code: String,
    school_name: String,
    server: String,
    establishment_id: String,
    username: String,
    password: String,
    remember: bool,
) -> Result<Value, ApiError> {
    let mut session = Session {
        server: server_url(&server),
        establishment_id: establishment_id.clone(),
        username: username.trim().to_string(),
        password: Some(password),
        token: None,
    };
    let result = do_login(&state.http, &session).await?;
    let token = result
        .get("authtoken")
        .and_then(Value::as_str)
        .ok_or_else(|| ApiError::Auth("Login returned no auth token".into()))?
        .to_string();
    session.token = Some(token);

    let mut has_password = false;
    if let Some(entry) = keyring_entry(&session.username, &establishment_id) {
        if remember {
            has_password = entry
                .set_password(session.password.as_deref().unwrap_or(""))
                .is_ok();
        } else {
            let _ = entry.delete_credential();
        }
    }
    write_saved(
        &app,
        &SavedAccount {
            school_code,
            school_name,
            server: session.server.clone(),
            establishment_id,
            username: session.username.clone(),
            has_password,
            method: "password".into(),
            sso_url: None,
        },
    );

    *state.session.lock().await = Some(session);
    let public = public_login(result);
    *state.last_login.lock().await = Some(public.clone());
    Ok(public)
}

/// The account saved from the last sign-in, if any.
#[tauri::command]
fn saved_account(app: AppHandle) -> Option<SavedAccount> {
    read_saved(&app)
}

/// Sign in with the saved account and the password from the credential store.
#[tauri::command]
async fn resume(app: AppHandle, state: State<'_, AppState>) -> Result<Value, ApiError> {
    let acct = read_saved(&app).ok_or_else(|| ApiError::Auth("No saved account".into()))?;
    let password = keyring_entry(&acct.username, &acct.establishment_id)
        .and_then(|e| e.get_password().ok())
        .ok_or_else(|| ApiError::Auth("No saved password".into()))?;
    let mut session = Session {
        server: server_url(&acct.server),
        establishment_id: acct.establishment_id.clone(),
        username: acct.username.clone(),
        password: Some(password),
        token: None,
    };
    let result = do_login(&state.http, &session).await?;
    session.token = result
        .get("authtoken")
        .and_then(Value::as_str)
        .map(str::to_string);
    if session.token.is_none() {
        return Err(ApiError::Auth("Login returned no auth token".into()));
    }
    *state.session.lock().await = Some(session);
    let public = public_login(result);
    *state.last_login.lock().await = Some(public.clone());
    Ok(public)
}

/// Call an authenticated Edulink method, logging in again once if the
/// session has expired (Edulink sessions end after about two idle hours).
#[tauri::command]
async fn call(
    state: State<'_, AppState>,
    method: String,
    params: Value,
) -> Result<Value, ApiError> {
    if !ALLOWED_METHODS.contains(&method.as_str()) {
        return Err(ApiError::Other(format!("{method} is not allowed")));
    }
    let state = state.inner();
    let current = {
        let guard = state.session.lock().await;
        let s = guard
            .as_ref()
            .ok_or_else(|| ApiError::Auth("Not signed in".into()))?;
        (s.server.clone(), s.token.clone())
    };
    let (url, token) = match current {
        (url, Some(t)) => (url, t),
        (url, None) => (url, relogin(state, None).await?),
    };

    match post(&state.http, &url, &method, params.clone(), Some(&token)).await {
        Err(ApiError::SessionExpired(_)) => {
            let fresh = relogin(state, Some(&token)).await?;
            match post(&state.http, &url, &method, params, Some(&fresh)).await {
                Err(ApiError::SessionExpired(e)) => Err(ApiError::Other(format!(
                    "{method}: rejected straight after login: {e}"
                ))),
                other => other,
            }
        }
        other => other,
    }
}

// ------------------------------------------------------------ single sign-on
//
// How the Edulink One app does it (from its own source): the school's
// SchoolDetails gives an idp_login link per provider. After the user signs in
// with Google or Microsoft, Edulink sends the browser back to
// https://<...>.edulinkone.com/#!/login?idp_token=...&server=... and the app
// exchanges that one-time token with EduLink.LoginFromIDP.
//
// We open the link in a separate window that shows Google's or Microsoft's
// own sign-in page, so this app never sees the user's password. The window
// has no access to the app's commands (capabilities only cover "main").

/// Finds idp_token (or an error) on an Edulink URL, in its query or in the
/// "#!/login?..." fragment.
fn extract_idp(u: &tauri::Url) -> Option<SsoResult> {
    let host = u.host_str()?;
    if !(host == "edulinkone.com" || host.ends_with(".edulinkone.com")) {
        return None;
    }
    let mut parts: Vec<&str> = Vec::new();
    if let Some(q) = u.query() {
        parts.push(q);
    }
    if let Some(f) = u.fragment() {
        if let Some(i) = f.find('?') {
            parts.push(&f[i + 1..]);
        }
    }
    let (mut token, mut server, mut server_url, mut error) = (None, None, None, None);
    for part in parts {
        for (k, v) in url::form_urlencoded::parse(part.as_bytes()) {
            match k.as_ref() {
                "idp_token" if !v.is_empty() => token = Some(v.into_owned()),
                "server" if !v.is_empty() => server = Some(v.into_owned()),
                "server_url" if !v.is_empty() => server_url = Some(v.into_owned()),
                "error" if !v.is_empty() => error = Some(v.into_owned()),
                _ => {}
            }
        }
    }
    if let Some(t) = token {
        let srv = server_url.or_else(|| {
            server.map(|s| {
                if s.starts_with("http") {
                    s
                } else {
                    format!("https://{s}/api/")
                }
            })
        });
        return Some(Ok((t, srv)));
    }
    error.map(Err)
}

/// Hands the result to the waiting command (once) and closes the window.
fn finish_sso(app: &AppHandle, gen: u32, label: &str, res: SsoResult) {
    let state = app.state::<AppState>();
    let tx = {
        let mut slot = state.sso.lock().unwrap();
        match slot.as_ref() {
            Some((g, _)) if *g == gen => slot.take().map(|(_, tx)| tx),
            _ => None,
        }
    };
    if let Some(tx) = tx {
        let _ = tx.send(res);
    }
    let app = app.clone();
    let label = label.to_string();
    tauri::async_runtime::spawn(async move {
        if let Some(w) = app.get_webview_window(&label) {
            let _ = w.close();
        }
    });
}

/// Sign in with Google or Microsoft through Edulink's single sign-on link.
#[allow(clippy::too_many_arguments)]
#[tauri::command]
async fn login_sso(
    app: AppHandle,
    state: State<'_, AppState>,
    school_code: String,
    school_name: String,
    server: String,
    establishment_id: String,
    provider: String,
    url: String,
    remember: bool,
) -> Result<Value, ApiError> {
    let target: tauri::Url = url
        .parse()
        .map_err(|_| ApiError::Other("Edulink gave an invalid sign-in link.".into()))?;
    if target.scheme() != "https" {
        return Err(ApiError::Other(
            "Edulink gave an insecure sign-in link.".into(),
        ));
    }

    let gen = state.sso_gen.fetch_add(1, Ordering::SeqCst) + 1;
    let label = format!("sso-{gen}");
    let (tx, rx) = tokio::sync::oneshot::channel();
    // Starting a new sign-in cancels any earlier one still waiting.
    let previous = state.sso.lock().unwrap().replace((gen, tx));
    if let Some((_, old)) = previous {
        let _ = old.send(Err("cancelled".into()));
    }
    for (l, w) in app.webview_windows() {
        if l.starts_with("sso-") {
            let _ = w.close();
        }
    }

    let title = if provider == "microsoft" {
        "Sign in with Microsoft"
    } else {
        "Sign in with Google"
    };
    let nav_app = app.clone();
    let nav_label = label.clone();
    let win = WebviewWindowBuilder::new(&app, &label, WebviewUrl::External(target))
        .title(title)
        .inner_size(520.0, 700.0)
        .center()
        .user_agent(BROWSER_UA)
        .on_navigation(move |u| match extract_idp(u) {
            Some(res) => {
                finish_sso(&nav_app, gen, &nav_label, res);
                false
            }
            None => true,
        })
        .build()
        .map_err(|e| ApiError::Other(format!("Couldn't open the sign-in window: {e}")))?;

    // Closing the window cancels the sign-in.
    let close_app = app.clone();
    let close_label = label.clone();
    win.on_window_event(move |e| {
        if let tauri::WindowEvent::Destroyed = e {
            finish_sso(&close_app, gen, &close_label, Err("cancelled".into()));
        }
    });
    // Edulink may redirect by changing only the "#!/..." fragment, which
    // doesn't count as a navigation, so also watch the window's URL.
    let poll_app = app.clone();
    let poll_label = label.clone();
    tauri::async_runtime::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_millis(400)).await;
            let Some(w) = poll_app.get_webview_window(&poll_label) else {
                break;
            };
            if let Ok(u) = w.url() {
                if let Some(res) = extract_idp(&u) {
                    finish_sso(&poll_app, gen, &poll_label, res);
                    break;
                }
            }
        }
    });

    let (idp_token, idp_server) = match rx.await {
        Ok(Ok(v)) => v,
        Ok(Err(e)) if e != "cancelled" => return Err(ApiError::Auth(e)),
        _ => return Err(ApiError::Auth("cancelled".into())),
    };

    let server = server_url(&idp_server.unwrap_or(server));
    let result = post(
        &state.http,
        &server,
        "EduLink.LoginFromIDP",
        json!({
            "from_app": false,
            // Edulink validates ui_info; these are the values the official
            // Edulink One app sends (see its buildLoginParams).
            "ui_info": {
                "format": 2,
                "version": "0.5.180",
                "git_sha": "e791cbb12ce0e314ad55f0ada49e022a1d7523e0",
            },
            "fcm_token_old": "none",
            "token": idp_token,
        }),
        None,
    )
    .await?;
    let token = result
        .get("authtoken")
        .and_then(Value::as_str)
        .ok_or_else(|| ApiError::Auth("Login returned no auth token".into()))?
        .to_string();
    let username = result
        .pointer("/user/username")
        .and_then(Value::as_str)
        .unwrap_or("")
        .to_string();

    if remember {
        write_saved(
            &app,
            &SavedAccount {
                school_code,
                school_name,
                server: server.clone(),
                establishment_id: establishment_id.clone(),
                username: username.clone(),
                has_password: false,
                method: provider,
                sso_url: Some(url),
            },
        );
    }
    *state.session.lock().await = Some(Session {
        server,
        establishment_id,
        username,
        password: None,
        token: Some(token),
    });
    let public = public_login(result);
    *state.last_login.lock().await = Some(public.clone());
    Ok(public)
}

/// The current session's login details, if signed in (used when the window
/// is reopened from the tray).
#[tauri::command]
async fn session_info(state: State<'_, AppState>) -> Result<Option<Value>, ApiError> {
    if state.session.lock().await.is_none() {
        return Ok(None);
    }
    Ok(state.last_login.lock().await.clone())
}

/// End the session. With `forget`, also delete the saved account and password.
#[tauri::command]
async fn logout(app: AppHandle, state: State<'_, AppState>, forget: bool) -> Result<(), ApiError> {
    let session = state.session.lock().await.take();
    *state.last_login.lock().await = None;
    if let Some(s) = &session {
        if let Some(t) = &s.token {
            let _ = post(&state.http, &s.server, "EduLink.Logout", json!({}), Some(t)).await;
        }
    }
    if forget {
        if let Some(acct) = read_saved(&app) {
            if let Some(entry) = keyring_entry(&acct.username, &acct.establishment_id) {
                let _ = entry.delete_credential();
            }
        }
        if let Some(path) = config_path(&app) {
            let _ = std::fs::remove_file(path);
        }
    }
    Ok(())
}

pub fn run() {
    let http = reqwest::Client::builder()
        .user_agent(concat!("EdulinkDesktop/", env!("CARGO_PKG_VERSION")))
        .timeout(Duration::from_secs(30))
        .build()
        .expect("failed to build HTTP client");

    let app = tauri::Builder::default()
        // Must be first: a second launch just brings the existing window back.
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            crate::reminders::show_main(app);
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            crate::reminders::setup(app)?;
            Ok(())
        })
        .manage(AppState {
            http,
            session: Mutex::new(None),
            sso: std::sync::Mutex::new(None),
            sso_gen: AtomicU32::new(0),
            last_login: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            find_school,
            login,
            login_sso,
            saved_account,
            resume,
            call,
            logout,
            session_info,
            crate::reminders::set_reminders,
            crate::reminders::test_reminder,
            crate::reminders::focus_notify
        ])
        .build(tauri::generate_context!())
        .expect("error while building Edulink Desktop");

    app.run(|handle, event| {
        // Closing the window destroys it (freeing the webview's memory). With
        // tray mode on, keep the process alive for reminders; "Quit" in the
        // tray menu exits with a code, which is let through.
        if let tauri::RunEvent::ExitRequested { api, code, .. } = &event {
            let keep = handle
                .try_state::<crate::reminders::Reminders>()
                .map(|r| r.keep_in_tray())
                .unwrap_or(false);
            if code.is_none() && keep {
                api.prevent_exit();
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::{extract_idp, server_url};

    #[test]
    fn finds_idp_token_in_fragment() {
        let u: tauri::Url =
            "https://www.edulinkone.com/#!/login?idp_token=abc%3D&server=www9.edulinkone.com"
                .parse()
                .unwrap();
        let (t, s) = extract_idp(&u).unwrap().unwrap();
        assert_eq!(t, "abc=");
        assert_eq!(s.as_deref(), Some("https://www9.edulinkone.com/api/"));
        let other: tauri::Url = "https://evil.example/#!/login?idp_token=x".parse().unwrap();
        assert!(extract_idp(&other).is_none());
    }

    #[test]
    fn normalises_server_urls() {
        assert_eq!(
            server_url("https://www9.edulinkone.com/api/"),
            "https://www9.edulinkone.com/api/"
        );
        assert_eq!(
            server_url("https://www9.edulinkone.com/"),
            "https://www9.edulinkone.com/api/"
        );
        assert_eq!(
            server_url("https://www9.edulinkone.com"),
            "https://www9.edulinkone.com/api/"
        );
    }
}
