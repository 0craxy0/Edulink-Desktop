//! Tray mode and "finish your homework" reminders.
//!
//! The UI sends the reminder settings and the list of part-done homework
//! (from "My progress") with `set_reminders`. A plain background thread then
//! sleeps until the next randomly chosen time, checks that Windows is happy to
//! show a notification (not during fullscreen apps, presentations or Do Not
//! Disturb), and shows one. When the main window is closed the webview is
//! destroyed, so in the tray the app is just this sleeping thread.

use chrono::{Datelike, Local, NaiveDateTime, NaiveTime, TimeDelta};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_notification::NotificationExt;

const FILE: &str = "reminders.json";
/// How long to wait before trying again when Windows says "not now".
fn retry_delay() -> TimeDelta {
    TimeDelta::minutes(5)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct ReminderConfig {
    pub enabled: bool,
    /// Keep running in the tray when the window is closed.
    pub tray: bool,
    /// Reminders per day, Monday first.
    pub counts: Vec<u32>,
    /// Window for reminders, "HH:MM".
    pub start: String,
    pub end: String,
    /// Evening "pack for tomorrow" notification.
    pub kit_enabled: bool,
    /// When to send it, "HH:MM".
    pub kit_time: String,
}

impl Default for ReminderConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            tray: true,
            counts: vec![2, 2, 2, 2, 2, 1, 1],
            start: "16:00".into(),
            end: "20:30".into(),
            kit_enabled: true,
            kit_time: "19:00".into(),
        }
    }
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct ReminderItem {
    pub subject: String,
    pub activity: String,
    pub done: u32,
    pub total: u32,
    pub left: Vec<String>,
    pub due: String,
}

/// A lesson, for the tray tooltip. Times are local "YYYY-MM-DDTHH:MM".
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Lesson {
    pub start: String,
    pub end: String,
    pub subject: String,
    pub room: String,
}

/// What to pack for a school day ("YYYY-MM-DD").
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct KitDay {
    pub date: String,
    pub items: Vec<String>,
}

/// A running focus session's end, so it can notify even with the window closed.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
struct FocusEnd {
    at: Option<NaiveDateTime>,
    title: String,
    body: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(default)]
struct Data {
    config: ReminderConfig,
    items: Vec<ReminderItem>,
    lessons: Vec<Lesson>,
    kit: Vec<KitDay>,
    focus: FocusEnd,
    /// Last day the evening kit notification was sent, "YYYY-MM-DD".
    kit_sent: String,
}

pub struct Reminders {
    data: Arc<Mutex<Data>>,
    /// Wakes the scheduler; `true` also re-plans today's reminder times.
    wake: Mutex<Sender<bool>>,
}

impl Reminders {
    pub fn keep_in_tray(&self) -> bool {
        self.data.lock().map(|d| d.config.tray).unwrap_or(false)
    }
}

fn file_path(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join(FILE))
}

fn save(app: &AppHandle, data: &Data) {
    if let Some(p) = file_path(app) {
        if let Some(dir) = p.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        if let Ok(text) = serde_json::to_string_pretty(data) {
            let _ = std::fs::write(p, text);
        }
    }
}

// ------------------------------------------------------------------ commands

#[tauri::command]
pub fn set_reminders(
    app: AppHandle,
    state: State<'_, Reminders>,
    config: ReminderConfig,
    items: Vec<ReminderItem>,
    lessons: Vec<Lesson>,
    kit: Vec<KitDay>,
) {
    let changed = {
        let mut d = state.data.lock().unwrap();
        let changed = serde_json::to_string(&d.config).ok() != serde_json::to_string(&config).ok();
        d.config = config;
        d.items = items;
        d.lessons = lessons;
        d.kit = kit;
        save(&app, &d);
        changed
    };
    // Only re-plan the day when the schedule itself changed.
    if changed {
        let _ = state.wake.lock().unwrap().send(true);
    }
}

/// Notify when a focus session ends (even if the window has been closed).
/// `at_ms` is a Unix time in milliseconds; 0 cancels.
#[tauri::command]
pub fn focus_notify(app: AppHandle, state: State<'_, Reminders>, at_ms: i64, title: String, body: String) {
    {
        let mut d = state.data.lock().unwrap();
        d.focus = FocusEnd {
            at: chrono::DateTime::from_timestamp_millis(at_ms)
                .filter(|_| at_ms > 0)
                .map(|t| t.with_timezone(&Local).naive_local()),
            title,
            body,
        };
        save(&app, &d);
    }
    let _ = state.wake.lock().unwrap().send(false);
}

