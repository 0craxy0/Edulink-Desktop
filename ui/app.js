// Edulink Desktop UI. Plain JS, no framework: state → render() → innerHTML,
// with one delegated click handler for every [data-act] element.
"use strict";

// ------------------------------------------------------------------ icons
const ICONS = {
  home: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z",
  calendar: "M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z",
  book: "M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z",
  star: "M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  flag: "M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6z",
  check_circle: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z",
  check: "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
  restaurant: "M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z",
  people: "M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z",
  refresh: "M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  logout: "M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z",
  tune: "M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z",
  moon: "M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z",
  sun: "M6.76 4.84 4.96 3.05 3.55 4.46l1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7 1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91 1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z",
  left: "M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z",
  right: "M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z",
  bag: "M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z",
  clock: "M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z",
  wallet: "M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z",
  mail: "M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z",
  close: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z",
  search: "M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
  person: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  place: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 0 1 0-5 2.5 2.5 0 0 1 0 5z",
  warning: "M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z",
  open: "M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z",
  attach: "M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 0 1 5 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 0 0 5 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z",
  school: "M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3 1 9l11 6 9-4.91V17h2V9L12 3z",
  print: "M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z",
  event_ok: "M16.53 11.06 15.47 10l-4.88 4.88-2.12-2.12-1.06 1.06L10.59 17l5.94-5.94zM19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z",
};
const icon = (n, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ""}"/></svg>`;

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const fmt = {
  time: (d) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
  dow: (d) => d.toLocaleDateString("en-GB", { weekday: "short" }),
  mon: (d) => d.toLocaleDateString("en-GB", { month: "short" }),
  long: (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }),
  date: (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
  short: (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
  money: (n) => (n === null || n === undefined ? "—" : (n < 0 ? "−" : "") + "£" + Math.abs(n).toFixed(2)),
  month: (key) => { const [y, m] = key.split("-").map(Number); return new Date(y, m - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" }); },
};
function relDay(d, now = new Date()) {
  const n = M.diffDays(d, now);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return d.toLocaleDateString("en-GB", { weekday: "long" });
  return fmt.short(d);
}
const lc = (s) => (/^(Today|Tomorrow|Yesterday)$/.test(s) ? s.toLowerCase() : s);
function relTime(d, now = new Date()) {
  const mins = Math.round((d - now) / 60000);
  if (mins < 0) return "Started";
  if (mins < 60) return `In ${mins} min`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `In ${hrs} hour${hrs === 1 ? "" : "s"}`;
  const days = M.diffDays(d, now);
  return `In ${days} day${days === 1 ? "" : "s"}`;
}
function dueChip(hw, now = new Date()) {
  if (hw.completed) return `<span class="chip good">${icon("check", "sm")} Done</span>`;
  const n = M.diffDays(hw.due, now);
  if (n < 0) return `<span class="chip bad">Overdue ${-n}d</span>`;
  if (n === 0) return `<span class="chip bad">Due today</span>`;
  if (n === 1) return `<span class="chip warn">Due tomorrow</span>`;
  if (n < 7) return `<span class="chip primary">Due ${fmt.dow(hw.due)}</span>`;
  return `<span class="chip">Due ${fmt.short(hw.due)}</span>`;
}

// Stable colour per subject, like a school planner.
const PALETTE = ["#e11d48", "#2563eb", "#059669", "#d97706", "#7c3aed", "#0891b2", "#db2777", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#9333ea", "#ca8a04", "#dc2626"];
const NAMED = { english: 0, mathematics: 1, maths: 1, math: 1, science: 2, biology: 2, chemistry: 11, physics: 5, history: 3, geography: 7, "computer science": 9, computing: 9, "physical education": 8, pe: 8, art: 6, "religious education": 12, re: 12, french: 4, spanish: 4, german: 4, music: 10, drama: 13 };
// Colours people can type in Settings, tuned to read on light and dark.
const COLOUR_NAMES = {
  blue: "#2563eb", red: "#dc2626", pink: "#db2777", yellow: "#d4a106", green: "#16a34a", orange: "#ea580c",
  purple: "#7c3aed", teal: "#0d9488", brown: "#92400e", lime: "#65a30d", indigo: "#4f46e5", black: "#3f3f3f",
  grey: "#8a8a84", gray: "#8a8a84", none: "#8a8a84",
};
const NEUTRAL = "#8a8a84";
let colourRulesCache = { text: null, rules: [] };
/** "Subject keyword = colour" lines; the first match wins. */
function colourRules() {
  const text = S.settings.subjectColors || "";
  if (colourRulesCache.text === text) return colourRulesCache.rules;
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    const i = line.indexOf("=");
    if (i < 0) continue;
    const kw = line.slice(0, i).trim(), val = line.slice(i + 1).trim().toLowerCase();
    if (!kw || !val) continue;
    const colour = COLOUR_NAMES[val.split(/\s/)[0]] || (/^#[0-9a-f]{3,8}$/.test(val) ? val : null);
    if (!colour) continue;
    const q = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    rules.push([new RegExp(`(?<![\\p{L}\\p{N}_])${q}(?![\\p{L}\\p{N}_])`, "iu"), colour]);
  }
  colourRulesCache = { text, rules };
  return rules;
}
function subjectColor(subject) {
  const rules = colourRules();
  if (rules.length) {
    for (const [re, c] of rules) if (re.test(String(subject || ""))) return c;
    return NEUTRAL;
  }
  const s = String(subject || "").toLowerCase().trim();
  for (const [k, i] of Object.entries(NAMED)) if (s === k || s.startsWith(k + " ") || s.startsWith(k + " &")) return PALETTE[i];
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
const initials = (l) => ((l.forename || "?")[0] + (l.surname || "")[0] || "").toUpperCase();
const AVATAR = ["#4f46e5", "#0e7490", "#be185d", "#15803d", "#b45309"];

// --------------------------------------------------------------- settings
const KIT_DEFAULT = [
  "Physical Education = Football kit | Basketball kit @ 2026-11-16",
  "PE = Football kit | Basketball kit @ 2026-11-16",
  "Games = Football kit | Basketball kit @ 2026-11-16",
  "Food = Food Tech ingredients",
  "Art = Art materials",
].join("\n");
const OLD_KIT_DEFAULT = "Physical Education = PE kit\nPE = PE kit\nFood = Food Tech ingredients\nArt = Art materials";
// Matches exercise-book colours. Order matters: "Computer Science" must come
// before "Science", or it would match Science's colour.
const SUBJECT_COLOURS_DEFAULT = [
  "Computer Science = none",
  "Mathematics = blue",
  "English = pink",
  "Science = yellow",
  "German = green",
  "Spanish = orange",
  "Geography = green",
  "History = purple",
  "Religious Education = blue",
  "Music = none",
  "Drama = none",
  "Dance = none",
  "Art = none",
  "PSHE = none",
  "Physical = none",
  "Form Time = none",
  "Other = none",
].join("\n");
const DEFAULT_REMINDERS = { enabled: true, tray: true, counts: [2, 2, 2, 2, 2, 1, 1], start: "16:00", end: "20:30", kit_enabled: true, kit_time: "19:00" };
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const WEB = Api.platform === "web";
const DEVICE = WEB ? "device" : "PC";
const DEFAULT_SETTINGS = {
  reminders: DEFAULT_REMINDERS,
  subjectColors: SUBJECT_COLOURS_DEFAULT,
  theme: "system",
  lowBalance: 5,
  refreshMinutes: 15,
  kitRules: KIT_DEFAULT,
};
function loadSettings() {
  try {
    const s = { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem("edl.settings") || "{}") };
    if (s.kitRules === OLD_KIT_DEFAULT) s.kitRules = KIT_DEFAULT; // untouched old defaults get the new rules
    return s;
  } catch { return { ...DEFAULT_SETTINGS }; }
}
function saveSettings() {
  try { localStorage.setItem("edl.settings", JSON.stringify(S.settings)); } catch {}
}
function applyTheme() {
  const t = S.settings.theme;
  const dark = t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

// ------------------------------------------------------------------ state
const S = {
  view: "boot", // boot | login | app
  settings: loadSettings(),
  saved: null,
  loginStep: "school",
  school: null,
  loginError: "",
  busy: false,
  user: null,
  learners: [],
  learnerId: null,
  modules: new Set(),
  schoolName: "",
  page: "overview",
  data: {}, // learnerId -> module -> value | { error }
  lookups: null,
  status: null,
  loading: false,
  updated: null,
  ttWeek: M.mondayOf(new Date()),
  hwTab: "current",
  hwQuery: "",
  overlay: null, // { type: "homework", hw } | { type: "settings" } | { type: "signout" }
};
const PAGES = [
  ["overview", "Overview", "home", null],
  ["timetable", "Timetable", "calendar", "timetable"],
  ["homework", "Homework", "book", "homework"],
  ["achievement", "Achievement", "star", "achievement"],
  ["behaviour", "Behaviour", "flag", "behaviour"],
  ["attendance", "Attendance", "event_ok", "attendance"],
  ["catering", "Dinner money", "restaurant", "catering"],
  ["clubs", "Clubs", "people", "clubs"],
  ["learn", "Learn", "school", null],
  ["insights", "Insights", "chart", null],
  ["badges", "Badges", "trophy", null],
];
/** Whether a module is on, and not blocked for this account ("You are not authorised"). */
const has = (mod) => {
  if (S.modules.size && !S.modules.has(mod)) return false;
  const v = S.data[S.learnerId] && S.data[S.learnerId][mod];
  return !(v && v.kind === "Permission");
};
const D = () => S.data[S.learnerId] || (S.data[S.learnerId] = {});
const learner = () => S.learners.find((l) => l.id === S.learnerId) || S.learners[0];

let toastTimer;
function toast(msg, bad = false) {
  document.querySelectorAll(".toast").forEach((t) => t.remove());
  const el = document.createElement("div");
  el.className = "toast" + (bad ? " bad" : "");
  el.innerHTML = (bad ? icon("warning", "sm") : "") + esc(msg);
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 4200);
}
const errText = (e) => {
  if (!e) return "Something went wrong";
  if (e.kind === "Permission") return "Your school hasn't made this available to your account.";
  if (e.kind === "Connection") return "Couldn't reach Edulink. Check your internet connection.";
  return e.message || String(e);
};

// ------------------------------------------------------------ data loading
async function settle(learnerId, key, fn) {
  try {
    const v = await fn();
    S.data[learnerId][key] = v;
  } catch (e) {
    S.data[learnerId][key] = { error: errText(e), kind: e.kind };
    if (e.kind === "Auth") throw e;
  }
}

/** Timetable is fetched from a week's Monday and covers ~4–5 weeks. */
async function fetchTimetable(learnerId, monday, base) {
  const raw = await Api.timetable(learnerId, M.dayKey(monday));
  const days = M.parseTimetable(raw);
  const d = S.data[learnerId];
  const prev = base || (d.timetable && !d.timetable.error ? d.timetable : { days: new Map(), ranges: [] });
  for (const [k, v] of days) prev.days.set(k, v);
  const keys = [...days.keys()].sort();
  // Edulink skips holiday weeks, so everything from the request to the last
  // returned day is known; with nothing returned, at least this week is.
  prev.ranges.push([M.dayKey(monday), keys.length ? keys[keys.length - 1] : M.dayKey(M.addDays(monday, 6))]);
  return prev;
}
const weekCovered = (tt, monday) => {
  const k = M.dayKey(monday);
  return tt && !tt.error && tt.ranges.some(([a, b]) => a <= k && k <= b);
};

async function loadLearner(id, { quiet = false } = {}) {
  S.data[id] = S.data[id] || {};
  S.loading = true;
  if (!quiet) render();
  const lookups = S.lookups || (has("achievement") || has("behaviour") ? Api.lookups().catch(() => ({})) : Promise.resolve({}));
  const jobs = [];
  if (has("timetable")) jobs.push(settle(id, "timetable", async () => {
    const tt = await fetchTimetable(id, M.mondayOf(new Date()), { days: new Map(), ranges: [] });
    if (!weekCovered(tt, S.ttWeek)) await fetchTimetable(id, S.ttWeek, tt);
    return tt;
  }));
  if (has("homework")) jobs.push(settle(id, "homework", async () => F.withPersonal(id, M.parseHomework(await Api.homework(id)))));
  if (has("catering")) jobs.push(settle(id, "catering", async () => M.parseCatering(await Api.catering(id))));
  if (has("achievement")) jobs.push(settle(id, "achievement", async () => M.parseAchievement(await Api.achievement(id), (S.lookups = S.lookups || (await lookups)))));
  if (has("behaviour")) jobs.push(settle(id, "behaviour", async () => M.parseBehaviour(await Api.behaviour(id), (S.lookups = S.lookups || (await lookups)))));
  if (has("attendance")) jobs.push(settle(id, "attendance", async () => M.parseAttendance(await Api.attendance(id))));
  if (has("clubs")) jobs.push(settle(id, "clubs", async () => M.parseClubs(await Api.clubs(id))));
  jobs.push(Api.status().then((r) => (S.status = M.parseStatus(r))).catch(() => {}));
  // Other learners' balances for the dinner-money strip.
  for (const l of S.learners) {
    if (l.id !== id && has("catering") && !(S.data[l.id] && S.data[l.id].catering)) {
      S.data[l.id] = S.data[l.id] || {};
      jobs.push(settle(l.id, "catering", async () => M.parseCatering(await Api.catering(l.id))).catch(() => {}));
    }
  }
  try {
    await Promise.all(jobs);
  } catch (e) {
    if (e.kind === "Auth") { signOut(false, "Your Edulink session ended. Please sign in again."); return; }
  } finally {
    S.loading = false;
  }
  S.updated = new Date();
  render();
  pushReminders();
}

/** Send the schedule and the part-done homework to the tray scheduler. */
function pushReminders() {
  const items = [];
  for (const l of S.learners) {
    const hw = S.data[l.id] && S.data[l.id].homework;
    if (!hw || hw.error) continue;
    for (const x of hw.current) {
      if (x.completed) continue;
      const p = progressStore[`${l.id}:${x.id}`];
      if (!p) continue;
      const st = progressStats({ ...EMPTY_PROGRESS, ...p });
      if (!isPartway(st)) continue;
      items.push({
        subject: (S.learners.length > 1 ? l.forename + " · " : "") + x.subject,
        activity: x.activity, done: st.done, total: st.total, left: st.leftList.slice(0, 3),
        due: M.dayKey(x.due),
      });
    }
  }
  const r = { ...DEFAULT_REMINDERS, ...(S.settings.reminders || {}) };
  const extra = F.trayExtras();
  Api.setReminders(r, items, extra.lessons, extra.kit).catch(() => {});
}
let pushTimer;
const pushRemindersSoon = () => { clearTimeout(pushTimer); pushTimer = setTimeout(pushReminders, 1500); };

// ------------------------------------------------------------------ auth
function onSignedIn(result, schoolName) {
  const user = result.user || {};
  const kids = Array.isArray(result.children) && result.children.length ? result.children : [user];
  S.user = user;
  S.learners = kids.map((c, i) => ({ id: String(c.id), forename: c.forename || "", surname: c.surname || "", color: AVATAR[i % AVATAR.length] }));
  S.modules = new Set((result.learner_menu || []).map((m) => String(m.id)));
  S.schoolName = (result.establishment && result.establishment.name) || schoolName || "";
  S.learnerId = S.learners[0] && S.learners[0].id;
  S.data = {};
  S.lookups = null;
  S.view = "app";
  S.page = "overview";
  render();
  loadLearner(S.learnerId);
}

async function boot() {
  applyTheme();
  try { S.saved = await Api.savedAccount(); } catch { S.saved = null; }
  // Reopened from the tray: the Rust side is still signed in.
  try {
    const live = await Api.sessionInfo();
    if (live) { onSignedIn(live, S.saved && S.saved.school_name); return; }
  } catch (e) {
    // On the web this is where a Google sign-in from the bookmark lands.
    if (e && e.kind === "Auth") S.loginError = e.message;
  }
  if (S.saved && S.saved.has_password) {
    try {
      const r = await Api.resume();
      onSignedIn(r, S.saved.school_name);
      return;
    } catch (e) {
      S.loginError = e.kind === "Auth" ? "Your saved password didn't work. Please sign in again." : errText(e);
    }
  }
  if (S.saved) {
    S.school = {
      server: S.saved.server, establishment_id: S.saved.establishment_id, name: S.saved.school_name, code: S.saved.school_code,
      google: S.saved.method === "google" ? S.saved.sso_url : null,
      microsoft: S.saved.method === "microsoft" ? S.saved.sso_url : null,
    };
    S.loginStep = "creds";
  }
  S.view = "login";
  render();
}

async function signOut(forget, message = "") {
  S.overlay = null;
  try { await Api.logout(forget); } catch {}
  if (forget) { S.saved = null; S.school = null; S.loginStep = "school"; }
  else if (S.saved) S.saved.has_password = false;
  S.view = "login";
  S.loginError = message;
  S.data = {};
  render();
}

// ---------------------------------------------------------------- render
const root = $("#root");
function render() {
  if (S.view === "boot") return;
  const scroll = $(".content") ? $(".content").scrollTop : 0;
  const focused = document.activeElement && document.activeElement.id;
  root.innerHTML = S.view === "login" ? renderLogin() : renderApp();
  if (S.view === "app" && $(".content") && !render.resetScroll) $(".content").scrollTop = scroll;
  render.resetScroll = false;
  if (focused && document.getElementById(focused)) {
    const el = document.getElementById(focused);
    el.focus();
    // Only text-like inputs have a caret; date/number inputs throw here.
    if (el.setSelectionRange && /^(text|search|url|tel|password|)$/.test(el.type || "")) el.setSelectionRange(el.value.length, el.value.length);
  }
}

function renderLogin() {
  const s = S.school;
  const err = S.loginError ? `<div class="form-error">${esc(S.loginError)}</div>` : "";
  const body = S.loginStep === "school"
    ? `<form data-form="school">
        ${err}
        <div class="field"><label for="code">School code or postcode</label>
          <input class="input" id="code" name="code" autocomplete="off" placeholder="e.g. ABC123 or SW1A 1AA" value="${esc(s ? s.code : "")}" autofocus />
          <span class="hint">Ask your school if you don't know it — it's the code you use on the Edulink app.</span></div>
        <button class="btn primary" ${S.busy ? "disabled" : ""}>${S.busy ? "Finding school…" : "Continue"}</button>
      </form>`
    : renderCreds(s, err);
  return `<div class="login-wrap"><div class="card login">
      <img class="logo" src="logo.png" alt="" />
      <h1>Edulink Desktop</h1>
      <p class="lead">Sign in to your school's Edulink One account.</p>
      ${body}
      <div class="demo-note">${Api.isDemo ? "Demo mode — not connected to Edulink. Any details will work." : WEB ? "Runs in your browser and talks straight to Edulink. Your password is never saved here." : "Passwords are kept in Windows Credential Manager, never in a file."}</div>
    </div></div>`;
}

function renderCreds(s, err) {
  const sso = [s.google && ["google", "Continue with Google", s.google], s.microsoft && ["microsoft", "Continue with Microsoft", s.microsoft]].filter(Boolean);
  const ssoSaved = S.saved && (S.saved.method === "google" || S.saved.method === "microsoft");
  const showForm = !s.idp_only && (!sso.length || S.showPassword || !ssoSaved);
  const waiting = S.busy === "sso";
  const buttons = sso.map(([p, label]) => `<button type="button" class="btn sso-btn" data-act="sso" data-provider="${p}" ${S.busy ? "disabled" : ""}>${icon(p === "google" ? "person" : "school")} ${label}</button>`).join("");
  const remember = `<label class="checkbox" style="margin:2px 0 16px"><input type="checkbox" id="remember" name="remember" ${S.saved && S.saved.method === "password" && !S.saved.has_password ? "" : "checked"} /> Keep me signed in on this ${DEVICE}</label>`;
  return `<div class="school-pill">${icon("school", "sm")} ${esc(s.name || "Your school")}<button type="button" data-act="change-school">Change</button></div>
    ${err}
    ${waiting && !WEB ? `<div class="sso-wait">${icon("refresh", "sm")} Finish signing in on the ${S.ssoProvider === "microsoft" ? "Microsoft" : "Google"} page in the window that opened. Close that window to cancel.</div>` : ""}
    ${waiting && WEB ? `<div class="sso-wait">${icon("refresh", "sm")} <span>In the new tab, sign in with ${S.ssoProvider === "microsoft" ? "Microsoft" : "Google"}. When Edulink has loaded, click your <b>Back to Edulink Desktop</b> bookmark. <button type="button" class="linkish" data-act="sso-cancel">Cancel</button></span></div>` : ""}
    ${sso.length && WEB && !Api.isDemo ? bookmarkSetup() : ""}
    ${sso.length ? `<div class="sso-list">${buttons}</div><div class="hint" style="margin:-4px 0 14px;font-size:12px;color:var(--faint)">You'll type your password on ${sso.length > 1 ? "Google's or Microsoft's" : sso[0][0] === "google" ? "Google's" : "Microsoft's"} own sign-in page, not in this app.</div>` : ""}
    ${showForm ? `<form data-form="login">
        ${sso.length ? `<div class="or"><span>or use an Edulink username and password</span></div>` : ""}
        <div class="field"><label for="username">Username</label>
          <input class="input" id="username" name="username" autocomplete="username" value="${esc((S.saved && S.saved.method === "password" && S.saved.username) || "")}" ${sso.length ? "" : "autofocus"} /></div>
        <div class="field"><label for="password">Password</label>
          <input class="input" id="password" name="password" type="password" autocomplete="current-password" /></div>
        ${remember}
        <button class="btn primary" ${S.busy ? "disabled" : ""}>${S.busy === true ? "Signing in…" : "Sign in"}</button>
      </form>` : `${sso.length ? remember : ""}${!s.idp_only && sso.length ? `<button type="button" class="linkish" data-act="show-password">Use an Edulink username and password instead</button>` : ""}`}`;
}

/** Web only: the bookmark that brings Edulink's sign-in back to this app. */
function bookmarkSetup() {
  const ready = S.settings.bookmarkReady;
  const link = `<a class="btn bm-link" href="${esc(Api.bookmarklet())}" data-act="bm-click" title="Drag me to your bookmarks bar">${icon("star", "sm")} Back to Edulink Desktop</a>`;
  if (ready) return `<details class="bm-setup"><summary>Bookmark help</summary><p>Google sign-in finishes on Edulink's own site. Then you click the <b>Back to Edulink Desktop</b> bookmark to come back here. Need it again? Drag this to your bookmarks bar:</p><div class="bm-row">${link}<button type="button" class="linkish" data-act="bm-copy">Copy it instead</button></div></details>`;
  return `<div class="bm-setup"><b>One-time setup</b>
    <p>Google sign-in finishes on Edulink's own site, so you need a bookmark that brings you back. Drag this button onto your bookmarks bar (press Ctrl+Shift+B if you can't see the bar):</p>
    <div class="bm-row">${link}<button type="button" class="linkish" data-act="bm-copy">Can't drag it? Copy it</button></div>
    <button type="button" class="linkish" data-act="bm-done">I've added it</button></div>`;
}

async function signInSso(provider) {
  const s = S.school;
  const url = provider === "google" ? s.google : s.microsoft;
  if (!url) return;
  const rememberEl = document.getElementById("remember");
  const remember = rememberEl ? rememberEl.checked : true;
  S.busy = "sso"; S.ssoProvider = provider; S.loginError = ""; render();
  try {
    const r = await Api.loginSso({
      schoolCode: s.code || "", schoolName: s.name || "", server: s.server,
      establishmentId: String(s.establishment_id), provider, url: new URL(url, s.server).href, remember,
    });
    S.saved = remember ? { school_code: s.code, school_name: s.name, server: s.server, establishment_id: s.establishment_id, username: (r.user && r.user.username) || "", has_password: false, method: provider, sso_url: url } : S.saved;
    S.busy = false;
    onSignedIn(r, s.name);
  } catch (e) {
    S.busy = false;
    S.loginError = e.message === "cancelled" ? "" : e.kind === "Other" ? e.message : e.kind === "Auth" ? `Sign-in didn't finish: ${e.message}` : errText(e);
    render();
  }
}

function renderApp() {
  const pageMeta = PAGES.find((p) => p[0] === S.page) || PAGES[0];
  const l = learner();
  const d = D();
  const hw = d.homework && !d.homework.error ? d.homework : null;
  const outstanding = hw ? hw.current.filter((h) => !h.completed).length : 0;
  const overdue = hw ? hw.current.filter((h) => !h.completed && M.diffDays(h.due, new Date()) < 0).length : 0;
  const cat = d.catering && !d.catering.error ? d.catering : null;

  const nav = PAGES.filter((p) => !p[3] || has(p[3])).map(([id, label, ic]) => {
    let count = "";
    if (id === "homework" && outstanding) count = `<span class="count ${overdue ? "bad" : ""}">${outstanding}</span>`;
    if (id === "catering" && cat && cat.balance !== null && cat.balance < S.settings.lowBalance) count = `<span class="count bad">Low</span>`;
    return `<button class="nav-item ${S.page === id ? "active" : ""}" data-act="page" data-page="${id}">${icon(ic)} ${label}${count}</button>`;
  }).join("");

  const learners = S.learners.length > 1
    ? `<div class="learners">${S.learners.map((x) => `
        <button class="learner ${x.id === S.learnerId ? "active" : ""}" data-act="learner" data-id="${esc(x.id)}">
          <span class="avatar" style="--c:${x.color}">${esc(initials(x))}</span>
          <span><b>${esc(x.forename)}</b><span>${esc(x.surname)}</span></span>
        </button>`).join("")}</div>`
    : `<div class="learners"><div class="learner active" style="cursor:default"><span class="avatar" style="--c:${l.color}">${esc(initials(l))}</span><span><b>${esc(l.forename)} ${esc(l.surname)}</b><span>Learner</span></span></div></div>`;

  const dark = document.documentElement.dataset.theme === "dark";
  const updated = S.loading ? "Updating…" : S.updated ? `Updated ${fmt.time(S.updated)}` : "";
  const subtitle = S.page === "overview" ? `${fmt.long(new Date())} · ${esc(l.forename)} ${esc(l.surname)}` : `${esc(l.forename)} ${esc(l.surname)}`;

  return `<div id="app">
    <aside class="sidebar">
      <div class="brand"><img src="logo.png" alt="" /><div><b>Edulink Desktop</b><span title="${esc(S.schoolName)}">${esc(S.schoolName || "Edulink One")}</span></div></div>
      ${learners}
      ${F.xpCard()}
      ${P.buddy()}
      ${nav}
      <div class="spacer"></div>
      <button class="nav-item" data-act="settings">${icon("tune")} Settings</button>
      <button class="nav-item" data-act="theme">${icon(dark ? "sun" : "moon")} ${dark ? "Light" : "Dark"} mode</button>
      <button class="nav-item" data-act="signout">${icon("logout")} Sign out</button>
    </aside>
    <main class="main">
      <div class="topbar">
        <div><h1>${S.page === "overview" ? "Today" : pageMeta[1]}</h1><div class="sub">${subtitle}</div></div>
        <div class="grow"></div>
        ${F.focusPill()}
        ${Api.isDemo ? `<span class="chip warn">Demo data</span>` : ""}
        <span class="updated">${updated}</span>
        <button class="icon-btn ${S.loading ? "spin" : ""}" data-act="refresh" title="Refresh (F5)">${icon("refresh")}</button>
      </div>
      <div class="content"><div class="content-inner">${renderPage()}</div></div>
    </main>
  </div>${renderOverlay()}`;
}
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function renderPage() {
  switch (S.page) {
    case "timetable": return pageTimetable();
    case "homework": return pageHomework();
    case "achievement": return pageAchievement();
    case "behaviour": return pageBehaviour();
    case "attendance": return pageAttendance();
    case "catering": return pageCatering();
    case "clubs": return pageClubs();
    case "insights": return F.pageInsights();
    case "badges": return F.pageBadges();
    case "learn": return L.page();
    default: return pageOverview();
  }
}

/** Wraps a module: skeleton while loading, error card on failure. */
function mod(key, fn, skeletonH = 120) {
  const v = D()[key];
  if (v === undefined || v === null) return `<div class="skeleton" style="height:${skeletonH}px"></div>`;
  if (v.error) return `<div class="card err">${icon("warning")} ${esc(v.error)}</div>`;
  return fn(v);
}
const empty = (ic, text) => `<div class="empty">${icon(ic)}${esc(text)}</div>`;

// --------------------------------------------------------------- overview
function pageOverview() {
  const now = new Date();
  const col1 = `
    ${has("timetable") ? mod("timetable", (tt) => heroCard(tt, now), 150) : ""}
    ${has("timetable") ? mod("timetable", (tt) => F.dayRibbon(tt, now), 0) : ""}
    ${has("timetable") ? mod("timetable", (tt) => dayCard(tt, now), 300) : ""}
    ${X.recapCard()}`;
  const col2 = `
    ${X.newsCard()}
    ${keepGoingCard(now)}
    ${F.tonightCard()}
    ${has("timetable") ? mod("timetable", (tt) => packCard(tt, now), 70) : ""}
    ${has("homework") ? `<div class="section-title">${icon("book", "sm")} Homework${mod("homework", (h) => { const n = h.current.filter((x) => !x.completed).length; return n ? `<span class="end">${n > 1 ? P.pickBtn("Pick") : ""}</span><span class="chip ${h.current.some((x) => !x.completed && M.diffDays(x.due, now) <= 1) ? "warn" : ""}">${n} to do</span>` : ""; }, 0)}</div>
      ${mod("homework", (h) => homeworkGroups(h.current.filter((x) => !x.completed || M.diffDays(x.due, now) >= 0).slice(0, 12), now), 280)}` : ""}`;
  const col3 = `
    ${X.testsCard()}
    ${F.missionCard()}
    ${has("catering") ? `<div class="section-title">${icon("restaurant", "sm")} Dinner money</div>${walletsStrip()}` : ""}
    ${has("clubs") ? `<div class="section-title">${icon("people", "sm")} Clubs</div>${mod("clubs", (c) => clubsList(c.slice(0, 4), now, true), 140)}` : ""}
    ${recordCard()}
    ${S.status ? `<div class="section-title">${icon("mail", "sm")} Edulink inbox</div>
      <div class="card notif"><div><b>${S.status.messages}</b><span>Messages</span></div><div><b>${S.status.forms}</b><span>Forms</span></div><div><b>${S.status.noticeboard}</b><span>Noticeboard</span></div></div>
      <button class="btn ghost" data-act="open-edulink" style="align-self:flex-start">${icon("open", "sm")} Open Edulink One</button>` : ""}`;
  return `<div class="grid overview"><div class="col">${col1}</div><div class="col">${col2}</div><div class="col">${col3}</div></div>`;
}

function keepGoingCard(now) {
  const h = D().homework;
  if (!h || h.error) return "";
  const items = h.current
    .filter((x) => !x.completed)
    .map((x) => ({ x, p: getProgress(x) }))
    .map((o) => ({ ...o, st: progressStats(o.p) }))
    .filter((o) => isPartway(o.st))
    .sort((a, b) => a.x.due - b.x.due);
  if (!items.length) return "";
  return `<div class="section-title">Keep going</div>
    <div class="card">${items.map(({ x, st }) => `
      <div class="card-row click keep" data-act="hw" data-id="${esc(x.id)}" style="--c:${subjectColor(x.subject)}">
        <div style="min-width:0;flex:1">
          <b><span style="color:var(--c)">${esc(x.subject)}:</span> ${esc(x.activity)}</b>
          <div class="sub">You've done part of it (${st.done} of ${st.total}), now why not finish the rest?${st.leftList.length ? ` Left: ${esc(st.leftList.slice(0, 3).join(", "))}${st.leftList.length > 3 ? ` +${st.leftList.length - 3} more` : ""}` : ""}</div>
          ${progressBar(st)}
        </div>
        <div class="end">${dueChip(x, now)}</div>
      </div>`).join("")}</div>`;
}

function heroCard(tt, now) {
  const st = M.currentState(tt.days, now);
  const next = M.nextLesson(tt.days, now);
  if (st.lesson) {
    const l = st.lesson;
    const pct = Math.min(100, Math.max(0, ((now - l.start) / (l.end - l.start)) * 100));
    return `<div class="hero">
      <div class="eyebrow">Now · until ${fmt.time(l.end)}</div>
      <div class="big">${esc(st.label)}</div>
      <div class="meta">${l.room ? `<span>${icon("place")} ${esc(l.room)}</span>` : ""}${l.teacher ? `<span>${icon("person")} ${esc(l.teacher)}</span>` : ""}<span>${icon("clock")} ${Math.ceil((l.end - now) / 60000)} min left</span></div>
      <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      ${next && M.dayKey(next.start) === M.dayKey(now) ? `<div class="next">Next: <b>${esc(next.subject)}</b> at ${fmt.time(next.start)}${next.room ? ` in ${esc(next.room)}` : ""}</div>` : ""}
    </div>`;
  }
  if (next) {
    const sameDay = M.dayKey(next.start) === M.dayKey(now);
    return `<div class="hero">
      <div class="eyebrow">${st.label === "Break" ? "Break · next lesson" : sameDay ? "Next lesson" : `Next lesson · ${relDay(next.start, now)}`}</div>
      <div class="big">${esc(next.subject)}</div>
      <div class="meta"><span>${icon("clock")} ${fmt.time(next.start)}–${fmt.time(next.end)}</span>${next.room ? `<span>${icon("place")} ${esc(next.room)}</span>` : ""}${next.teacher ? `<span>${icon("person")} ${esc(next.teacher)}</span>` : ""}</div>
      ${sameDay ? `<div class="next">${relTime(next.start, now)}</div>` : ""}
    </div>`;
  }
  return `<div class="hero"><div class="eyebrow">Timetable</div><div class="big">No lessons scheduled</div><div class="meta">Edulink hasn't published any upcoming lessons.</div></div>`;
}

function dayCard(tt, now) {
  const day = M.currentDay(tt.days, now);
  if (!day) return `<div class="card">${empty("calendar", "No upcoming school days")}</div>`;
  const isToday = M.dayKey(day.date) === M.dayKey(now);
  return `<div class="section-title">${icon("calendar", "sm")} ${isToday ? "Today" : relDay(day.date, now)}${day.cycleWeek ? `<span class="end chip">Week ${esc(day.cycleWeek)}</span>` : ""}</div>
    <div class="card timeline">${day.lessons.map((l) => {
      const cls = [l.isRegistration && !/^(form|tutor)/i.test(l.subject) ? "reg" : "", isToday && l.start <= now && now < l.end ? "now" : "", isToday && l.end <= now ? "past" : ""].join(" ");
      return `<div class="lesson ${cls}" style="--c:${l.isRegistration && !/^(form|tutor)/i.test(l.subject) ? "var(--border-strong)" : subjectColor(l.subject)}">
        <div class="time">${fmt.time(l.start)}<br><span class="faint">${fmt.time(l.end)}</span></div>
        <div class="stripe"></div>
        <div><b>${l.isRegistration && !/^(form|tutor)/i.test(l.subject) ? "Registration" : esc(l.subject)}</b><div class="sub">${[l.teacher, l.group].filter(Boolean).map(esc).join(" · ")}</div></div>
        <div class="sub">${esc(l.room || "")}</div>
      </div>`;
    }).join("")}</div>`;
}

function packCard(tt, now) {
  // Pack for the next school day after today (or today before school starts).
  const today = tt.days.get(M.dayKey(now));
  let day = today && today.start && now < today.start ? today : null;
  if (!day) {
    const k = [...tt.days.keys()].filter((x) => x > M.dayKey(now)).sort()[0];
    day = k ? tt.days.get(k) : null;
  }
  if (!day) return "";
  const items = M.kitFor(day.teaching, M.parseKitRules(S.settings.kitRules), day.date, day.cycleWeek);
  const label = M.dayKey(day.date) === M.dayKey(now) ? "today" : relDay(day.date, now) === "Tomorrow" ? "tomorrow" : fmt.dow(day.date);
  return `<div class="section-title">${icon("bag", "sm")} Pack for ${esc(label)}</div>
    <div class="card ${items.length ? "alert" : ""}"><div class="card-row">
      <span class="ico ${items.length ? "bad" : ""}">${icon("bag")}</span>
      <div><b>${items.length ? esc(items.join(", ")) : "Nothing extra"}</b><div class="sub">${esc(day.teaching.map((l) => l.subject).filter((v, i, a) => a.indexOf(v) === i).join(", "))}</div></div>
    </div></div>`;
}

function homeworkGroups(list, now) {
  if (!list.length) return `<div class="card">${empty("check_circle", "No homework due")}</div>`;
  const groups = new Map();
  for (const h of list) {
    const k = M.dayKey(h.due);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(h);
  }
  const anyUrgent = list.some((h) => !h.completed && M.diffDays(h.due, now) <= 1);
  return `<div class="card ${anyUrgent ? "amber" : ""}">${[...groups.values()].map((items) => {
    const d = items[0].due;
    const n = M.diffDays(d, now);
    const c = subjectColor(items[0].subject);
    return `<div class="hw-group">
      <div class="date-block ${n === 0 ? "today" : n < 0 ? "overdue" : ""}"><div class="dow">${fmt.dow(d)}</div><div class="dnum">${d.getDate()}</div><div class="mon">${fmt.mon(d)}</div></div>
      <div class="hw-items" style="--c:${c}">${items.map((h) => `
        <div class="hw-item ${h.completed ? "done" : ""}" data-act="hw" data-id="${esc(h.id)}">${P.tickBtn(h, "sm")}<span><b>${esc(h.subject)}:</b> ${esc(h.activity)}</span></div>`).join("")}</div>
    </div>`;
  }).join("")}</div>`;
}

function walletsStrip() {
  const list = S.learners.map((l) => ({ l, c: S.data[l.id] && S.data[l.id].catering }));
  return `<div class="wallets">${list.map(({ l, c }) => {
    const bal = c && !c.error ? c.balance : null;
    const low = bal !== null && bal < S.settings.lowBalance;
    return `<div class="card card-row" data-act="wallet" data-id="${esc(l.id)}">
      <span class="ico ${low ? "bad" : ""}">${icon("wallet")}</span>
      <div><b>${esc(l.forename)}</b><div class="sub" ${low ? 'style="color:var(--bad);font-weight:600"' : ""}>${c === undefined || c === null ? "…" : c.error ? "Unavailable" : fmt.money(bal)}</div></div>
    </div>`;
  }).join("")}</div>`;
}

function clubsList(clubs, now, compact) {
  if (!clubs.length) return `<div class="card">${empty("people", "Not a member of any clubs")}</div>`;
  return `<div class="row-list">${clubs.map((c) => `
    <div class="card card-row">
      <span class="ico">${icon("people")}</span>
      <div style="min-width:0;flex:1"><b>${esc(c.name)}</b><div class="sub">${c.next ? `${c.next > now ? relTime(c.next, now) : fmt.short(c.next)}${compact ? "" : ` · ${fmt.short(c.next)} ${fmt.time(c.next)}`}` : "No session scheduled"}${c.location ? ` · ${esc(c.location)}` : ""}</div>
      ${!compact && c.description ? `<div class="sub" style="margin-top:4px">${esc(c.description)}</div>` : ""}
      ${compact ? "" : P.clubExtras(c, false)}</div>
      ${compact ? `<div class="end">${P.clubExtras(c, true)}</div>` : ""}
    </div>`).join("")}</div>`;
}

function recordCard() {
  const d = D();
  const ys = M.academicYearStart(new Date());
  const rows = [];
  if (has("achievement") && d.achievement && !d.achievement.error) {
    const yr = d.achievement.filter((e) => e.date >= ys);
    rows.push(`<div class="card-row click" data-act="page" data-page="achievement"><span class="ico">${icon("star")}</span><div><b>${yr.reduce((s, e) => s + e.points, 0)} achievement points</b><div class="sub">${yr.length} this year${d.achievement[0] ? ` · latest ${lc(relDay(d.achievement[0].date))}` : ""}</div></div></div>`);
  }
  if (has("behaviour") && d.behaviour && !d.behaviour.error) {
    const yr = d.behaviour.events.filter((e) => e.date >= ys);
    const bp = yr.reduce((s, e) => s + Math.abs(e.points), 0);
    rows.push(`<div class="card-row click" data-act="page" data-page="behaviour"><span class="ico">${icon("flag")}</span><div><b>${bp} behaviour point${bp === 1 ? "" : "s"}</b><div class="sub">${yr.length} event${yr.length === 1 ? "" : "s"} this year${d.behaviour.events[0] ? ` · latest ${lc(relDay(d.behaviour.events[0].date))}` : ""}</div></div></div>`);
  }
  if (has("attendance") && d.attendance && !d.attendance.error && d.attendance.length) {
    const a = attendanceTotals(d.attendance);
    rows.push(`<div class="card-row click" data-act="page" data-page="attendance"><span class="ico">${icon("event_ok")}</span><div><b>${a.pct === null ? "—" : a.pct.toFixed(1) + "%"} attendance</b><div class="sub">${a.absent} absent session${a.absent === 1 ? "" : "s"} recently</div></div></div>`);
  }
  if (!rows.length) return "";
  return `<div class="section-title">${icon("school", "sm")} School record</div><div class="card">${rows.join("")}</div>`;
}

// -------------------------------------------------------------- timetable
function pageTimetable() {
  const tt = D().timetable;
  const mon = S.ttWeek;
  const days = [0, 1, 2, 3, 4].map((i) => M.addDays(mon, i));
  const head = `<div class="tt-head">
    <button class="icon-btn" data-act="week" data-dir="-1" title="Previous week">${icon("left")}</button>
    <button class="icon-btn" data-act="week" data-dir="1" title="Next week">${icon("right")}</button>
    <div class="title">Week of ${fmt.date(mon)}</div>
    <button class="btn" data-act="week" data-dir="0">This week</button>
    <div style="flex:1"></div>
    <button class="btn" data-act="print" title="Print this week (Ctrl+P)">${icon("print", "sm")} Print</button>
  </div>`;
  if (tt === undefined || tt === null || (tt && !tt.error && !weekCovered(tt, mon))) return head + `<div class="skeleton" style="height:420px"></div>`;
  if (tt.error) return head + `<div class="card err">${icon("warning")} ${esc(tt.error)}</div>`;

  const schoolDays = days.map((d) => tt.days.get(M.dayKey(d)) || null);
  if (!schoolDays.some(Boolean)) return head + `<div class="card">${empty("calendar", "No school this week")}</div>`;
  const cyc = schoolDays.find((d) => d && d.cycleWeek);
  // Rows are the union of period start times across the week.
  const rowMap = new Map();
  for (const d of schoolDays) if (d) for (const p of d.slots) {
    const k = fmt.time(p.start);
    if (!rowMap.has(k)) rowMap.set(k, { key: k, label: p.label, start: p.start, end: p.end, reg: M.isRegistrationName(p.label) });
  }
  // Hide periods with no lessons on any day this week (e.g. an unused P6).
  const used = new Set(schoolDays.flatMap((d) => (d ? d.lessons.map((l) => fmt.time(l.start)) : [])));
  const rows = [...rowMap.values()].filter((r) => used.has(r.key)).sort((a, b) => a.key.localeCompare(b.key));
  const now = new Date();
  const todayKey = M.dayKey(now);
  let html = `<div class="tt" style="grid-template-columns:64px repeat(5,minmax(0,1fr))"><div></div>`;
  days.forEach((d) => {
    html += `<div class="colhead ${M.dayKey(d) === todayKey ? "today" : ""}"><b>${d.toLocaleDateString("en-GB", { weekday: "long" })}</b>${d.getDate()} ${fmt.mon(d)}${X.ttTests(d)}</div>`;
  });
  for (const r of rows) {
    // Number-only labels get a "P" ("1" → "P1"); labels like "P1" are shown as they are.
    const rowLabel = r.reg ? (/^f(orm)?$/i.test(r.label) ? "Form" : "Reg") : /^\d+$/.test(r.label) ? "P" + r.label : r.label;
    html += `<div class="rowhead"><b>${esc(rowLabel)}</b>${r.key}</div>`;
    schoolDays.forEach((day, i) => {
      if (!day) {
        html += `<div class="cell free">${r === rows[0] ? '<span class="faint" style="font-size:12.5px">No school</span>' : ""}</div>`;
        return;
      }
      const l = day.lessons.find((x) => fmt.time(x.start) === r.key);
      if (!l) { html += `<div class="cell empty"></div>`; return; }
      const nowCls = l.start <= now && now < l.end ? "now" : "";
      if (l.isRegistration && !/^(form|tutor)/i.test(l.subject)) {
        html += `<div class="cell reg ${nowCls}" style="--c:var(--border-strong)"><span class="sub">Registration${l.room ? " · " + esc(l.room) : ""}</span></div>`;
      } else {
        html += `<div class="cell ${nowCls}" style="--c:${subjectColor(l.subject)}" title="${esc(l.group)}">
          <b>${esc(l.subject)}</b><span class="sub">${esc(l.room || "")}</span><span class="sub">${esc(l.teacher || "")}</span></div>`;
      }
    });
  }
  html += `</div>`;
  return head + (cyc ? `<div style="margin:-6px 0 14px"><span class="chip primary">Week ${esc(cyc.cycleWeek)}</span></div>` : "") + html;
}

// --------------------------------------------------------------- homework
function pageHomework() {
  return mod("homework", (h) => {
    const now = new Date();
    const q = S.hwQuery.trim().toLowerCase();
    let list = F.filterHw(S.hwTab === "past" ? h.past : S.hwTab === "todo" ? h.current.filter((x) => !x.completed) : h.current);
    if (q) list = list.filter((x) => (x.subject + " " + x.activity + " " + x.setBy).toLowerCase().includes(q));
    const todo = h.current.filter((x) => !x.completed).length;
    const bar = `<div class="toolbar">
      <div class="seg">
        <button class="${S.hwTab === "todo" ? "on" : ""}" data-act="hwtab" data-tab="todo">To do (${todo})</button>
        <button class="${S.hwTab === "current" ? "on" : ""}" data-act="hwtab" data-tab="current">Current (${h.current.length})</button>
        <button class="${S.hwTab === "past" ? "on" : ""}" data-act="hwtab" data-tab="past">Past (${h.past.length})</button>
      </div>
      <div class="search">${icon("search", "sm")}<input id="hwq" placeholder="Search homework" value="${esc(S.hwQuery)}" /></div>
      <span style="margin-left:auto"></span>${todo > 1 ? P.pickBtn() : ""}
      <button class="btn primary" data-act="task-new">${icon("plus", "sm")} Add your own task</button>
    </div>${F.subjectChips(h)}`;
    const strip = S.hwTab !== "past" ? F.workloadStrip(h) : "";
    if (!list.length) return strip + bar + `<div class="card">${empty("check_circle", q ? "No homework matches your search" : S.hwTab === "past" ? "No past homework" : "Nothing to do")}</div>`;
    return strip + bar + `<div class="row-list">${list.map((x) => {
      const c = subjectColor(x.subject);
      return `<div class="card click hw-card ${x.completed ? "done" : ""}" style="--c:${c};--c-text:${c}" data-act="hw" data-id="${esc(x.id)}">
        <div class="stripe"></div>${S.hwTab !== "past" ? P.tickBtn(x) : ""}
        <div style="min-width:0"><div class="subj">${esc(x.subject)}${x.personal ? ` <span class="chip mine">Your task</span>` : ""}</div><b>${esc(x.activity)}</b>
          <div class="sub"><span>${icon("calendar", "sm")} Due ${fmt.short(x.due)}</span>${x.setBy ? `<span>${icon("person", "sm")} ${esc(x.setBy)}</span>` : ""}${x.attachments.length ? `<span>${icon("attach", "sm")} ${x.attachments.length}</span>` : ""}${x.status ? `<span>${esc(x.status)}</span>` : ""}</div></div>
        <div class="end">${F.planChip(x)}${dueChip(x, now)}${(() => { const st = progressStats(getProgress(x)); return st.total && !x.completed ? `<span class="chip ${st.left ? "" : "good"}" title="My progress">${st.done}/${st.total}</span>` : ""; })()}</div>
      </div>`;
    }).join("")}</div>`;
  }, 400);
}

function findHomework(id) {
  const h = D().homework;
  if (!h || h.error) return null;
  return h.current.find((x) => x.id === id) || h.past.find((x) => x.id === id) || null;
}

// ------------------------------------------------------- personal progress
// Your own notes on how far through a homework you are. Kept on this PC
// only (localStorage), never sent to Edulink.
const PROGRESS_KEY = "edl.progress";
const progressStore = (() => { try { return JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}"); } catch { return {}; } })();
const progressId = (hw) => `${S.learnerId}:${hw.id}`;
const EMPTY_PROGRESS = { mode: "list", done: "", left: "", n: "", t: "" };
const getProgress = (hw) => ({ ...EMPTY_PROGRESS, ...(progressStore[progressId(hw)] || {}) });
function setProgress(hw, p) {
  const st = progressStats(p);
  const blank = !st.total && !p.done && !p.left && !p.n && !p.t;
  if (blank && p.mode !== "count") delete progressStore[progressId(hw)];
  else progressStore[progressId(hw)] = { ...p, updated: Date.now() };
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressStore)); } catch {}
  if (typeof pushRemindersSoon === "function") pushRemindersSoon();
  if (st.done > 0 && typeof F !== "undefined") F.onProgress(hw);
}
const lines = (t) => String(t || "").split(/\r?\n/).map((x) => x.replace(/^[-*•\s]+/, "").trim()).filter(Boolean);
function progressStats(p) {
  if (p.mode === "count") {
    const n = Math.max(0, parseInt(p.n, 10) || 0), t = Math.max(0, parseInt(p.t, 10) || 0);
    const total = Math.max(t, n);
    return { done: n, total, left: total - n, doneList: [], leftList: [] };
  }
  const d = lines(p.done), l = lines(p.left);
  return { done: d.length, total: d.length + l.length, left: l.length, doneList: d, leftList: l };
}
const isPartway = (st) => st.done > 0 && st.left > 0;
function progressBar(st) {
  const pct = st.total ? (st.done / st.total) * 100 : 0;
  return `<div class="prog-bar"><i style="width:${pct.toFixed(1)}%"></i></div>`;
}
function progressSummary(p) {
  const st = progressStats(p);
  if (!st.total) return `<div class="faint" style="font-size:12.5px">Nothing tracked yet. Fill this in to get a nudge on the Overview when you're partway through.</div>`;
  let msg;
  if (st.left === 0) msg = `<b>All ${st.total} done.</b> Nice. If it's handed in, mark it as done below.`;
  else if (st.done === 0) msg = `<b>${st.left} to go.</b> Start with the first one.`;
  else msg = `<b>${st.done} of ${st.total} done, ${st.left} left.</b> You've done part of it, now why not finish the rest?`;
  return `${progressBar(st)}<div style="font-size:13px;margin-top:6px">${msg}</div>`;
}

async function openHomework(id) {
  const hw = findHomework(id);
  if (!hw) return;
  S.overlay = { type: "homework", hw, details: hw.description !== undefined ? { html: hw.description } : null };
  render();
  if (hw.description === undefined) {
    try {
      const r = await Api.homeworkDetails(S.learnerId, hw.id, hw.source);
      hw.description = (r.homework && r.homework.description) || "";
    } catch (e) {
      hw.description = null;
      hw.descError = errText(e);
    }
    if (S.overlay && S.overlay.hw === hw) { S.overlay.details = { html: hw.description }; render(); }
  }
}

async function toggleHomework(hw) {
  if (F.togglePersonal(hw)) return;
  const target = !hw.completed;
  S.busy = true; render();
  try {
    await Api.homeworkCompleted(S.learnerId, hw.id, hw.source, target);
    hw.completed = target;
    hw.status = target ? "Submitted" : "Not submitted";
    if (target) F.celebrateDone(hw); else toast("Marked as not done");
  } catch (e) {
    toast(errText(e), true);
  } finally {
    S.busy = false; render();
  }
}

// ------------------------------------------------------------ achievement
function monthBars(events, valueFn) {
  const now = new Date();
  const ys = M.academicYearStart(now);
  const months = [];
  for (let d = new Date(ys); d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(new Date(d));
  if (months.length < 3) for (let i = months.length; i < 3; i++) months.unshift(new Date(months[0].getFullYear(), months[0].getMonth() - 1, 1));
  const vals = months.map((m) => valueFn(events.filter((e) => e.date.getFullYear() === m.getFullYear() && e.date.getMonth() === m.getMonth())));
  const max = Math.max(1, ...vals);
  return `<div class="bars">${months.map((m, i) => `<div class="b ${i === months.length - 1 ? "cur" : ""}"><em>${vals[i] || ""}</em><i style="height:${(vals[i] / max) * 100}%"></i><span>${fmt.mon(m)}</span></div>`).join("")}</div>`;
}
function eventList(events, positive) {
  if (!events.length) return `<div class="card">${empty(positive ? "star" : "check_circle", positive ? "No achievements recorded yet" : "No behaviour points recorded")}</div>`;
  return `<div class="card">${events.map((e, i) => `
    <div class="event" ${positive ? "" : `data-ev="${i}" data-pts="${Math.abs(e.points || 0)}"`}>
      <div class="date-block"><div class="dow">${fmt.dow(e.date)}</div><div class="dnum">${e.date.getDate()}</div><div class="mon">${fmt.mon(e.date)}</div></div>
      <div style="min-width:0"><b>${esc(e.types.join(", ") || (positive ? "Achievement" : "Behaviour"))}</b>
        <div class="sub">${[e.staff, e.lesson, e.activity, e.status].filter(Boolean).map(esc).join(" · ") || fmt.date(e.date)}</div>
        ${e.comments ? `<div class="quote selectable">${esc(e.comments)}</div>` : ""}</div>
      <div class="pts ${positive ? "" : "neg"}">${positive ? (e.points ? "+" + e.points : "") : e.points ? Math.abs(e.points) : ""}</div>
    </div>`).join("")}</div>`;
}
function pageAchievement() {
  return mod("achievement", (ev) => {
    const now = new Date();
    const ys = M.academicYearStart(now);
    const yr = ev.filter((e) => e.date >= ys);
    const wk = ev.filter((e) => e.date >= M.mondayOf(now));
    const pts = (l) => l.reduce((s, e) => s + e.points, 0);
    return `<div class="stats">
      <div class="card stat good"><div class="label">${icon("star", "sm")} Points this year</div><div class="value">${pts(yr)}</div><div class="foot">Since ${fmt.date(ys)}</div></div>
      <div class="card stat"><div class="label">Awards this year</div><div class="value">${yr.length}</div><div class="foot">${ev.length} in total</div></div>
      <div class="card stat"><div class="label">This week</div><div class="value">${pts(wk)} <small>pts</small></div><div class="foot">${wk.length} award${wk.length === 1 ? "" : "s"}</div></div>
      <div class="card stat"><div class="label">Latest</div><div class="value" style="font-size:20px;margin-top:10px">${ev[0] ? relDay(ev[0].date, now) : "—"}</div><div class="foot">${ev[0] ? esc(ev[0].types[0] || "") : ""}</div></div>
    </div>
    <div class="two"><div class="col"><div class="section-title">Recent achievements</div>${eventList(ev, true)}</div>
    <div class="col"><div class="section-title">Points by month</div><div class="card chart">${monthBars(ev, pts)}</div></div></div>`;
  }, 400);
}

function pageBehaviour() {
  return mod("behaviour", (b) => {
    const now = new Date();
    const ys = M.academicYearStart(now);
    const yr = b.events.filter((e) => e.date >= ys);
    const recent = b.events.filter((e) => M.diffDays(now, e.date) <= 30);
    const det = b.detentions.filter((x) => x.date);
    // Edulink may store behaviour points as negative numbers; add up their size.
    const pts = (l) => l.reduce((s, e) => s + Math.abs(e.points), 0);
    const n = (l) => `${l.length} event${l.length === 1 ? "" : "s"}`;
    return `<div class="stats">
      <div class="card stat ${yr.length ? "warn" : "good"}"><div class="label">${icon("flag", "sm")} Points this year</div><div class="value">${pts(yr)}</div><div class="foot">${n(yr)} since ${fmt.date(ys)}</div></div>
      <div class="card stat"><div class="label">Last 30 days</div><div class="value">${pts(recent)} <small>pts</small></div><div class="foot">${recent.length ? n(recent) : "Clean record this month"}</div></div>
      <div class="card stat"><div class="label">Detentions</div><div class="value">${det.length}</div><div class="foot">${det.filter((x) => x.date >= M.startOfDay(now)).length} upcoming</div></div>
      <div class="card stat"><div class="label">Latest</div><div class="value" style="font-size:20px;margin-top:10px">${b.events[0] ? relDay(b.events[0].date, now) : "—"}</div><div class="foot">${b.events[0] ? esc(b.events[0].types[0] || "") : "None recorded"}</div></div>
    </div>
    <div class="two"><div class="col"><div class="section-title">Behaviour events</div>${eventList(b.events, false)}
      ${det.length ? `<div class="section-title">Detentions</div><div class="card">${det.map((x) => `<div class="card-row"><span class="ico">${icon("clock")}</span><div><b>${esc(x.description)}</b><div class="sub">${fmt.short(x.date)}${x.start ? " · " + esc(x.start) : ""}${x.location ? " · " + esc(x.location) : ""}</div></div>${x.attended ? `<span class="end chip">${esc(x.attended)}</span>` : ""}</div>`).join("")}</div>` : ""}</div>
    <div class="col"><div class="section-title">Points by month</div><div class="card chart">${monthBars(b.events, pts)}</div></div></div>`;
  }, 400);
}

// ------------------------------------------------------------- attendance
function attendanceTotals(months) {
  const t = months.reduce((a, m) => ({ present: a.present + m.present, absent: a.absent + m.absent, unauthorised: a.unauthorised + m.unauthorised }), { present: 0, absent: 0, unauthorised: 0 });
  const total = t.present + t.absent + t.unauthorised;
  return { ...t, total, pct: total ? (t.present / total) * 100 : null };
}
function pageAttendance() {
  return mod("attendance", (months) => {
    if (!months.length) return `<div class="card">${empty("event_ok", "Your school hasn't shared attendance yet")}</div>`;
    const t = attendanceTotals(months);
    const cls = t.pct === null ? "" : t.pct >= 96 ? "good" : t.pct >= 90 ? "warn" : "bad";
    const ex = months.flatMap((m) => m.exceptions);
    return `<div class="stats">
      <div class="card stat ${cls}"><div class="label">${icon("event_ok", "sm")} Attendance</div><div class="value">${t.pct === null ? "—" : t.pct.toFixed(1)}<small>%</small></div><div class="foot">${months.length} month${months.length === 1 ? "" : "s"} shown by Edulink</div></div>
      <div class="card stat"><div class="label">Present</div><div class="value">${t.present}</div><div class="foot">sessions</div></div>
      <div class="card stat ${t.absent ? "warn" : ""}"><div class="label">Absent</div><div class="value">${t.absent}</div><div class="foot">sessions</div></div>
      <div class="card stat ${t.unauthorised ? "bad" : ""}"><div class="label">Unauthorised</div><div class="value">${t.unauthorised}</div><div class="foot">sessions</div></div>
    </div>
    <div class="two"><div class="col"><div class="section-title">By month</div>${months.map((m) => {
      const tot = m.present + m.absent + m.unauthorised || 1;
      const pct = (m.present / tot) * 100;
      return `<div class="card pad"><div style="display:flex;align-items:baseline;gap:10px;margin-bottom:10px"><b style="font-size:15px">${esc(fmt.month(m.month))}</b><span class="muted">${pct.toFixed(1)}% present</span></div>
        <div class="meter"><i class="p" style="width:${(m.present / tot) * 100}%"></i><i class="a" style="width:${(m.absent / tot) * 100}%"></i><i class="u" style="width:${(m.unauthorised / tot) * 100}%"></i></div>
        <div class="legend"><span style="--k:var(--good)">Present ${m.present}</span><span style="--k:var(--warn)">Absent ${m.absent}</span><span style="--k:var(--bad)">Unauthorised ${m.unauthorised}</span></div></div>`;
    }).join("")}</div>
    <div class="col"><div class="section-title">Absences and lates</div><div class="card">${ex.length ? ex.map((e) => `
      <div class="card-row"><span class="ico ${e.type.toLowerCase() === "absent" ? "bad" : ""}">${icon(e.type.toLowerCase() === "absent" ? "warning" : "clock")}</span>
        <div><b>${esc(e.description || e.type)}</b><div class="sub">${fmt.short(e.date)}${e.period ? " · " + esc(e.period) : ""}</div></div>
        <span class="end chip ${e.type.toLowerCase() === "absent" ? "warn" : ""}">${esc(e.type)}</span></div>`).join("") : empty("check_circle", "No absences recorded")}</div></div></div>`;
  }, 300);
}

// --------------------------------------------------------------- catering
function pageCatering() {
  return mod("catering", (c) => {
    const now = new Date();
    const low = c.balance !== null && c.balance < S.settings.lowBalance;
    const purchases = c.transactions.filter((t) => !t.isTopUp);
    const groups = new Map();
    for (const t of c.transactions) {
      const k = M.dayKey(t.when);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(t);
    }
    const avgDays = new Set(purchases.map((t) => M.dayKey(t.when))).size;
    const avg = avgDays ? -purchases.reduce((s, t) => s + t.total, 0) / avgDays : 0;
    return `<div class="two"><div class="col">
      <div class="card balance"><div class="wallet ${low ? "low" : ""}">${icon("wallet", "lg")}</div>
        <div><div class="muted" style="font-weight:550">Balance</div><div class="amt" ${low ? 'style="color:var(--bad)"' : ""}>${fmt.money(c.balance)}</div></div>
        <div style="margin-left:auto">${low ? `<span class="chip bad">${icon("warning", "sm")} Below ${fmt.money(S.settings.lowBalance)}</span>` : ""}</div></div>
      ${F.cateringForecast(c)}
      <div class="section-title">Recent transactions</div>
      <div class="card">${c.transactions.length ? [...groups.entries()].map(([k, list]) => `<div class="day-label">${relDay(list[0].when, now)}</div>${list.map((t) => `
        <div class="tx"><b>${t.isTopUp ? "Top-up" : esc(t.items.map((i) => titleCase(i.name)).join(", ")) || "Purchase"}</b>
          <div class="amount ${t.total > 0 ? "in" : ""}">${t.total > 0 ? "+" : ""}${fmt.money(t.total)}</div>
          <div class="items">${fmt.time(t.when)}${t.items.length > 1 ? " · " + t.items.map((i) => `${esc(titleCase(i.name))} ${fmt.money(-i.price)}`).join(", ") : ""}</div></div>`).join("")}`).join("") : empty("restaurant", "No recent transactions")}</div>
    </div>
    <div class="col">
      <div class="stats" style="grid-template-columns:1fr 1fr;margin:0">
        <div class="card stat"><div class="label">Spent today</div><div class="value">${fmt.money(M.spentSince(c, M.startOfDay(now)))}</div></div>
        <div class="card stat"><div class="label">This week</div><div class="value">${fmt.money(M.spentSince(c, M.mondayOf(now)))}</div></div>
        <div class="card stat"><div class="label">Avg per day</div><div class="value">${fmt.money(avg)}</div><div class="foot">on days with purchases</div></div>
        <div class="card stat"><div class="label">Last top-up</div><div class="value" style="font-size:20px;margin-top:10px">${(() => { const t = c.transactions.find((x) => x.isTopUp); return t ? fmt.money(t.total) : "—"; })()}</div><div class="foot">${(() => { const t = c.transactions.find((x) => x.isTopUp); return t ? relDay(t.when, now) : ""; })()}</div></div>
      </div>
      ${S.learners.length > 1 ? `<div class="section-title">Everyone</div>${walletsStrip()}` : ""}
      <div class="faint" style="font-size:12px;margin-top:6px">Low balance warning below ${fmt.money(S.settings.lowBalance)} — change it in Settings. Top up through your school's payment system.</div>
    </div></div>`;
  }, 300);
}
const titleCase = (s) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function pageClubs() {
  return mod("clubs", (c) => clubsList(c, new Date(), false), 300);
}

// --------------------------------------------------------------- overlays
function renderOverlay() {
  const o = S.overlay;
  if (!o) return "";
  if (F.overlays[o.type]) return F.overlays[o.type](o);
  if (o.type === "homework") {
    const h = o.hw;
    const c = subjectColor(h.subject);
    let desc;
    if (!o.details) desc = `<div class="skeleton" style="height:120px"></div>`;
    else if (h.descError) desc = `<div class="err" style="padding:0">${icon("warning")} ${esc(h.descError)}</div>`;
    else if (!o.details.html) desc = `<p class="muted">No description was added.</p>`;
    else desc = `<div class="hw-desc" id="hwdesc"></div>`;
    return `<div class="scrim" data-act="close"></div>
      <div class="drawer" role="dialog">
        <header style="--c-text:${c}"><div class="t"><div class="subj">${esc(h.subject)}</div><h2>${esc(h.activity)}</h2></div>
          <button class="icon-btn" data-act="close" title="Close">${icon("close")}</button></header>
        <div class="detail-body">
          <dl class="kv"><dt>Due</dt><dd>${fmt.long(h.due)} ${dueChip(h)}</dd>
            ${h.setOn ? `<dt>Set</dt><dd>${fmt.long(h.setOn)}</dd>` : ""}
            ${h.setBy ? `<dt>Set by</dt><dd>${esc(h.setBy)}</dd>` : ""}
            ${h.status ? `<dt>Status</dt><dd>${esc(h.status)}</dd>` : ""}
            ${h.source && h.source !== "EduLink" ? `<dt>Source</dt><dd>${esc(h.source)}</dd>` : ""}</dl>
          ${desc}
          ${L.drawerHint(h)}
          ${progressEditor(h)}
          ${F.drawerExtras(h)}
          ${h.attachments.length ? `<div class="section-title" style="margin-top:18px">${icon("attach", "sm")} Attachments</div>${h.attachments.map((a) => `<div class="attach">${icon("attach", "sm")}<span>${esc(a.name)}</span><span class="faint" style="margin-left:auto">${a.size ? Math.max(1, Math.round(a.size / 1024)) + " KB" : ""}</span></div>`).join("")}<div class="faint" style="font-size:12px;margin-top:8px">Download attachments from Edulink One.</div>` : ""}
        </div>
        <footer>
          ${h.attachments.length ? `<button class="btn ghost" data-act="open-edulink">${icon("open", "sm")} Open Edulink</button>` : ""}
          <button class="btn ${h.completed ? "" : "primary"}" data-act="toggle-hw" ${S.busy ? "disabled" : ""}>${icon(h.completed ? "close" : "check", "sm")} ${h.completed ? "Mark as not done" : "Mark as done"}</button>
        </footer>
      </div>`;
  }
  if (o.type === "settings") {
    const s = S.settings;
    return `<div class="scrim" data-act="close"></div>
      <form class="modal" data-form="settings">
        <header>Settings</header>
        <div class="body">
          <div class="field"><label>Theme</label><select class="input" name="theme">${["system", "light", "dark"].map((t) => `<option value="${t}" ${s.theme === t ? "selected" : ""}>${t[0].toUpperCase() + t.slice(1)}</option>`).join("")}</select></div>
          <div class="field"><label>Low dinner money warning (£)</label><input class="input" name="lowBalance" type="number" min="0" step="0.5" value="${esc(s.lowBalance)}" /></div>
          <div class="field"><label>Refresh automatically every (minutes)</label><input class="input" name="refreshMinutes" type="number" min="5" max="240" value="${esc(s.refreshMinutes)}" /><span class="hint">Edulink rate-limits busy apps, so 15 minutes or more is kind to it.</span></div>
          ${remindersSettings(s)}
          ${P.settingsFields(s)}
          ${X.backupFields()}
          <div class="field"><label>Subject colours</label><textarea class="input" name="subjectColors" style="min-height:150px">${esc(s.subjectColors)}</textarea><span class="hint">One per line: <code>subject = colour</code>. Colours: blue, red, pink, yellow, green, orange, purple, teal, brown, lime, indigo, or a code like <code>#ff8800</code>. Use <code>none</code> for grey. The first matching line wins, and anything not listed is grey. Leave it empty for automatic colours.</span></div>
          <div class="field"><label>Kit rules</label><textarea class="input" name="kitRules">${esc(s.kitRules)}</textarea><span class="hint">One per line: <code>subject keyword = item</code>. For kit that swaps each week, list the items with <code>|</code> and add the date of a week when the first item applies, e.g. <code>PE = Football kit | Basketball kit @ 2026-11-16</code>. To follow your timetable's Week A / Week B instead, write <code>PE = Football @ A | Basketball @ B</code>. The first matching line wins.</span></div>
        </div>
        <footer><button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary">Save</button></footer>
      </form>`;
  }
  if (o.type === "signout") {
    return `<div class="scrim" data-act="close"></div>
      <div class="modal"><header>Sign out?</header>
        <div class="body"><p class="muted" style="margin-top:0">Choose whether this ${DEVICE} should remember your school and username.</p></div>
        <footer><button class="btn" data-act="close">Cancel</button><button class="btn" data-act="signout-forget">Sign out and forget me</button><button class="btn primary" data-act="signout-keep">Sign out</button></footer></div>`;
  }
  return "";
}
function progressEditor(h) {
  const p = getProgress(h);
  const body = p.mode === "count"
    ? `<div class="prog-count">I've done <input class="input" id="prog-n" data-prog="n" type="number" min="0" value="${esc(p.n)}" /> out of <input class="input" id="prog-t" data-prog="t" type="number" min="0" value="${esc(p.t)}" /></div>`
    : `<div class="prog-lists">
        <div class="field"><label for="prog-done">What you've done</label><textarea class="input prog-ta" id="prog-done" data-prog="done" placeholder="One per line, e.g.&#10;Questions 1–4">${esc(p.done)}</textarea></div>
        <div class="field"><label for="prog-left">What's left</label><textarea class="input prog-ta" id="prog-left" data-prog="left" placeholder="One per line, e.g.&#10;Questions 5–8&#10;Extension task">${esc(p.left)}</textarea></div>
      </div>`;
  return `<div class="section-title" style="margin-top:20px">My progress<span class="end faint" style="text-transform:none;letter-spacing:0;font-weight:500">Only saved on this ${DEVICE}</span></div>
    <div class="card pad prog-card">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <div class="seg"><button class="${p.mode !== "count" ? "on" : ""}" data-act="progmode" data-mode="list">List</button><button class="${p.mode === "count" ? "on" : ""}" data-act="progmode" data-mode="count">Numbers</button></div>
        <div style="flex:1"></div>
        ${X.suggestBtn(h)}
        <button class="btn ghost" data-act="progclear" style="font-size:12.5px">Clear</button>
      </div>
      ${body}
      ${p.mode !== "count" ? `<div class="faint" style="font-size:12px;margin:-4px 0 10px">Tip: when you finish something, move its line from "What's left" to "What you've done".</div>` : ""}
      <div id="prog-summary">${progressSummary(p)}</div>
    </div>`;
}

function remindersSettings(s) {
  const r = { ...DEFAULT_REMINDERS, ...(s.reminders || {}) };
  return `<div class="field"><label>Homework reminders</label>
    <div class="card pad" style="display:flex;flex-direction:column;gap:12px">
      <label class="checkbox"><input type="checkbox" name="remEnabled" ${r.enabled ? "checked" : ""} /> Remind me about homework I've started but not finished</label>
      ${WEB ? `<input type="hidden" name="remTray" value="${r.tray ? "on" : ""}" />` : `<label class="checkbox"><input type="checkbox" name="remTray" ${r.tray ? "checked" : ""} /> Keep running in the tray when I close the window</label>`}
      <div><div class="faint" style="font-size:12px;margin-bottom:6px">How many reminders on each day (0 = none). They're sent at random times.</div>
        <div class="rem-days">${DAYS.map((d, i) => `<label><span>${d}</span><input class="input" type="number" min="0" max="20" name="remDay${i}" value="${esc(r.counts[i] ?? 0)}" /></label>`).join("")}</div></div>
      <div class="rem-window">Between <input class="input" type="time" name="remStart" value="${esc(r.start)}" /> and <input class="input" type="time" name="remEnd" value="${esc(r.end)}" /></div>
      <div class="rem-window"><label class="checkbox"><input type="checkbox" name="kitEnabled" ${r.kit_enabled ? "checked" : ""} /> Remind me what to pack the evening before, at</label> <input class="input" type="time" name="kitTime" value="${esc(r.kit_time)}" /></div>
      <div style="display:flex;align-items:center;gap:10px"><button type="button" class="btn" data-act="test-reminder">Send a test reminder</button>
        <span class="faint" style="font-size:12px">${WEB ? "Reminders only come while Edulink Desktop is open (a minimised window is fine)." : "Reminders wait while you're in a fullscreen app or Do Not Disturb is on."}</span></div>
    </div></div>`;
}

function afterRender() {
  if (S.view === "app") F.countUp();
  P.afterRender();
  L.afterRender();
  X.afterRender();
  const box = $("#hwdesc");
  if (box && S.overlay && S.overlay.details && S.overlay.details.html) box.replaceChildren(...M.sanitizeHtml(S.overlay.details.html).childNodes);
}
const _render = render;
// eslint-disable-next-line no-func-assign
render = function () {
  const panel = $(".detail-body");
  const panelScroll = panel ? panel.scrollTop : 0;
  const samePanel = render.lastOverlay === S.overlay;
  _render();
  afterRender();
  if (samePanel && S.overlay) {
    // Same panel redrawn: no slide-in animation, same scroll position.
    document.querySelectorAll(".drawer, .modal, .scrim").forEach((el) => (el.style.animation = "none"));
    if ($(".detail-body")) $(".detail-body").scrollTop = panelScroll;
  }
  render.lastOverlay = S.overlay;
};

// ---------------------------------------------------------------- events
const actions = {
  page: (el) => { S.page = el.dataset.page; render.resetScroll = true; render(); },
  learner: (el) => {
    if (S.learnerId === el.dataset.id) return;
    S.learnerId = el.dataset.id;
    render.resetScroll = true;
    if (S.data[S.learnerId] && S.data[S.learnerId].homework) render();
    else loadLearner(S.learnerId);
  },
  wallet: (el) => { S.learnerId = el.dataset.id; S.page = "catering"; if (!(S.data[S.learnerId] || {}).homework) loadLearner(S.learnerId); else render(); },
  refresh: () => { if (!S.loading) loadLearner(S.learnerId, { quiet: true }).then(() => toast("Up to date")); else render(); },
  theme: () => {
    S.settings.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    saveSettings(); applyTheme(); render();
  },
  settings: () => { S.overlay = { type: "settings" }; render(); },
  signout: () => { S.overlay = { type: "signout" }; render(); },
  "signout-keep": () => signOut(false),
  "signout-forget": () => signOut(true),
  close: () => { S.overlay = null; render(); },
  hw: (el) => openHomework(el.dataset.id),
  "toggle-hw": () => S.overlay && S.overlay.hw && toggleHomework(S.overlay.hw),
  progmode: (el) => {
    const hw = S.overlay && S.overlay.hw; if (!hw) return;
    const p = getProgress(hw), st = progressStats(p);
    p.mode = el.dataset.mode;
    // Carry the numbers across when switching from a list.
    if (p.mode === "count" && st.total && !p.t) { p.n = String(st.done); p.t = String(st.total); }
    setProgress(hw, p); render();
    const first = document.getElementById(p.mode === "count" ? "prog-n" : "prog-done");
    if (first) first.focus({ preventScroll: true });
  },
  progclear: () => { const hw = S.overlay && S.overlay.hw; if (!hw) return; setProgress(hw, { ...EMPTY_PROGRESS }); render(); },
  hwtab: (el) => { S.hwTab = el.dataset.tab; render(); },
  week: async (el) => {
    const dir = +el.dataset.dir;
    S.ttWeek = dir === 0 ? M.mondayOf(new Date()) : M.addDays(S.ttWeek, dir * 7);
    render();
    const tt = D().timetable;
    if (tt && !tt.error && !weekCovered(tt, S.ttWeek)) {
      const id = S.learnerId;
      try { S.data[id].timetable = await fetchTimetable(id, S.ttWeek); } catch (e) { toast(errText(e), true); tt.ranges.push([M.dayKey(S.ttWeek), M.dayKey(M.addDays(S.ttWeek, 6))]); }
      render();
    }
  },
  sso: (el) => signInSso(el.dataset.provider),
  "show-password": () => { S.showPassword = true; render(); },
  "change-school": () => { S.loginStep = "school"; S.loginError = ""; render(); },
  print: () => {
    // Print only the timetable: a header with the learner, school and week,
    // then the grid. Styles in @media print hide the rest of the app.
    const l = learner();
    document.body.dataset.printTitle = `${l.forename} ${l.surname} · ${S.schoolName || "Timetable"} · Week of ${fmt.date(S.ttWeek)}`;
    document.body.classList.add("printing");
    setTimeout(() => { window.print(); document.body.classList.remove("printing"); }, 50);
  },
  "test-reminder": async () => {
    pushReminders();
    try {
      const r = await Api.testReminder();
      if (r === "denied") toast("Notifications are blocked for this site. Allow them from the lock icon next to the address, then try again.", true);
      else toast(r === "busy" ? "Sent, but Windows says you're busy (fullscreen or Do Not Disturb), so it may be hidden" : "Test reminder sent. Check the corner of your screen.");
    } catch (e) { toast("Couldn't send a notification: " + errText(e), true); }
  },
  "open-edulink": () => Api.openUrl("https://www.edulinkone.com/"),
  "sso-cancel": () => Api.cancelSso(),
  "bm-click": () => toast("Drag this button onto your bookmarks bar. Clicking it only works on the Edulink page."),
  "bm-copy": async () => {
    try {
      await navigator.clipboard.writeText(Api.bookmarklet());
      toast("Copied. Press Ctrl+D, choose More/Edit, name it Back to Edulink Desktop and paste this as the URL.");
    } catch { toast("Couldn't copy. Drag the button to your bookmarks bar instead.", true); }
  },
  "bm-done": () => { S.settings.bookmarkReady = true; saveSettings(); render(); },
};

root.addEventListener("click", (ev) => {
  const ext = ev.target.closest("a.ext");
  if (ext) { ev.preventDefault(); Api.openUrl(ext.dataset.href); return; }
  const el = ev.target.closest("[data-act]");
  if (el && actions[el.dataset.act]) { ev.preventDefault(); actions[el.dataset.act](el); }
});
root.addEventListener("input", (ev) => {
  const key = ev.target.dataset && ev.target.dataset.prog;
  if (key && S.overlay && S.overlay.hw) {
    const hw = S.overlay.hw, p = getProgress(hw);
    p[key] = ev.target.value;
    setProgress(hw, p);
    const sum = document.getElementById("prog-summary");
    if (sum) sum.innerHTML = progressSummary(p);
    return;
  }
  if (ev.target.id === "hwq") { S.hwQuery = ev.target.value; render(); }
});
root.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  const f = new FormData(form);
  if (form.dataset.form === "school") {
    const code = String(f.get("code") || "").trim();
    S.busy = true; S.loginError = ""; render();
    try {
      const school = await Api.findSchool(code);
      if (school.idp_only && !school.google && !school.microsoft) throw new Error("This school only allows a sign-in method Edulink Desktop doesn't support yet.");
      S.school = { ...school, code };
      S.loginStep = "creds";
    } catch (e) {
      S.loginError = e.kind === "SchoolNotFound" ? `We couldn't find a school for "${code}". Check the code and try again.` : errText(e);
    } finally { S.busy = false; render(); }
  } else if (form.dataset.form === "login") {
    const username = String(f.get("username") || "").trim();
    const password = String(f.get("password") || "");
    if (!username || !password) { S.loginError = "Enter your username and password."; render(); return; }
    S.busy = true; S.loginError = ""; render();
    try {
      const r = await Api.login({
        schoolCode: S.school.code || "", schoolName: S.school.name || "", server: S.school.server,
        establishmentId: String(S.school.establishment_id), username, password, remember: f.get("remember") === "on",
      });
      S.saved = { school_code: S.school.code, school_name: S.school.name, server: S.school.server, establishment_id: S.school.establishment_id, username, has_password: f.get("remember") === "on", method: "password" };
      S.busy = false;
      onSignedIn(r, S.school.name);
    } catch (e) {
      S.busy = false;
      S.loginError = e.kind === "Auth" ? "That username or password isn't right." : errText(e);
      render();
    }
  } else if (form.dataset.form === "settings") {
    const kit = String(f.get("kitRules") || "");
    S.settings = {
      ...S.settings,
      theme: String(f.get("theme")),
      lowBalance: Math.max(0, parseFloat(f.get("lowBalance")) || 0),
      refreshMinutes: Math.min(240, Math.max(5, parseInt(f.get("refreshMinutes"), 10) || 15)),
      kitRules: kit,
      subjectColors: String(f.get("subjectColors") || ""),
      ...P.readSettings(f),
      reminders: {
        enabled: f.get("remEnabled") === "on",
        tray: f.get("remTray") === "on",
        counts: DAYS.map((_, i) => Math.min(20, Math.max(0, parseInt(f.get("remDay" + i), 10) || 0))),
        start: String(f.get("remStart") || "16:00"),
        end: String(f.get("remEnd") || "20:30"),
        kit_enabled: f.get("kitEnabled") === "on",
        kit_time: String(f.get("kitTime") || "19:00"),
      },
    };
    if (S.settings.reminders.end <= S.settings.reminders.start) { toast("The reminder end time must be after the start time", true); return; }
    pushReminders();
    saveSettings(); applyTheme(); scheduleRefresh();
    S.overlay = null; render(); toast("Settings saved");
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "F5" || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "r")) {
    ev.preventDefault();
    if (S.view === "app") actions.refresh();
  } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "p" && S.view === "app") {
    ev.preventDefault();
    if (S.page !== "timetable") { S.page = "timetable"; render(); }
    actions.print();
  } else if (ev.key === "Escape" && S.overlay) actions.close();
});
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (S.settings.theme === "system") { applyTheme(); render(); } });

// Re-render every minute so "now", countdowns and progress stay live, and
// refresh data on the configured interval.
setInterval(() => { if (S.view === "app" && !S.overlay) render(); }, 60000);
let refreshTimer;
function scheduleRefresh() {
  clearInterval(refreshTimer);
  refreshTimer = setInterval(() => { if (S.view === "app" && !S.loading) loadLearner(S.learnerId, { quiet: true }); }, S.settings.refreshMinutes * 60000);
}
scheduleRefresh();
// Start once every script (including features.js) has loaded.
window.addEventListener("DOMContentLoaded", boot);
