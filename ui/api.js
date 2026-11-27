// Bridge to the backend:
// - in the Windows app (Tauri): the Rust side;
// - on a website (ChromeOS or any browser): web-backend.js, straight to Edulink;
// - opened as a local file, or with ?demo in the address: the demo data in mock.js.
"use strict";

const Api = (() => {
  const tauri = window.__TAURI__ && window.__TAURI__.core;
  const q = new URLSearchParams(location.search);
  const web = !tauri && window.WebBackend && !q.has("demo") && (location.protocol !== "file:" || q.has("live"));
  const demo = !tauri && !web;
  const invoke = tauri ? tauri.invoke
    : web ? (cmd, args) => window.WebBackend.invoke(cmd, args)
      : (cmd, args) => window.MockBackend.invoke(cmd, args);

  const friendly = (e) => {
    if (e && typeof e === "object" && e.kind) {
      const err = new Error(e.message || e.kind);
      err.kind = e.kind;
      return err;
    }
    return e instanceof Error ? e : new Error(String(e));
  };
  const wrap = (cmd, args) => invoke(cmd, args).catch((e) => { throw friendly(e); });

  return {
    isDemo: demo,
    /** "desktop" (Windows app) or "web" (ChromeOS/browser; the demo counts as web). */
    platform: tauri ? "desktop" : "web",
    /** Google/Microsoft sign-in on the web needs the "Back to Edulink Desktop" bookmark. */
    bookmarklet: () => (web ? window.WebBackend.bookmarklet() : "javascript:void(0)"),
    cancelSso: () => { if (web) window.WebBackend.cancelSso(); },
    nowNext: () => (web ? window.WebBackend.nowNext() : ""),
    findSchool: (code) => wrap("find_school", { code }),
    login: (o) => wrap("login", o),
    loginSso: (o) => wrap("login_sso", o),
    savedAccount: () => wrap("saved_account"),
    resume: () => wrap("resume"),
    logout: (forget = false) => wrap("logout", { forget }),
    sessionInfo: () => wrap("session_info"),
    setReminders: (config, items, lessons = [], kit = []) => wrap("set_reminders", { config, items, lessons, kit }),
    focusNotify: (atMs, title, body) => wrap("focus_notify", { atMs, title, body }),
    testReminder: () => wrap("test_reminder"),
    call: (method, params = {}) => wrap("call", { method, params }),
    openUrl: (url) => {
      if (window.__TAURI__ && window.__TAURI__.opener) return window.__TAURI__.opener.openUrl(url);
      window.open(url, "_blank", "noopener,noreferrer");
    },

    // Typed helpers, mirroring EdulinkClient in carpet/edulink api.py.
    timetable: (learner_id, date) => Api.call("EduLink.Timetable", { date, learner_id }),
    homework: (learner_id) => Api.call("EduLink.Homework", { format: 2, learner_id }),
    homeworkDetails: (learner_id, homework_id, source) => Api.call("EduLink.HomeworkDetails", { homework_id, source, learner_id }),
    homeworkCompleted: (learner_id, homework_id, source, completed) =>
      Api.call("EduLink.HomeworkCompleted", { completed: completed ? "true" : "false", homework_id, learner_id, source }),
    catering: (learner_id) => Api.call("EduLink.Catering", { learner_id }),
    achievement: (learner_id) => Api.call("EduLink.Achievement", { learner_id }),
    behaviour: (learner_id) => Api.call("EduLink.Behaviour", { format: 2, learner_id }),
    lookups: () => Api.call("EduLink.AchievementBehaviourLookups", {}),
    attendance: (learner_id) => Api.call("EduLink.Attendance", { format: 3, learner_id }),
    clubs: (learner_id) => Api.call("EduLink.Clubs", { member: true, learner_id }),
    status: () => Api.call("EduLink.Status", { last_visible: 0 }),
  };
})();