/// Show a reminder now, ignoring the schedule, so the user can see one.
#[tauri::command]
pub fn test_reminder(app: AppHandle, state: State<'_, Reminders>) -> Result<String, String> {
    let items = partway(&state.data.lock().unwrap().items);
    let mut rng = Rng::new();
    let (title, body) = match items.first() {
        Some(_) => message(&items[rng.below(items.len())], &mut rng),
        None => (
            "Edulink Desktop".to_string(),
            "This is a test. Real reminders only come when some homework is partly done in \"My progress\".".to_string(),
        ),
    };
    app.notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .map_err(|e| e.to_string())?;
    Ok(if accepts_notifications() {
        "sent".into()
    } else {
        "busy".into()
    })
}

// ------------------------------------------------------------------- setup

/// Load saved settings, start the scheduler thread and add the tray icon.
pub fn setup(app: &tauri::App) -> tauri::Result<()> {
    let handle = app.handle().clone();
    let data: Data = file_path(&handle)
        .and_then(|p| std::fs::read_to_string(p).ok())
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default();
    let data = Arc::new(Mutex::new(data));
    let (tx, rx) = mpsc::channel();
    app.manage(Reminders {
        data: data.clone(),
        wake: Mutex::new(tx),
    });
    let thread_app = handle.clone();
    std::thread::Builder::new()
        .name("reminders".into())
        .spawn(move || scheduler(thread_app, data, rx))
        .expect("failed to start reminder thread");

    let open = MenuItem::with_id(app, "open", "Open Edulink Desktop", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;
    let mut tray = TrayIconBuilder::with_id("main")
        .tooltip("Edulink Desktop")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                show_main(tray.app_handle());
            }
        });
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.build(app)?;
    Ok(())
}

/// Bring the main window back, recreating it if it was closed to the tray.
pub fn show_main(app: &AppHandle) {
    let app = app.clone();
    // Creating windows from an event handler can deadlock on Windows, so do
    // it from the async runtime instead.
    tauri::async_runtime::spawn(async move {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_focus();
            return;
        }
        if let Some(cfg) = app.config().app.windows.first().cloned() {
            if let Ok(w) = tauri::WebviewWindowBuilder::from_config(&app, &cfg).and_then(|b| b.build()) {
                let _ = w.set_focus();
            }
        }
    });
}

// --------------------------------------------------------------- scheduler

fn partway(items: &[ReminderItem]) -> Vec<ReminderItem> {
    items
        .iter()
        .filter(|i| i.done > 0 && i.done < i.total)
        .cloned()
        .collect()
}

fn scheduler(app: AppHandle, data: Arc<Mutex<Data>>, rx: Receiver<bool>) {
    let mut rng = Rng::new();
    let mut day = None;
    let mut fired_today: u32 = 0;
    let mut plan: Vec<NaiveDateTime> = Vec::new();
    let mut replan = true;
    let mut tooltip = String::new();

    loop {
        let now = Local::now().naive_local();
        let config = data.lock().unwrap().config.clone();
        if day != Some(now.date()) {
            day = Some(now.date());
            fired_today = 0;
            replan = true;
        }
        if replan {
            plan = make_plan(&config, now, fired_today, &mut rng);
            replan = false;
        }

        update_tooltip(&app, &data, now, &mut tooltip);
        focus_check(&app, &data, now);
        kit_check(&app, &data, &config, now);

        // Drop reminders that are long overdue (the PC was asleep) or after
        // the window closed, rather than firing them all at once.
        let late_cutoff = now - TimeDelta::minutes(20);
        let window_end = window(&config, now).map(|(_, e)| e);
        let before = plan.len();
        plan.retain(|t| *t > late_cutoff && window_end.map_or(false, |e| *t < e));
        fired_today += (before - plan.len()) as u32;

        if config.enabled {
            if let Some(&next) = plan.first() {
                if next <= now {
                    if accepts_notifications() {
                        plan.remove(0);
                        let items = partway(&data.lock().unwrap().items);
                        if !items.is_empty() {
                            let (title, body) = message(&items[rng.below(items.len())], &mut rng);
                            let _ = app.notification().builder().title(title).body(body).show();
                        }
                        // Count it either way: nothing part-done means nothing to nag about.
                        fired_today += 1;
                    } else {
                        // Fullscreen app, presentation or Do Not Disturb: try again soon,
                        // but give up once the reminder window has closed.
                        let retry = now + retry_delay();
                        match window(&config, now).map(|(_, end)| end) {
                            Some(end) if retry < end => plan[0] = retry,
                            _ => {
                                plan.remove(0);
                            }
                        }
                    }
                    continue;
                }
            }
        }

        // Sleep until the next reminder, waking every minute to keep the tray
        // tooltip and the kit/focus checks current. Settings changes wake us early.
        let wait = plan
            .first()
            .and_then(|t| (*t - now).to_std().ok())
            .unwrap_or(Duration::from_secs(60))
            .min(Duration::from_secs(60))
            .max(Duration::from_secs(1));
        match rx.recv_timeout(wait) {
            Ok(r) => replan |= r,
            Err(RecvTimeoutError::Timeout) => {}
            Err(RecvTimeoutError::Disconnected) => return,
        }
    }
}

