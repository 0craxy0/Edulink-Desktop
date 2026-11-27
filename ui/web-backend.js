// Browser backend for ChromeOS (or any browser). It implements the same
// commands as the Rust side (src-tauri/src/edulink.rs and reminders.rs), so
// the rest of the UI doesn't know which one it is talking to.
//
// Edulink's servers send "Access-Control-Allow-Origin: *" and allow the
// Authorization and X-API-Method headers, so the browser can call them
// directly. Nothing goes through any other server.
//
// Google/Microsoft sign-in: a web page can't read another site's address bar,
// so it can't catch Edulink's idp_token redirect like the desktop app does.
// Instead the user signs in on Edulink's own site, then clicks a bookmark
// ("bookmarklet") that sends Edulink's session token back here in the URL
// fragment (#edl-handoff=...). The fragment never reaches any server and is
// removed from the address bar straight away. The account details then come
// from EduLink.LoginContext, the call Edulink's own site makes after sign-in.
"use strict";

window.WebBackend = window.__TAURI__ ? null : (() => {
  const PROVISIONING_URL = "https://provisioning.edulinkone.com/";
  const ACCOUNT_KEY = "edl.account";
  const SESSION_KEY = "edl.session";
  const PENDING_KEY = "edl.ssoPending";
  const REM_KEY = "edl.reminders";
  const REM_STATE_KEY = "edl.remState";
  const HANDOFF = "edl-handoff=";
  const UI_INFO = { format: 2, version: "0.5.180", git_sha: "e791cbb12ce0e314ad55f0ada49e022a1d7523e0" };

  const ERR_NOT_LOGGED_IN = "You are not logged in";
  const ERR_NO_AUTHTOKEN = "Authtoken not present";
  const ERR_NOT_AUTHORISED = "You are not authorised";
  const ERR_LOGIN_FAILED = "Login failed";

  // Methods the UI may call through `call`. Everything except
  // HomeworkCompleted only reads data.
  const ALLOWED_METHODS = new Set([
    "EduLink.Timetable", "EduLink.Homework", "EduLink.HomeworkDetails", "EduLink.HomeworkCompleted",
    "EduLink.Catering", "EduLink.Achievement", "EduLink.Behaviour", "EduLink.AchievementBehaviourLookups",
    "EduLink.Attendance", "EduLink.Clubs", "EduLink.Status",
  ]);

  const apiError = (kind, message) => ({ kind, message });

  // ------------------------------------------------------------ storage
  const read = (store, key) => {
    try { return JSON.parse(store.getItem(key) || "null"); } catch { return null; }
  };
  const write = (store, key, value) => {
    try { value == null ? store.removeItem(key) : store.setItem(key, JSON.stringify(value)); } catch {}
  };

  // ------------------------------------------------------------ helpers
  /** Normalise a server URL so that "?method=X" can be appended. */
  function serverUrl(server) {
    let s = String(server || "").replace(/\/+$/, "");
    if (!s.endsWith("/api")) s += "/api";
    return s + "/";
  }

  /** Only ever send a token to Edulink itself, over https. */
  function isEdulink(url) {
    try {
      const u = new URL(url);
      return u.protocol === "https:" && (u.hostname === "edulinkone.com" || u.hostname.endsWith(".edulinkone.com"));
    } catch { return false; }
  }

  const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  async function post(url, method, params, token) {
    if (!isEdulink(url)) throw apiError("Other", `${method}: refusing to contact ${url}`);
    const headers = { "Content-Type": "application/json" };
    // The provisioning server's CORS rules only allow Content-Type; the
    // method is in the query string anyway.
    if (url !== PROVISIONING_URL) headers["X-API-Method"] = method;
    if (token) headers.Authorization = `Bearer ${token}`;
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 30000);
    let resp;
    try {
      resp = await fetch(`${url}?method=${encodeURIComponent(method)}`, {
        method: "POST", headers, signal: ctl.signal, credentials: "omit", cache: "no-store",
        body: JSON.stringify({ jsonrpc: "2.0", id: "1", uuid: uuid(), method, params }),
      });
    } catch (e) {
      throw apiError("Connection", `${method}: ${e.name === "AbortError" ? "timed out" : "couldn't reach Edulink (are you online?)"}`);
    } finally { clearTimeout(timer); }
    if (resp.status === 429) {
      const wait = resp.headers.get("Retry-After") || "";
      throw apiError("RateLimited", wait ? `Edulink asked us to slow down. Retry after ${wait}.` : "Edulink asked us to slow down. Try again in a few minutes.");
    }
    if (!resp.ok) throw apiError("Connection", `${method}: HTTP ${resp.status}`);
    let body;
    try { body = await resp.json(); } catch { throw apiError("Connection", `${method}: malformed response`); }
    const result = body && body.result;
    if (!result || typeof result !== "object") throw apiError("Connection", `${method}: malformed response`);
    if (result.success === true) return result;
    const error = typeof result.error === "string" ? result.error : "unknown error";
    if (error.startsWith(ERR_NOT_LOGGED_IN) || error.startsWith(ERR_NO_AUTHTOKEN)) throw apiError("SessionExpired", error);
    if (error.startsWith(ERR_NOT_AUTHORISED)) throw apiError("Permission", `${method}: ${error}`);
    if (method === "EduLink.Login" && error.startsWith(ERR_LOGIN_FAILED)) throw apiError("Auth", error);
    throw apiError("Other", `${method}: ${error}`);
  }

  /** Strip the token before handing a login result to the UI. */
  function publicLogin(result) {
    const r = { ...result };
    delete r.authtoken;
    return r;
  }

  // ------------------------------------------------------------ session
  // { server, establishment_id, username, token, remember } plus, for
  // username/password sign-ins, the password in memory only (never stored).
  let session = null;
  let password = null;
  let lastLogin = null;

  function persistSession() {
    const keep = session && { server: session.server, establishment_id: session.establishment_id, username: session.username, token: session.token, remember: session.remember };
    write(localStorage, SESSION_KEY, keep && keep.remember ? keep : null);
    write(sessionStorage, SESSION_KEY, keep && !keep.remember ? keep : null);
  }
  function storedSession() {
    return read(sessionStorage, SESSION_KEY) || read(localStorage, SESSION_KEY);
  }
  function clearSession() {
    session = null; password = null; lastLogin = null;
    write(localStorage, SESSION_KEY, null);
    write(sessionStorage, SESSION_KEY, null);
  }

  async function loginContext(server, token) {
    return post(server, "EduLink.LoginContext", { from_app: false, ui_info: UI_INFO }, token);
  }

  async function relogin(stale) {
    if (!session) throw apiError("Auth", "Not signed in");
    if (session.token && session.token !== stale) return session.token;
    if (!password) {
      clearSession();
      throw apiError("Auth", "Your Edulink session has expired. Please sign in again.");
    }
    const r = await post(session.server, "EduLink.Login", {
      establishment_id: session.establishment_id, from_app: false, username: session.username, password,
    });
    if (typeof r.authtoken !== "string") throw apiError("Auth", "Login returned no auth token");
    session.token = r.authtoken;
    persistSession();
    return session.token;
  }

  // ------------------------------------------------------------ handoff
  // Read and remove "#edl-handoff=..." as early as possible.
  let handoff = null;
  (() => {
    const h = location.hash || "";
    const i = h.indexOf(HANDOFF);
    if (i < 0) return;
    try { handoff = JSON.parse(decodeURIComponent(h.slice(i + HANDOFF.length))); } catch { handoff = { bad: true }; }
    try { history.replaceState(null, "", location.pathname + location.search); } catch { location.hash = ""; }
  })();

  const channel = "BroadcastChannel" in window ? new BroadcastChannel("edl-auth") : null;
  let ssoWaiter = null; // { resolve, reject } for the tab that started a Google sign-in

  if (channel) {
    channel.onmessage = (ev) => {
      const m = ev.data || {};
      if (m.type === "signed-in" && ssoWaiter && m.session && m.result) {
        session = m.session; password = null; lastLogin = m.result;
        persistSession();
        const w = ssoWaiter; ssoWaiter = null;
        w.resolve(m.result);
      }
    };
  }

  /** Pull Edulink's token out of a server value the bookmarklet found. */
  function pickServer(v) {
    if (!v) return null;
    if (typeof v === "string") return v;
    if (typeof v === "object") return v.server || v.url || v.server_url || v.schoolUrl || null;
    return null;
  }

  async function finishHandoff() {
    const h = handoff;
    handoff = null;
    if (h.bad || typeof h.t !== "string" || h.t.length < 8 || h.t.length > 4096) {
      throw apiError("Auth", "The sign-in link was damaged. Try the bookmark again on the Edulink page.");
    }
    const pending = read(localStorage, PENDING_KEY) || {};
    const fromEdulink = pickServer(h.s);
    const server = serverUrl(fromEdulink && isEdulink(fromEdulink) ? fromEdulink : pending.server || "");
    if (!isEdulink(server)) throw apiError("Auth", "Couldn't tell which Edulink server your school uses. Find your school here first, then try again.");

    let result;
    try { result = await loginContext(server, h.t); } catch (e) {
      throw apiError("Auth", e.kind === "SessionExpired" ? "Edulink said that sign-in has already ended. Sign in on Edulink again, then click the bookmark." : e.message);
    }
    const remember = pending.remember !== false;
    const username = (result.user && result.user.username) || "";
    session = { server, establishment_id: String(pending.establishment_id || (result.establishment && result.establishment.id) || ""), username, token: h.t, remember };
    password = null;
    persistSession();
    const pub = publicLogin(result);
    lastLogin = pub;
    if (pending.server || pending.establishment_id) {
      write(localStorage, ACCOUNT_KEY, {
        school_code: pending.school_code || "", school_name: pending.school_name || "", server,
        establishment_id: session.establishment_id, username, has_password: false,
        method: pending.provider || "google", sso_url: pending.url || null,
      });
    }
    write(localStorage, PENDING_KEY, null);
    if (channel) channel.postMessage({ type: "signed-in", result: pub, session });
    return pub;
  }

  /** The bookmark the user keeps in Chrome. It only works on edulinkone.com. */
  function bookmarklet() {
    const app = location.origin + location.pathname;
    const code = `(()=>{const h=location.hostname;if(!/(^|\\.)edulinkone\\.com$/.test(h)){alert('Open this on the Edulink One website after signing in.');return}`
      + `const g=k=>{const v=sessionStorage.getItem(k);if(v==null)return null;try{return JSON.parse(v)}catch(e){return v}};`
      + `const t=g('aToken');if(!t){alert('You are not signed in to Edulink in this tab yet. Sign in first, then click this bookmark again.');return}`
      + `location.href=${JSON.stringify(app)}+'#${HANDOFF}'+encodeURIComponent(JSON.stringify({t:t,s:g('schoolUrl')}))})()`;
    return "javascript:" + encodeURI(code).replace(/#/g, "%23");
  }

  // ------------------------------------------------------------ commands
  async function findSchool({ code }) {
    code = String(code || "").trim();
    if (!code) throw apiError("SchoolNotFound", "Enter your school code or postcode.");
    let result;
    try { result = await post(PROVISIONING_URL, "School.FromCode", { code }); } catch (e) {
      if (e.kind === "Connection" || e.kind === "RateLimited") throw e;
      throw apiError("SchoolNotFound", e.message);
    }
    const school = result.school || {};
    const id = school.school_id == null ? "" : String(school.school_id);
    if (!school.server || !id) throw apiError("SchoolNotFound", `No Edulink school found for "${code}".`);
    const server = serverUrl(school.server);
    let details = null;
    try { details = await post(server, "EduLink.SchoolDetails", { establishment_id: id, from_app: false }); } catch {}
    const est = (details && details.establishment) || {};
    const idp = est.idp_login || {};
    const link = (...keys) => keys.map((k) => idp[k]).find((u) => typeof u === "string" && u) || null;
    return {
      google: link("google"), microsoft: link("microsoftonline", "microsoft"), server, establishment_id: id,
      name: est.name || "", idp_only: est.idp_only === true,
    };
  }

  async function login(o) {
    const s = { server: serverUrl(o.server), establishment_id: String(o.establishmentId), username: String(o.username || "").trim(), token: null, remember: !!o.remember };
    const r = await post(s.server, "EduLink.Login", { establishment_id: s.establishment_id, from_app: false, username: s.username, password: o.password });
    if (typeof r.authtoken !== "string") throw apiError("Auth", "Login returned no auth token");
    s.token = r.authtoken;
    session = s; password = o.password;
    persistSession();
    write(localStorage, ACCOUNT_KEY, {
      school_code: o.schoolCode || "", school_name: o.schoolName || "", server: s.server, establishment_id: s.establishment_id,
      username: s.username, has_password: false, method: "password", sso_url: null,
    });
    lastLogin = publicLogin(r);
    return lastLogin;
  }

  function loginSso(o) {
    let url;
    try { url = new URL(o.url); } catch { return Promise.reject(apiError("Other", "Edulink gave an invalid sign-in link.")); }
    if (url.protocol !== "https:") return Promise.reject(apiError("Other", "Edulink gave an insecure sign-in link."));
    write(localStorage, PENDING_KEY, {
      school_code: o.schoolCode || "", school_name: o.schoolName || "", server: serverUrl(o.server),
      establishment_id: String(o.establishmentId), provider: o.provider, url: o.url, remember: !!o.remember, at: Date.now(),
    });
    // Must happen before any await so Chrome treats it as part of the click.
    const tab = window.open(url.href, "_blank");
    if (ssoWaiter) ssoWaiter.reject(apiError("Auth", "cancelled"));
    return new Promise((resolve, reject) => {
      ssoWaiter = { resolve, reject };
      if (!tab) { ssoWaiter = null; reject(apiError("Other", "Chrome blocked the sign-in tab. Allow pop-ups for this site and try again.")); }
    });
  }

  function cancelSso() {
    if (ssoWaiter) { const w = ssoWaiter; ssoWaiter = null; w.reject(apiError("Auth", "cancelled")); }
  }

  async function sessionInfo() {
    if (handoff) return finishHandoff();
    if (session && lastLogin) return lastLogin;
    const stored = storedSession();
    if (!stored || !stored.token || !isEdulink(stored.server)) return null;
    try {
      const r = await loginContext(stored.server, stored.token);
      session = { ...stored }; password = null;
      lastLogin = publicLogin(r);
      return lastLogin;
    } catch (e) {
      if (e.kind === "SessionExpired" || e.kind === "Permission" || e.kind === "Other") clearSession();
      return null;
    }
  }

  async function call({ method, params }) {
    if (!ALLOWED_METHODS.has(method)) throw apiError("Other", `${method} is not allowed`);
    if (!session) throw apiError("Auth", "Not signed in");
    const token = session.token || await relogin(null);
    try {
      return await post(session.server, method, params || {}, token);
    } catch (e) {
      if (e.kind !== "SessionExpired") throw e;
      const fresh = await relogin(token);
      try { return await post(session.server, method, params || {}, fresh); } catch (e2) {
        if (e2.kind === "SessionExpired") throw apiError("Other", `${method}: rejected straight after login: ${e2.message}`);
        throw e2;
      }
    }
  }

  async function logout({ forget }) {
    const s = session || storedSession();
    clearSession();
    if (s && s.token && isEdulink(s.server)) { try { await post(s.server, "EduLink.Logout", {}, s.token); } catch {} }
    if (forget) { write(localStorage, ACCOUNT_KEY, null); write(localStorage, PENDING_KEY, null); }
    return null;
  }

  // ------------------------------------------------------------ reminders
  // Port of reminders.rs. It runs while the app's window or tab is open
  // (minimised is fine). ChromeOS gives a closed web app no way to wake up.
  const DEFAULT_REM = { enabled: true, tray: false, counts: [2, 2, 2, 2, 2, 1, 1], start: "16:00", end: "20:30", kit_enabled: true, kit_time: "19:00" };
  const rem = { config: { ...DEFAULT_REM }, items: [], lessons: [], kit: [], focus: null, kit_sent: "", ...(read(localStorage, REM_KEY) || {}) };
  const saveRem = () => write(localStorage, REM_KEY, rem);
  let plan = [];
  let planDay = "";
  let remState = read(localStorage, REM_STATE_KEY) || { day: "", fired: 0 };

  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseTime = (s, base) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "").trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    const d = new Date(base); d.setHours(+m[1], +m[2], 0, 0); return d;
  };
  const parseLocal = (s) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(s || "");
    return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : null;
  };
  const rand = (n) => (n <= 0 ? 0 : Math.floor(Math.random() * n));

  function remWindow(config, now) {
    const s = parseTime(config.start, now), e = parseTime(config.end, now);
    return s && e && e > s ? [s, e] : null;
  }

  function makePlan(config, now, fired) {
    const idx = (now.getDay() + 6) % 7;
    const wanted = Math.min(20, Math.max(0, (config.counts || [])[idx] | 0));
    const n = Math.max(0, wanted - fired);
    const w = remWindow(config, now);
    if (!w || n === 0) return [];
    const from = new Date(Math.max(w[0].getTime(), now.getTime() + 60000));
    if (from >= w[1]) return [];
    const slot = Math.max(1, Math.floor((w[1] - from) / n));
    return Array.from({ length: n }, (_, i) => new Date(from.getTime() + i * slot + rand(slot))).sort((a, b) => a - b);
  }

  const partway = () => (rem.items || []).filter((i) => i.done > 0 && i.done < i.total);

  function message(item) {
    let title = `${item.subject}: ${item.activity}`;
    if ([...title].length > 60) title = [...title].slice(0, 57).join("") + "...";
    const left = Math.max(0, item.total - item.done);
    const pct = Math.floor((item.done * 100) / Math.max(1, item.total));
    const lines = [
      `You've done ${item.done} of ${item.total}. Now why not finish the rest?`,
      `You're already ${pct}% of the way there. Only ${left} left to go!`,
      "You've done part of it, so why not finish the rest while it's fresh?",
      `${left} left. Knock one more off now?`,
    ];
    let body = lines[rand(lines.length)];
    if (item.left && item.left[0]) body += `\nNext up: ${item.left[0]}`;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(item.due || "");
    if (m) {
      const due = new Date(+m[1], m[2] - 1, +m[3]);
      const t = new Date(); t.setHours(0, 0, 0, 0);
      const days = Math.round((due - t) / 86400000);
      const when = days < 0 ? "overdue" : days === 0 ? "today" : days === 1 ? "tomorrow"
        : days <= 6 ? due.toLocaleDateString("en-GB", { weekday: "long" })
          : due.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      body += `\nDue ${when}`;
    }
    return [title, body];
  }

  async function notify(title, body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const opts = { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "edl-" + Date.now() };
    try {
      const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
      if (reg) { await reg.showNotification(title, opts); return true; }
    } catch {}
    try { new Notification(title, opts); return true; } catch { return false; }
  }

  function saveRemState() { write(localStorage, REM_STATE_KEY, remState); }

  function focusCheck(now) {
    const f = rem.focus;
    if (!f || !f.at || f.at > now.getTime()) return;
    rem.focus = null; saveRem();
    // Within 10 minutes of the end: notify. Much later (app was closed): skip.
    if (now.getTime() - f.at < 600000) notify(f.title, f.body);
  }

  function kitCheck(config, now) {
    if (!config.kit_enabled) return;
    const at = parseTime(config.kit_time, now);
    if (!at || now < at || now - at > 2 * 3600000) return;
    const today = dayKey(now);
    if (rem.kit_sent === today) return;
    const next = (rem.kit || []).filter((k) => k.date > today).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
    if (!next) return;
    rem.kit_sent = today; saveRem();
    if (!next.items || !next.items.length) return;
    const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
    const [y, m, d] = next.date.split("-").map(Number);
    const day = next.date === dayKey(tomorrow) ? "tomorrow" : new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "long" });
    notify(`Pack for ${day}`, next.items.join(", "));
  }

  function tick(replan = false) {
    const now = new Date();
    const config = { ...DEFAULT_REM, ...rem.config };
    const today = dayKey(now);
    if (remState.day !== today) { remState = { day: today, fired: 0 }; saveRemState(); replan = true; }
    if (planDay !== today) { planDay = today; replan = true; }
    if (replan) plan = makePlan(config, now, remState.fired);

    focusCheck(now);
    kitCheck(config, now);

    // Drop reminders that are long overdue (the Chromebook was asleep or the
    // app was closed) or after the window closed, rather than firing them all.
    const cutoff = now.getTime() - 20 * 60000;
    const w = remWindow(config, now);
    const before = plan.length;
    plan = plan.filter((t) => t.getTime() > cutoff && w && t < w[1]);
    if (before !== plan.length) { remState.fired += before - plan.length; saveRemState(); }

    if (config.enabled && plan.length && plan[0] <= now) {
      plan.shift();
      const items = partway();
      if (items.length) { const [t, b] = message(items[rand(items.length)]); notify(t, b); }
      // Count it either way: nothing part-done means nothing to nag about.
      remState.fired += 1; saveRemState();
    }
  }

  let ticker = null;
  function startTicker() {
    if (ticker) return;
    tick(true);
    ticker = setInterval(() => tick(false), 30000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(false); });
  }

  /** Ask for notification permission, but only during a click or keypress. */
  function maybeAskPermission() {
    if (!("Notification" in window) || Notification.permission !== "default") return;
    const active = navigator.userActivation ? navigator.userActivation.isActive : false;
    if (active) Notification.requestPermission().catch(() => {});
  }

  function setReminders({ config, items, lessons, kit }) {
    const changed = JSON.stringify(rem.config) !== JSON.stringify(config);
    rem.config = { ...DEFAULT_REM, ...config };
    rem.items = Array.isArray(items) ? items : [];
    rem.lessons = Array.isArray(lessons) ? lessons : [];
    rem.kit = Array.isArray(kit) ? kit : [];
    saveRem();
    if (rem.config.enabled || rem.config.kit_enabled) maybeAskPermission();
    startTicker();
    if (changed) tick(true);
    return null;
  }

  function focusNotify({ atMs, title, body }) {
    rem.focus = atMs > 0 ? { at: atMs, title, body } : null;
    saveRem();
    clearTimeout(focusNotify.t);
    if (atMs > 0) focusNotify.t = setTimeout(() => focusCheck(new Date()), Math.max(0, atMs - Date.now()) + 500);
    return null;
  }

  async function testReminder() {
    if (!("Notification" in window)) throw apiError("Other", "This browser can't show notifications.");
    // requestPermission runs first, while the click still counts.
    const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (perm !== "granted") return "denied";
    const items = partway();
    const [t, b] = items.length ? message(items[rand(items.length)])
      : ["Edulink Desktop", "This is a test. Real reminders only come when some homework is partly done in \"My progress\"."];
    return (await notify(t, b)) ? "sent" : "denied";
  }

  /** "Now: Maths until 10:05" for the window title, like the desktop tray tooltip. */
  function nowNext() {
    const now = new Date();
    const parsed = (rem.lessons || []).map((l) => [parseLocal(l.start), parseLocal(l.end), l]).filter((x) => x[0] && x[1]);
    const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const cur = parsed.find(([s, e]) => s <= now && now < e);
    if (cur) return `Now: ${cur[2].subject} until ${hm(cur[1])}`;
    const next = parsed.filter(([s]) => s > now).sort((a, b) => a[0] - b[0])[0];
    if (next && dayKey(next[0]) === dayKey(now)) return `Next: ${next[2].subject} at ${hm(next[0])}`;
    return "";
  }

  // Started by the first command, so nothing runs when the demo or the
  // Windows app is in charge instead.
  let started = false;
  function init() {
    if (started) return;
    started = true;
    // Keep running timers for anything saved before the page was reopened.
    if (rem.focus) focusNotify({ atMs: rem.focus.at, title: rem.focus.title, body: rem.focus.body });
    startTicker();
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  const commands = {
    find_school: findSchool,
    login,
    login_sso: loginSso,
    saved_account: async () => read(localStorage, ACCOUNT_KEY),
    resume: async () => { throw apiError("Auth", "No saved password"); },
    logout,
    session_info: sessionInfo,
    set_reminders: async (a) => setReminders(a),
    focus_notify: async (a) => focusNotify(a),
    test_reminder: testReminder,
    call,
  };

  return {
    invoke(cmd, args = {}) {
      init();
      const f = commands[cmd];
      if (!f) return Promise.reject(apiError("Other", `unknown command ${cmd}`));
      try { return Promise.resolve(f(args)); } catch (e) { return Promise.reject(e); }
    },
    bookmarklet,
    cancelSso,
    nowNext,
    hasPendingHandoff: () => !!handoff,
    // For tests only.
    _test: { serverUrl, isEdulink, makePlan, message, pickServer },
  };
})();