fn parse_local(s: &str) -> Option<NaiveDateTime> {
    NaiveDateTime::parse_from_str(s, "%Y-%m-%dT%H:%M").ok()
}

/// Tray tooltip: what's on now, or the next lesson.
fn update_tooltip(app: &AppHandle, data: &Arc<Mutex<Data>>, now: NaiveDateTime, last: &mut String) {
    let lessons = data.lock().unwrap().lessons.clone();
    let mut text = "Edulink Desktop".to_string();
    let parsed: Vec<_> = lessons
        .iter()
        .filter_map(|l| Some((parse_local(&l.start)?, parse_local(&l.end)?, l)))
        .collect();
    if let Some((_, end, l)) = parsed.iter().find(|(s, e, _)| *s <= now && now < *e) {
        text = format!("Now: {} until {}", l.subject, end.format("%H:%M"));
        if let Some((s, _, n)) = parsed.iter().filter(|(s, _, _)| *s >= *end).min_by_key(|(s, _, _)| *s) {
            if s.date() == now.date() {
                text.push_str(&format!("\nNext: {} at {}", n.subject, s.format("%H:%M")));
            }
        }
    } else if let Some((s, _, l)) = parsed.iter().filter(|(s, _, _)| *s > now).min_by_key(|(s, _, _)| *s) {
        let when = if s.date() == now.date() {
            s.format("%H:%M").to_string()
        } else {
            s.format("%a %H:%M").to_string()
        };
        text = format!("Next: {} at {}", l.subject, when);
        if !l.room.is_empty() {
            text.push_str(&format!(" ({})", l.room));
        }
    }
    if text != *last {
        if let Some(tray) = app.tray_by_id("main") {
            let _ = tray.set_tooltip(Some(text.as_str()));
        }
        *last = text;
    }
}

/// The focus-session-finished notification.
fn focus_check(app: &AppHandle, data: &Arc<Mutex<Data>>, now: NaiveDateTime) {
    let due = {
        let mut d = data.lock().unwrap();
        match d.focus.at {
            Some(at) if at <= now => {
                let f = std::mem::take(&mut d.focus);
                Some(f)
            }
            _ => None,
        }
    };
    if let Some(f) = due {
        // Within 10 minutes of the end: notify. Much later (PC was asleep): skip.
        if f.at.map_or(false, |at| now - at < TimeDelta::minutes(10)) {
            let _ = app.notification().builder().title(f.title).body(f.body).show();
        }
    }
}

/// The evening "pack for tomorrow" notification, once a day.
fn kit_check(app: &AppHandle, data: &Arc<Mutex<Data>>, config: &ReminderConfig, now: NaiveDateTime) {
    if !config.kit_enabled {
        return;
    }
    let Ok(at) = NaiveTime::parse_from_str(config.kit_time.trim(), "%H:%M") else {
        return;
    };
    let at = now.date().and_time(at);
    // Send between the chosen time and two hours after it.
    if now < at || now > at + TimeDelta::hours(2) {
        return;
    }
    let today = now.date().format("%Y-%m-%d").to_string();
    let next = {
        let d = data.lock().unwrap();
        if d.kit_sent == today {
            return;
        }
        d.kit.iter().filter(|k| k.date > today).min_by(|a, b| a.date.cmp(&b.date)).cloned()
    };
    let Some(next) = next else { return };
    if !accepts_notifications() {
        return; // try again on the next loop
    }
    {
        let mut d = data.lock().unwrap();
        d.kit_sent = today;
        save(app, &d);
    }
    if next.items.is_empty() {
        return;
    }
    let day = chrono::NaiveDate::parse_from_str(&next.date, "%Y-%m-%d")
        .map(|d| {
            if d == now.date() + TimeDelta::days(1) {
                "tomorrow".to_string()
            } else {
                d.format("%A").to_string()
            }
        })
        .unwrap_or_else(|_| "tomorrow".into());
    let _ = app
        .notification()
        .builder()
        .title(format!("Pack for {day}"))
        .body(next.items.join(", "))
        .show();
}

/// Today's reminder window as date-times.
fn window(config: &ReminderConfig, now: NaiveDateTime) -> Option<(NaiveDateTime, NaiveDateTime)> {
    let start = NaiveTime::parse_from_str(config.start.trim(), "%H:%M").ok()?;
    let end = NaiveTime::parse_from_str(config.end.trim(), "%H:%M").ok()?;
    let (s, e) = (now.date().and_time(start), now.date().and_time(end));
    (e > s).then_some((s, e))
}

/// Random times for today's remaining reminders, spread over what's left of the window.
fn make_plan(config: &ReminderConfig, now: NaiveDateTime, fired: u32, rng: &mut Rng) -> Vec<NaiveDateTime> {
    let idx = now.weekday().num_days_from_monday() as usize;
    let wanted = config.counts.get(idx).copied().unwrap_or(0).min(20);
    let n = wanted.saturating_sub(fired);
    let Some((start, end)) = window(config, now) else {
        return Vec::new();
    };
    let from = start.max(now + TimeDelta::minutes(1));
    if n == 0 || from >= end {
        return Vec::new();
    }
    let span = (end - from).num_seconds().max(1) as u64;
    // Split the window into n equal slots and pick a random moment in each,
    // so reminders are random but never all bunched together.
    let slot = span / n as u64;
    let mut times: Vec<NaiveDateTime> = (0..n as u64)
        .map(|i| from + TimeDelta::seconds((i * slot + rng.below(slot.max(1) as usize) as u64) as i64))
        .collect();
    times.sort();
    times
}

fn message(item: &ReminderItem, rng: &mut Rng) -> (String, String) {
    let mut title = format!("{}: {}", item.subject, item.activity);
    if title.chars().count() > 60 {
        title = title.chars().take(57).collect::<String>() + "...";
    }
    let left = item.total.saturating_sub(item.done);
    let pct = item.done * 100 / item.total.max(1);
    let lines = [
        format!("You've done {} of {}. Now why not finish the rest?", item.done, item.total),
        format!("You're already {pct}% of the way there. Only {left} left to go!"),
        "You've done part of it, so why not finish the rest while it's fresh?".to_string(),
        format!("{left} left. Knock one more off now?"),
    ];
    let mut body = lines[rng.below(lines.len())].clone();
    if let Some(next) = item.left.first() {
        body.push_str(&format!("\nNext up: {next}"));
    }
    if let Ok(due) = chrono::NaiveDate::parse_from_str(&item.due, "%Y-%m-%d") {
        let today = Local::now().date_naive();
        let days = (due - today).num_days();
        let when = match days {
            d if d < 0 => "overdue".to_string(),
            0 => "today".to_string(),
            1 => "tomorrow".to_string(),
            2..=6 => due.format("%A").to_string(),
            _ => due.format("%a %-d %b").to_string(),
        };
        body.push_str(&format!("\nDue {when}"));
    }
    (title, body)
}

/// True when Windows is happy to show notifications: not during fullscreen
/// games or videos, presentations, or Do Not Disturb / Focus.
#[cfg(windows)]
fn accepts_notifications() -> bool {
    use windows_sys::Win32::UI::Shell::{
        SHQueryUserNotificationState, QUERY_USER_NOTIFICATION_STATE, QUNS_ACCEPTS_NOTIFICATIONS,
    };
    let mut state: QUERY_USER_NOTIFICATION_STATE = 0;
    let hr = unsafe { SHQueryUserNotificationState(&mut state) };
    // If Windows can't tell us, don't block reminders.
    hr != 0 || state == QUNS_ACCEPTS_NOTIFICATIONS
}

#[cfg(not(windows))]
fn accepts_notifications() -> bool {
    true
}

/// Tiny xorshift random numbers; good enough for picking reminder times.
struct Rng(u64);
impl Rng {
    fn new() -> Self {
        let seed = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos() as u64)
            .unwrap_or(0x9E37_79B9_7F4A_7C15);
        Rng(seed | 1)
    }
    fn next(&mut self) -> u64 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        x
    }
    fn below(&mut self, n: usize) -> usize {
        if n == 0 { 0 } else { (self.next() % n as u64) as usize }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plans_the_right_number_inside_the_window() {
        let cfg = ReminderConfig::default();
        let monday = chrono::NaiveDate::from_ymd_opt(2026, 11, 16).unwrap();
        let mut rng = Rng::new();
        let p = make_plan(&cfg, monday.and_hms_opt(9, 0, 0).unwrap(), 0, &mut rng);
        assert_eq!(p.len(), 2);
        assert!(p.iter().all(|t| t.time() >= NaiveTime::from_hms_opt(16, 0, 0).unwrap()
            && t.time() < NaiveTime::from_hms_opt(20, 30, 0).unwrap()));
        assert!(make_plan(&cfg, monday.and_hms_opt(21, 0, 0).unwrap(), 0, &mut rng).is_empty());
        assert_eq!(make_plan(&cfg, monday.and_hms_opt(9, 0, 0).unwrap(), 2, &mut rng).len(), 0);
    }
}
