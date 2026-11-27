// Fun and productivity features layered on top of app.js:
// XP + levels, daily missions, badges, confetti, focus timer, "I'll do it on"
// planning, personal tasks, workload strip, school-day ribbon, Insights page,
// command palette and keyboard shortcuts. Everything here is stored on this PC
// only (localStorage) and never sent to Edulink.
"use strict";

const F = (() => {
  // ---------------------------------------------------------------- icons
  Object.assign(ICONS, {
    bolt: "M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z",
    flame: "M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z",
    trophy: "M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z",
    timer: "M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.962 8.962 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z",
    plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
    chart: "M5 9.2h3V19H5zM10.6 5h2.8v14h-2.8zm5.6 8H19v6h-2.8z",
    keyboard: "M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z",
    edit: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
    trash: "M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z",
    target: "M12 2C6.49 2 2 6.49 2 12s4.49 10 10 10 10-4.49 10-10S17.51 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3-8c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z",
    play: "M8 5v14l11-7z",
    stop: "M6 6h12v12H6z",
    lock: "M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z",
  });

  // -------------------------------------------------------------- storage
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const fun = load("edl.fun", {});
  fun.xp = fun.xp || 0; fun.awarded = fun.awarded || {}; fun.days = fun.days || {}; fun.badges = fun.badges || {}; fun.focusLog = fun.focusLog || []; fun.stats = fun.stats || {};
  const plans = load("edl.plan", {});
  const tasks = load("edl.tasks", {});
  let focus = load("edl.focus", null);
  const saveFun = () => save("edl.fun", fun);

  const today = () => M.dayKey(new Date());
  const hwKey = (hw, lid = S.learnerId) => `${lid}:${hw.id}`;
  const dayRec = (k = today()) => (fun.days[k] = fun.days[k] || { xp: 0, done: 0, focus: 0, progress: 0, plan: 0 });
  const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ------------------------------------------------------------- XP/levels
  // Level n needs 50·n·(n−1) XP in total: 0, 100, 300, 600, 1000 …
  const levelFor = (xp) => Math.floor((1 + Math.sqrt(1 + (8 * xp) / 100)) / 2);
  const xpForLevel = (n) => 50 * n * (n - 1);
  const LEVEL_NAMES = ["Starter", "Getting going", "On it", "Focused", "Sharp", "Steady", "Driven", "Ace", "Expert", "Legend"];
  const levelName = (n) => LEVEL_NAMES[Math.min(n - 1, LEVEL_NAMES.length - 1)];

  /** Award XP once per key. Returns the XP actually given. */
  function award(key, xp, kind) {
    if (fun.awarded[key]) return 0;
    const before = levelFor(fun.xp);
    fun.awarded[key] = Date.now();
    fun.xp += xp;
    const d = dayRec();
    d.xp += xp;
    if (kind) d[kind] = (d[kind] || 0) + 1;
    saveFun();
    floatXp(xp);
    document.dispatchEvent(new CustomEvent("edl:xp", { detail: { xp, total: fun.xp } }));
    const after = levelFor(fun.xp);
    if (after > before) setTimeout(() => {
      confetti();
      const ev = new CustomEvent("edl:levelup", { cancelable: true, detail: { level: after, from: before, name: levelName(after) } });
      if (document.dispatchEvent(ev)) toast(`Level up! You're now level ${after}: ${levelName(after)}`);
    }, 450);
    checkMission();
    checkBadges();
    refreshXpCard();
    return xp;
  }

  /** "+10 XP" that floats up from the XP card. */
  function floatXp(xp) {
    const card = document.querySelector(".xp-card");
    if (!card || reducedMotion()) return;
    const el = document.createElement("div");
    el.className = "xp-float";
    el.textContent = `+${xp} XP`;
    card.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  function xpCard() {
    const lvl = levelFor(fun.xp);
    const from = xpForLevel(lvl), to = xpForLevel(lvl + 1);
    const pct = Math.min(100, ((fun.xp - from) / (to - from)) * 100);
    const streak = streakDays();
    return `<button class="xp-card" data-act="page" data-page="insights" title="Your level, XP and streak">
      <div class="xp-top"><span class="xp-lvl">${lvl}</span><div><b>${esc(levelName(lvl))}</b><span>${fun.xp - from} / ${to - from} XP</span></div>
        ${streak ? `<span class="xp-streak" title="${streak}-day streak">${icon("flame", "sm")}${streak}</span>` : ""}</div>
      <div class="xp-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
    </button>`;
  }
  function refreshXpCard() {
    const old = document.querySelector(".xp-card");
    if (!old) return;
    const floats = [...old.querySelectorAll(".xp-float")];
    const tmp = document.createElement("div");
    tmp.innerHTML = xpCard();
    const fresh = tmp.firstElementChild;
    floats.forEach((f) => fresh.appendChild(f));
    old.replaceWith(fresh);
  }

  // ------------------------------------------------------------- streaks
  function activeDay(k) { const d = fun.days[k]; return !!(d && (d.done || d.focus || d.progress || d.plan || d.learn)); }
  function streakDays() {
    let n = 0;
    let d = new Date();
    if (!activeDay(M.dayKey(d))) d = M.addDays(d, -1); // today not done yet doesn't break the streak
    while (activeDay(M.dayKey(d))) { n++; d = M.addDays(d, -1); }
    return n;
  }

  // --------------------------------------------------------- daily mission
  const MISSIONS = [
    ["progress", "Make progress on a homework", "Log a step in My progress, or finish one", (d) => d.progress > 0 || d.done > 0],
    ["focus", "Focus for 15 minutes", "Start a focus session from any homework", (d) => (d.focus || 0) >= 15],
    ["plan", "Plan something", 'Pick "I\'ll do it on…" for a homework', (d) => d.plan > 0],
  ];
  function missionState() {
    const d = dayRec();
    return MISSIONS.map(([id, title, hint, test]) => ({ id, title, hint, done: test(d) }));
  }
  function checkMission() {
    const st = missionState();
    if (st.every((m) => m.done) && !fun.awarded["mission:" + today()]) {
      fun.awarded["mission:" + today()] = Date.now();
      fun.xp += 25; dayRec().xp += 25; saveFun();
      document.dispatchEvent(new CustomEvent("edl:mission"));
      setTimeout(() => { confetti(); toast("Daily mission complete! +25 XP"); }, 300);
    }
  }
  function missionCard() {
    const st = missionState();
    const n = st.filter((m) => m.done).length;
    const C = 2 * Math.PI * 22;
    return `<div class="section-title">Today's mission<span class="end chip ${n === 3 ? "good" : ""}">${n}/3</span></div>
      <div class="card mission">
        <svg class="ring" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22" class="ring-bg"/>
          <circle cx="27" cy="27" r="22" class="ring-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - n / 3)).toFixed(1)}"/></svg>
        <div class="mission-list">${st.map((m) => `<div class="m ${m.done ? "done" : ""}" title="${esc(m.hint)}"><span class="tick">${m.done ? icon("check", "sm") : ""}</span>${esc(m.title)}</div>`).join("")}</div>
      </div>`;
  }

  // --------------------------------------------------------------- badges
  // 100 badges: tiered families (bronze → silver → gold → platinum) plus specials.
  const TIERS = ["bronze", "silver", "gold", "plat"];
  const BADGE_CATS = [];
  const BADGES = [];
  const catOf = (id, name, ic) => {
    let c = BADGE_CATS.find((x) => x.id === id);
    if (!c) { c = { id, name, ic, badges: [] }; BADGE_CATS.push(c); }
    return c;
  };
  /** A tiered family: one stat, rising targets. rows = [[target, name], …]. */
  function family(cat, catName, ic, stat, unit, descFn, rows) {
    const c = catOf(cat, catName, ic);
    rows.forEach(([n, name], i) => {
      const b = { id: `${stat}-${n}`, name, desc: descFn(n), cat, tier: TIERS[Math.min(3, Math.floor((i * 4) / rows.length))],
        test: (s) => s[stat] >= n, prog: (s) => [s[stat], n, unit] };
      c.badges.push(b); BADGES.push(b);
    });
  }
  function special(cat, catName, ic, id, name, desc, tier, test) {
    const c = catOf(cat, catName, ic);
    const b = { id, name, desc, cat, tier, test, prog: null };
    c.badges.push(b); BADGES.push(b);
  }
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const mins = (n) => (n >= 60 ? `${n / 60} hour${n === 60 ? "" : "s"}` : `${n} minutes`);

  family("homework", "Homework", "book", "done", "", (n) => `Finish ${plural(n, "homework").replace("homeworks", "homework")}`, [
    [1, "Off the list"], [5, "High five"], [10, "Perfect ten"], [20, "Machine"], [30, "Thirty club"], [50, "Homework hero"],
    [75, "Unstoppable force"], [100, "Centurion"], [150, "Workhorse"], [200, "Double century"], [300, "Legend of the list"]]);
  family("early", "Ahead of time", "clock", "early", "", (n) => `Finish ${plural(n, "homework").replace("homeworks", "homework")} 2+ days before it's due`, [
    [1, "Early bird"], [5, "Ahead of the game"], [10, "Time lord"], [25, "Future you says thanks"], [50, "Never late"]]);
  family("subjects", "All-rounder", "school", "subjects", "subjects", (n) => `Finish homework in ${n} different subjects`, [
    [3, "All-rounder"], [5, "Polymath"], [8, "Renaissance kid"], [10, "Master of all"]]);
  family("focus", "Focus time", "timer", "focus", "min", (n) => `Focus for ${mins(n)} in total`, [
    [15, "First focus"], [60, "Deep diver"], [120, "In the zone"], [300, "Zen master"], [600, "Ten-hour titan"],
    [1000, "Focus machine"], [1500, "Monk mode"], [3000, "Grandmaster"]]);
  family("sessions", "Focus sessions", "play", "sessions", "", (n) => `Finish ${plural(n, "focus session")}`, [
    [1, "Timer starter"], [5, "Getting the habit"], [10, "Session ten"], [25, "Regular"], [50, "Dedicated"], [100, "Hundred sessions"]]);
  family("long", "Long sessions", "bolt", "longs", "", (n) => `Do ${plural(n, "full 45-minute focus session")}`, [
    [1, "Long haul"], [5, "Stamina"], [10, "Iron mind"]]);
  family("streak", "Streaks", "flame", "best", "days", (n) => `Reach a ${n}-day streak`, [
    [2, "Two in a row"], [3, "On a roll"], [5, "High streak"], [7, "Unstoppable"], [14, "Fortnight fire"], [21, "Three weeks strong"],
    [30, "Month of momentum"], [50, "Fifty days"], [100, "Hundred-day hero"]]);
  family("plans", "Planning", "target", "planned", "", (n) => `Plan ${plural(n, "homework").replace("homeworks", "homework")}`, [
    [1, "First plan"], [5, "Planner"], [10, "Strategist"], [25, "Mastermind"], [50, "Architect"], [100, "Grand planner"]]);
  family("tasks", "Your own tasks", "plus", "tasks", "", (n) => `Add ${plural(n, "task")} of your own`, [
    [1, "Self-starter"], [5, "List maker"], [10, "Organised"], [25, "Task master"], [50, "Productivity pro"]]);
  family("missions", "Daily missions", "check_circle", "missions", "", (n) => `Finish ${plural(n, "daily mission")}`, [
    [1, "Mission complete"], [3, "Agent"], [7, "Special agent"], [14, "Mission veteran"], [30, "Elite"], [50, "Commander"], [100, "Mission legend"]]);
  family("levels", "Levels", "trophy", "level", "", (n) => `Reach level ${n}`,
    [2, 3, 4, 5, 6, 7, 8, 10].map((n) => [n, `Level ${n}: ${LEVEL_NAMES[Math.min(n - 1, LEVEL_NAMES.length - 1)]}`]));
  family("xp", "XP", "bolt", "xp", "XP", (n) => `Earn ${n.toLocaleString("en-GB")} XP`, [
    [250, "Quarter K"], [500, "Half K"], [1000, "One thousand"], [2500, "XP collector"], [5000, "XP hoarder"]]);
  family("progress", "Progress", "chart", "progress", "", (n) => `Log progress on homework ${plural(n, "time")}`, [
    [1, "First step"], [10, "Step by step"], [25, "Steady climber"], [50, "Progress pro"], [100, "Relentless"]]);
  family("record", "School record", "star", "achievement", "pts", (n) => `Earn ${n} achievement points this year`, [
    [10, "Noticed"], [20, "Star pupil"], [50, "Shining"], [100, "Superstar"], [150, "Role model"], [200, "School legend"]]);
  family("record", "School record", "star", "clean", "days", (n) => `Go ${n} days without a behaviour point`, [
    [30, "Clean sheet"], [60, "Model student"], [90, "Spotless"]]);
  special("record", "School record", "star", "attend-95", "Always there", "Have 95% attendance or better", "gold", (s) => s.attendance >= 95);
  special("record", "School record", "star", "attend-100", "Perfect attendance", "Have 100% attendance", "plat", (s) => s.attendance >= 100);
  special("special", "Specials", "bolt", "night-owl", "Night owl", "Start a focus session after 9pm", "silver", (s) => s.nightOwl);
  special("special", "Specials", "bolt", "early-riser", "Early riser", "Start a focus session before 8am", "silver", (s) => s.earlyRiser);
  special("special", "Specials", "bolt", "weekend", "Weekend warrior", "Finish a homework at the weekend", "silver", (s) => s.weekend >= 1);
  special("special", "Specials", "bolt", "marathon", "Marathon", "Focus for 2 hours in one day", "gold", (s) => s.maxDayFocus >= 120);
  special("special", "Specials", "bolt", "triple", "Triple focus", "Do 3 focus sessions in one day", "silver", (s) => s.maxDaySessions >= 3);
  special("special", "Specials", "bolt", "clean-slate", "Clean slate", "Have nothing left to do", "gold", (s) => s.cleanSlate);
  special("special", "Specials", "bolt", "explorer", "Explorer", "Visit every page in the app", "bronze", (s) => s.explorer);

  // Badges unlocked under the first set of names keep their unlock dates.
  const OLD_IDS = { "first-done": "done-1", "five-done": "done-5", "twenty-done": "done-20", "fifty-done": "done-50", "streak-3": "best-3",
    "streak-7": "best-7", planner: "planned-5", early: "early-1", tasker: "tasks-1", mission: "missions-1", star: "achievement-20", clean: "clean-30" };
  for (const [o, n] of Object.entries(OLD_IDS)) if (fun.badges[o]) { fun.badges[n] = fun.badges[n] || fun.badges[o]; delete fun.badges[o]; }
  delete fun.badges.joiner;
  fun.stats.pages = fun.stats.pages || [];

  /** Longest run of active days ever (kept, so it never goes down). */
  function bestStreak() {
    const keys = Object.keys(fun.days).filter(activeDay).sort();
    let best = 0, run = 0, prev = null;
    for (const k of keys) {
      const d = M.parseDate(k);
      run = prev && M.diffDays(d, prev) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    fun.stats.best = Math.max(fun.stats.best || 0, best);
    return fun.stats.best;
  }
  function badgeStats() {
    const keys = Object.keys(fun.awarded);
    const d = S.data[S.learnerId] || {};
    const ys = M.academicYearStart(new Date());
    // Finished homework = anything Edulink shows as completed/submitted, plus
    // anything ticked off in this app (counted once each).
    const finished = new Set(keys.filter((k) => k.startsWith("done:")).map((k) => k.slice(5)));
    const subjects = new Set();
    for (const l of S.learners) {
      const h = S.data[l.id] && S.data[l.id].homework;
      if (h && !h.error) for (const x of [...h.current, ...h.past]) {
        const k = `${l.id}:${x.id}`;
        if (x.completed) finished.add(k);
        if (finished.has(k)) subjects.add(x.subject);
      }
    }
    const byDay = {};
    for (const f of fun.focusLog) { const r = (byDay[f.day] = byDay[f.day] || { min: 0, n: 0 }); r.min += f.min; r.n++; }
    const days = Object.values(byDay);
    const h = d.homework && !d.homework.error ? d.homework : null;
    let cleanDays = 0;
    if (d.behaviour && !d.behaviour.error) {
      const last = d.behaviour.events[0] ? d.behaviour.events[0].date : ys;
      cleanDays = Math.max(0, M.diffDays(new Date(), last));
    }
    const att = d.attendance && !d.attendance.error && d.attendance.length ? attendanceTotals(d.attendance).pct : null;
    const pages = PAGES.filter((p) => !p[3] || has(p[3])).map((p) => p[0]);
    return {
      done: finished.size,
      subjects: subjects.size,
      early: keys.filter((k) => k.startsWith("early:")).length,
      planned: keys.filter((k) => k.startsWith("plan:")).length,
      tasks: keys.filter((k) => k.startsWith("task:")).length,
      missions: keys.filter((k) => k.startsWith("mission:")).length,
      progress: keys.filter((k) => k.startsWith("progress:")).length,
      weekend: keys.filter((k) => k.startsWith("weekend:")).length,
      focus: fun.focusLog.reduce((a, f) => a + f.min, 0),
      sessions: fun.focusLog.length,
      longs: fun.focusLog.filter((f) => f.min >= 45).length,
      nightOwl: fun.focusLog.some((f) => f.hour >= 21),
      earlyRiser: fun.focusLog.some((f) => typeof f.hour === "number" && f.hour < 8),
      maxDayFocus: Math.max(0, ...days.map((x) => x.min)),
      maxDaySessions: Math.max(0, ...days.map((x) => x.n)),
      best: bestStreak(),
      level: levelFor(fun.xp),
      xp: fun.xp,
      achievement: Array.isArray(d.achievement) ? d.achievement.filter((e) => e.date >= ys).reduce((a, e) => a + e.points, 0) : 0,
      clean: cleanDays,
      attendance: att === null ? 0 : Math.round(att * 10) / 10,
      cleanSlate: !!(h && h.current.length && h.current.every((x) => x.completed)),
      explorer: pages.every((p) => fun.stats.pages.includes(p)),
    };
  }
  function checkBadges(quiet = false) {
    if (S.view !== "app") return;
    const st = badgeStats();
    const fresh = BADGES.filter((b) => !fun.badges[b.id] && b.test(st));
    if (!fresh.length) return;
    for (const b of fresh) fun.badges[b.id] = Date.now();
    saveFun();
    const names = fresh.slice(0, 3).map((b) => b.name).join(", ") + (fresh.length > 3 ? ` and ${fresh.length - 3} more` : "");
    if (!quiet) setTimeout(() => { confetti(); toast(`${fresh.length === 1 ? "Badge" : fresh.length + " badges"} unlocked: ${names}`); }, 700);
  }
  function badgeTile(b, st) {
    const got = fun.badges[b.id];
    const p = !got && b.prog ? b.prog(st) : null;
    const bar = p ? `<div class="badge-prog"><i style="width:${Math.min(100, (p[0] / p[1]) * 100).toFixed(0)}%"></i></div><span class="badge-num">${Math.min(p[0], p[1]).toLocaleString("en-GB")} / ${p[1].toLocaleString("en-GB")}${p[2] ? " " + p[2] : ""}</span>` : "";
    return `<div class="badge tier-${b.tier} ${got ? "got" : ""}" title="${esc(b.desc)}">
      <span class="bi">${icon(got ? "trophy" : "lock")}</span><b>${esc(b.name)}</b><span>${esc(got ? "Unlocked " + fmt.short(new Date(got)) : b.desc)}</span>${bar}</div>`;
  }
  /** The Badges page: all 100, grouped, with filters and "nearly there". */
  function pageBadges() {
    checkBadges(true);
    const st = badgeStats();
    const got = BADGES.filter((b) => fun.badges[b.id]).length;
    const f = S.badgeFilter || "all";
    const near = BADGES.filter((b) => !fun.badges[b.id] && b.prog).map((b) => ({ b, r: Math.min(1, b.prog(st)[0] / b.prog(st)[1]) }))
      .filter((x) => x.r > 0).sort((a, b) => b.r - a.r).slice(0, 4);
    const recent = BADGES.filter((b) => fun.badges[b.id]).sort((a, b) => fun.badges[b.id] - fun.badges[a.id]).slice(0, 4);
    const show = (b) => (f === "all" ? true : f === "got" ? !!fun.badges[b.id] : !fun.badges[b.id]);
    return `<div class="card pad badges-head">
        <div><div class="label muted">Badges unlocked</div><div class="bh-num"><span data-count="${got}">${got}</span><small> / ${BADGES.length}</small></div></div>
        <div class="bh-bar"><div class="xp-bar"><i style="width:${((got / BADGES.length) * 100).toFixed(1)}%"></i></div>
          <div class="tier-key"><span class="t-bronze">Bronze</span><span class="t-silver">Silver</span><span class="t-gold">Gold</span><span class="t-plat">Platinum</span></div></div>
        <div class="seg"><button class="${f === "all" ? "on" : ""}" data-act="badge-filter" data-f="all">All</button><button class="${f === "got" ? "on" : ""}" data-act="badge-filter" data-f="got">Unlocked</button><button class="${f === "locked" ? "on" : ""}" data-act="badge-filter" data-f="locked">Locked</button></div>
      </div>
      ${near.length ? `<div class="section-title">Nearly there</div><div class="badges">${near.map((x) => badgeTile(x.b, st)).join("")}</div>` : ""}
      ${recent.length && f !== "locked" ? `<div class="section-title">Latest unlocks</div><div class="badges">${recent.map((b) => badgeTile(b, st)).join("")}</div>` : ""}
      ${BADGE_CATS.map((c) => {
        const list = c.badges.filter(show);
        if (!list.length) return "";
        const n = c.badges.filter((b) => fun.badges[b.id]).length;
        return `<div class="section-title">${icon(c.ic, "sm")} ${esc(c.name)}<span class="end faint" style="text-transform:none;letter-spacing:0">${n} / ${c.badges.length}</span></div>
          <div class="badges">${list.map((b) => badgeTile(b, st)).join("")}</div>`;
      }).join("")}`;
  }
  /** Small badge summary for the Insights page. */
  function badgeSummary() {
    const st = badgeStats();
    const got = BADGES.filter((b) => fun.badges[b.id]).length;
    const recent = BADGES.filter((b) => fun.badges[b.id]).sort((a, b) => fun.badges[b.id] - fun.badges[a.id]).slice(0, 6);
    return `<div class="section-title">Badges<span class="end"><button class="btn ghost" data-act="page" data-page="badges" style="padding:2px 8px;font-size:12px;text-transform:none;letter-spacing:0">${got} of ${BADGES.length} · See all</button></span></div>
      <div class="badges">${(recent.length ? recent : BADGES.slice(0, 6)).map((b) => badgeTile(b, st)).join("")}</div>`;
  }

  // ------------------------------------------------------------- confetti
  function confetti() {
    if (reducedMotion()) return;
    const colours = Object.values(COLOUR_NAMES).filter((c) => c !== NEUTRAL);
    const cv = document.createElement("canvas");
    cv.className = "confetti";
    cv.width = innerWidth; cv.height = innerHeight;
    document.body.appendChild(cv);
    const ctx = cv.getContext("2d");
    const bits = Array.from({ length: 140 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 240, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 13, vy: -Math.random() * 12 - 4, r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, c: colours[(Math.random() * colours.length) | 0],
    }));
    const t0 = performance.now();
    const tick = (t) => {
      const age = t - t0;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (const b of bits) {
        b.vy += 0.32; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - age / 1800); ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
      }
      if (age < 1800) requestAnimationFrame(tick); else cv.remove();
    };
    requestAnimationFrame(tick);
  }

  // ------------------------------------------------------- personal tasks
  const myTasks = (lid = S.learnerId) => (tasks[lid] = tasks[lid] || []);
  const saveTasks = () => save("edl.tasks", tasks);
  function taskToHw(t) {
    const due = M.parseDate(t.due) || M.startOfDay(new Date());
    const notes = String(t.notes || "");
    return {
      id: "p:" + t.id, personal: true, subject: t.subject || "Personal", activity: t.title, due,
      setOn: t.created ? new Date(t.created) : null, setBy: "You", status: t.completed ? "Done" : "To do",
      completed: !!t.completed, source: "Personal", dueText: "", attachments: [],
      description: notes ? esc(notes).replace(/\n/g, "<br>") : "",
    };
  }
  /** Edulink homework plus your own tasks, in the same shape. */
  function withPersonal(lid, h) {
    if (!h || h.error) return h;
    setTimeout(() => checkBadges(), 0);
    const base = h.base || { current: h.current, past: h.past };
    const mine = myTasks(lid).map(taskToHw);
    const todayStart = M.startOfDay(new Date());
    const cur = [...base.current, ...mine.filter((x) => !x.completed || x.due >= todayStart)].sort((a, b) => a.due - b.due);
    const past = [...base.past, ...mine.filter((x) => x.completed && x.due < todayStart)].sort((a, b) => b.due - a.due);
    return { current: cur, past, base };
  }
  function remerge(lid = S.learnerId) {
    const d = S.data[lid];
    if (d && d.homework && !d.homework.error) d.homework = withPersonal(lid, d.homework);
  }
  function knownSubjects() {
    const set = new Set();
    const d = D();
    if (d.timetable && !d.timetable.error) for (const day of d.timetable.days.values()) for (const l of day.teaching) set.add(l.subject);
    if (d.homework && !d.homework.error) for (const h of [...d.homework.current, ...d.homework.past]) set.add(h.subject);
    return [...set].filter(Boolean).sort();
  }
  function taskModal(o) {
    const t = o.task || {};
    const due = t.due || M.dayKey(M.addDays(new Date(), 1));
    return `<div class="scrim" data-act="close"></div>
      <form class="modal" data-form="task">
        <header>${t.id ? "Edit task" : "Add your own task"}</header>
        <div class="body">
          <div class="field"><label for="t-title">What do you need to do?</label><input class="input" id="t-title" name="title" required maxlength="140" value="${esc(t.title || "")}" placeholder="e.g. Revise French vocab for the test" /></div>
          <div class="two-col">
            <div class="field"><label for="t-subj">Subject</label><input class="input" id="t-subj" name="subject" list="t-subjects" value="${esc(t.subject || "")}" placeholder="Any subject" />
              <datalist id="t-subjects">${knownSubjects().map((s) => `<option value="${esc(s)}">`).join("")}</datalist></div>
            <div class="field"><label for="t-due">Due</label><input class="input" id="t-due" name="due" type="date" value="${esc(due)}" required /></div>
          </div>
          <div class="field"><label for="t-notes">Notes</label><textarea class="input prog-ta" id="t-notes" name="notes" placeholder="Anything to remember">${esc(t.notes || "")}</textarea></div>
          <div class="faint" style="font-size:12px">Only saved on this PC. It works with My progress, planning, focus and reminders like any homework.</div>
        </div>
        <footer>${t.id ? `<button type="button" class="btn ghost danger" data-act="task-delete" data-id="${esc(t.id)}" style="margin-right:auto">${icon("trash", "sm")} Delete</button>` : ""}
          <button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary">${t.id ? "Save" : "Add task"}</button></footer>
      </form>`;
  }
  function saveTaskFromForm(form) {
    const f = new FormData(form);
    const o = S.overlay || {};
    const list = myTasks();
    const title = String(f.get("title") || "").trim();
    if (!title) return;
    const data = { title, subject: String(f.get("subject") || "").trim(), due: String(f.get("due") || today()), notes: String(f.get("notes") || "") };
    if (o.task && o.task.id) {
      const t = list.find((x) => x.id === o.task.id);
      if (t) Object.assign(t, data);
      toast("Task saved");
    } else {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      list.push({ id, created: Date.now(), completed: false, ...data });
      award("task:" + id, 5);
      toast("Task added");
    }
    saveTasks(); remerge(); S.overlay = null; render(); pushReminders();
  }
  /** Mark a personal task done/not done. Returns true if handled. */
  function togglePersonal(hw) {
    if (!hw.personal) return false;
    const t = myTasks().find((x) => "p:" + x.id === hw.id);
    if (!t) return true;
    t.completed = !t.completed;
    saveTasks();
    hw.completed = t.completed; hw.status = t.completed ? "Done" : "To do";
    if (t.completed) celebrateDone(hw); else toast("Marked as not done");
    remerge();
    render();
    return true;
  }
  /** XP + confetti when any homework is marked done. */
  function celebrateDone(hw) {
    const k = hwKey(hw);
    if (M.diffDays(hw.due, new Date()) >= 2) award("early:" + k, 20);
    const dow = new Date().getDay();
    if (dow === 0 || dow === 6) award("weekend:" + k, 10);
    const got = award("done:" + k, 50, "done");
    document.dispatchEvent(new CustomEvent("edl:done", { detail: { hw, xp: got } }));
    confetti();
    toast(got ? `Done! +${got} XP` : "Done!");
  }

  // -------------------------------------------------------------- planning
  const planFor = (hw) => plans[hwKey(hw)] || null;
  function setPlan(hw, day) {
    if (day) plans[hwKey(hw)] = day; else delete plans[hwKey(hw)];
    save("edl.plan", plans);
    if (day) award("plan:" + hwKey(hw), 10, "plan");
  }
  function planChip(hw) {
    const p = planFor(hw);
    if (!p || hw.completed) return "";
    const d = M.parseDate(p);
    const n = M.diffDays(d, new Date());
    return `<span class="chip plan ${n < 0 ? "warn" : ""}" title="You planned to do this ${esc(fmt.short(d))}">${icon("target", "sm")} ${n === 0 ? "Tonight" : n === 1 ? "Tomorrow" : n < 0 ? "Missed plan" : fmt.dow(d)}</span>`;
  }
  /** Overview: things you planned for today (or planned and missed). */
  function tonightCard() {
    const h = D().homework;
    if (!h || h.error) return "";
    const t = today();
    const items = h.current.filter((x) => !x.completed && planFor(x) && planFor(x) <= t).sort((a, b) => planFor(a).localeCompare(planFor(b)) || a.due - b.due);
    if (!items.length) return "";
    return `<div class="section-title">Tonight's plan<span class="end chip primary">${items.length}</span></div>
      <div class="card">${items.map((x) => {
        const st = progressStats(getProgress(x));
        return `<div class="card-row click plan-row" data-act="hw" data-id="${esc(x.id)}" style="--c:${subjectColor(x.subject)}">
          <span class="dot"></span>
          <div style="min-width:0;flex:1"><b>${esc(x.subject)}: <span style="font-weight:500">${esc(x.activity)}</span></b>
            <div class="sub">${planFor(x) < t ? "Planned for " + esc(fmt.short(M.parseDate(planFor(x)))) + " · " : ""}${st.total ? `${st.done}/${st.total} done · ` : ""}Due ${esc(relDay(x.due).toLowerCase())}</div></div>
          <button class="icon-btn go" data-act="focus-start" data-id="${esc(x.id)}" data-min="25" title="Start a 25 minute focus session">${icon("play", "sm")}</button>
        </div>`;
      }).join("")}</div>`;
  }

  // ---------------------------------------------------------- focus timer
  function startFocus(hw, minutes) {
    focus = { key: hwKey(hw), id: hw.id, lid: S.learnerId, label: `${hw.subject}: ${hw.activity}`, color: subjectColor(hw.subject), start: Date.now(), minutes };
    save("edl.focus", focus);
    Api.focusNotify(focus.start + minutes * 60000, "Focus session done", `${minutes} minutes on ${focus.label}. Nice work!`).catch(() => {});
    S.overlay = null;
    render();
    toast(`Focus started: ${minutes} minutes. You've got this.`);
  }
  function stopFocus(finished) {
    if (!focus) return;
    const f = focus;
    const mins = Math.min(f.minutes, Math.floor((Date.now() - f.start) / 60000));
    focus = null;
    save("edl.focus", null);
    Api.focusNotify(0, "", "").catch(() => {});
    if (mins >= 1) {
      fun.focusLog.push({ key: f.key, day: today(), min: mins, hour: new Date(f.start).getHours() });
      if (fun.focusLog.length > 2000) fun.focusLog.splice(0, fun.focusLog.length - 2000);
      dayRec().focus = (dayRec().focus || 0) + mins;
      saveFun();
      award(`focus:${f.start}`, Math.max(5, mins), null);
    }
    render();
    if (finished) {
      confetti();
      const hw = f.lid === S.learnerId ? findHomework(f.id) : null;
      if (hw) S.overlay = { type: "focus-done", hw, mins };
      render();
    } else if (mins >= 1) toast(`Stopped after ${mins} min. That still counts!`);
  }
  function focusPill() {
    if (!focus) return `<button class="btn ghost search-btn" data-act="palette" title="Search and commands (Ctrl+K)">${icon("search", "sm")} Search <kbd>Ctrl K</kbd></button>`;
    return `<button class="btn ghost search-btn" data-act="palette" title="Search and commands (Ctrl+K)">${icon("search", "sm")} <kbd>Ctrl K</kbd></button>
      <div class="focus-pill" style="--c:${focus.color}" title="${esc(focus.label)}">
        <svg viewBox="0 0 20 20" class="fp-ring" aria-hidden="true"><circle cx="10" cy="10" r="8" class="ring-bg"/><circle cx="10" cy="10" r="8" class="ring-fg" id="fp-arc" stroke-dasharray="50.27" stroke-dashoffset="0"/></svg>
        <span id="fp-time">--:--</span><span class="fp-label">${esc(focus.label)}</span>
        ${typeof X !== "undefined" ? X.soundBtn() : ""}<button class="icon-btn" data-act="focus-stop" title="Stop">${icon("stop", "sm")}</button></div>`;
  }
  function tickFocus() {
    // Wait until signed in and homework has loaded, so the "well done"
    // screen can show the homework it was for.
    if (!focus || S.view !== "app" || !S.learnerId || !(S.data[S.learnerId] && S.data[S.learnerId].homework)) return;
    const left = focus.start + focus.minutes * 60000 - Date.now();
    if (left <= 0) { stopFocus(true); return; }
    const el = document.getElementById("fp-time");
    if (el) {
      const s = Math.ceil(left / 1000);
      el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      const arc = document.getElementById("fp-arc");
      if (arc) arc.setAttribute("stroke-dashoffset", (50.27 * (1 - left / (focus.minutes * 60000))).toFixed(2));
    }
  }
  setInterval(tickFocus, 1000);
  function focusDoneModal(o) {
    const h = o.hw;
    const p = getProgress(h), st = progressStats(p);
    const next = p.mode === "count" ? (st.left ? `step ${st.done + 1} of ${st.total}` : "") : st.leftList[0] || "";
    return `<div class="scrim" data-act="close"></div>
      <div class="modal celebrate"><header>${icon("trophy")} ${o.mins} minutes of focus!</header>
        <div class="body"><p style="margin-top:0">${esc(h.subject)}: ${esc(h.activity)}</p>
          ${next ? `<p class="muted">Did you finish <b>${esc(next)}</b>? Tick it off to move your progress on.</p>` : `<p class="muted">Want to log what you got done? Open the homework and update My progress.</p>`}</div>
        <footer><button class="btn" data-act="close">Not yet</button>
          ${next ? `<button class="btn primary" data-act="tick-one" data-id="${esc(h.id)}">${icon("check", "sm")} Tick it off</button>` : `<button class="btn primary" data-act="hw" data-id="${esc(h.id)}">Open homework</button>`}</footer></div>`;
  }
  function tickOne(hw) {
    const p = getProgress(hw);
    if (p.mode === "count") { const st = progressStats(p); p.n = String(Math.min(st.total, st.done + 1)); }
    else {
      const left = String(p.left || "").split(/\r?\n/);
      const i = left.findIndex((x) => x.trim());
      if (i >= 0) { const [item] = left.splice(i, 1); p.left = left.join("\n"); p.done = (p.done ? p.done.replace(/\s+$/, "") + "\n" : "") + item.trim(); }
    }
    setProgress(hw, p);
    S.overlay = null;
    render();
    toast("Ticked off. Keep going!");
  }

  // ------------------------------------------------- drawer extras (homework)
  function drawerExtras(h) {
    const p = planFor(h);
    const t = today(), tm = M.dayKey(M.addDays(new Date(), 1));
    const focused = fun.focusLog.filter((f) => f.key === hwKey(h)).reduce((a, f) => a + f.min, 0);
    return `<div class="section-title" style="margin-top:20px">I'll do it on…</div>
      <div class="plan-pick">
        <button class="btn ${p === t ? "on" : ""}" data-act="plan" data-day="${t}">Tonight</button>
        <button class="btn ${p === tm ? "on" : ""}" data-act="plan" data-day="${tm}">Tomorrow</button>
        <input class="input" type="date" id="plan-date" value="${esc(p && p !== t && p !== tm ? p : "")}" max="${esc(M.dayKey(h.due))}" title="Pick another day" />
        ${p ? `<button class="btn ghost" data-act="plan" data-day="">Clear</button>` : ""}
      </div>
      ${!h.completed ? `<div class="section-title" style="margin-top:20px">Focus${focused ? `<span class="end faint" style="text-transform:none;letter-spacing:0">${focused} min so far</span>` : ""}</div>
      <div class="plan-pick">${[15, 25, 45].map((m) => `<button class="btn" data-act="focus-start" data-id="${esc(h.id)}" data-min="${m}">${icon("timer", "sm")} ${m} min</button>`).join("")}</div>` : ""}
      ${h.personal ? `<div style="margin-top:18px"><button class="btn" data-act="task-edit" data-id="${esc(h.id)}">${icon("edit", "sm")} Edit task</button></div>` : ""}`;
  }

  // --------------------------------------------------------- workload strip
  function workloadStrip(h) {
    const start = M.startOfDay(new Date());
    const days = Array.from({ length: 14 }, (_, i) => M.addDays(start, i));
    const open = h.current.filter((x) => !x.completed);
    const max = Math.max(3, ...days.map((d) => open.filter((x) => M.dayKey(x.due) === M.dayKey(d)).length));
    const overdue = open.filter((x) => x.due < start).length;
    return `<div class="card workload">
      <div class="wl-head"><b>Next two weeks</b><span class="faint">${open.length} to do${overdue ? ` · <span style="color:var(--bad)">${overdue} overdue</span>` : ""}. Click a day to filter.</span>
        ${S.hwDay ? `<button class="btn ghost" data-act="wl-day" data-day="" style="margin-left:auto">Show all days</button>` : ""}</div>
      <div class="wl-days">${days.map((d) => {
        const k = M.dayKey(d);
        const due = open.filter((x) => M.dayKey(x.due) === k);
        const planned = open.filter((x) => planFor(x) === k).length;
        const wk = d.getDay() === 0 || d.getDay() === 6;
        return `<button class="wl-day ${wk ? "wk" : ""} ${k === M.dayKey(start) ? "today" : ""} ${S.hwDay === k ? "sel" : ""}" data-act="wl-day" data-day="${k}" title="${esc(fmt.short(d))}: ${due.length} due${planned ? `, ${planned} planned` : ""}">
          <span class="wl-stack" style="--max:${max}">${due.map((x) => `<i style="--c:${subjectColor(x.subject)}"></i>`).join("")}</span>
          <span class="wl-dow">${fmt.dow(d).slice(0, 2)}</span><span class="wl-num">${d.getDate()}</span>${planned ? `<span class="wl-plan"></span>` : ""}</button>`;
      }).join("")}</div></div>`;
  }
  function subjectChips(h) {
    const subs = [...new Set(h.current.concat(h.past).map((x) => x.subject))].sort();
    if (subs.length < 2) return "";
    return `<div class="subj-chips">${subs.map((s) => `<button class="subj-chip ${S.hwSubject === s ? "on" : ""}" data-act="hw-subj" data-subj="${esc(s)}" style="--c:${subjectColor(s)}"><i></i>${esc(s)}</button>`).join("")}</div>`;
  }
  /** Applies the subject and day filters to a homework list. */
  function filterHw(list) {
    let out = list;
    if (S.hwSubject) out = out.filter((x) => x.subject === S.hwSubject);
    if (S.hwDay) out = out.filter((x) => M.dayKey(x.due) === S.hwDay);
    return out;
  }

  // ---------------------------------------------------- school-day ribbon
  function dayRibbon(tt, now) {
    const day = tt.days.get(M.dayKey(now));
    if (!day || !day.start || !day.end) return "";
    if (now >= day.end) return "";
    const total = day.end - day.start;
    const pct = Math.max(0, Math.min(100, ((now - day.start) / total) * 100));
    const left = Math.round((day.end - now) / 60000);
    const label = now < day.start ? `School starts ${relTime(day.start, now).toLowerCase()}` : `Home time in ${left >= 60 ? Math.floor(left / 60) + "h " : ""}${left % 60}m`;
    return `<div class="card ribbon-card">
      <div class="ribbon-top"><b>${now < day.start ? "Today" : `${Math.round(pct)}% of the day done`}</b><span class="faint">${esc(label)}</span></div>
      <div class="ribbon">${day.lessons.map((l) => {
        const w = ((l.end - l.start) / total) * 100, x = ((l.start - day.start) / total) * 100;
        const c = l.isRegistration && !/^(form|tutor)/i.test(l.subject) ? "var(--border-strong)" : subjectColor(l.subject);
        return `<i class="${l.end <= now ? "past" : ""}" style="left:${x.toFixed(2)}%;width:${w.toFixed(2)}%;--c:${c}" title="${esc(fmt.time(l.start))} ${esc(l.subject)}"></i>`;
      }).join("")}${now >= day.start ? `<span class="now" style="left:${pct.toFixed(2)}%"></span>` : ""}</div>
      <div class="ribbon-times"><span>${fmt.time(day.start)}</span><span>${fmt.time(day.end)}</span></div>
    </div>`;
  }

  // ----------------------------------------------------- dinner forecast
  function cateringForecast(c) {
    if (c.balance === null || c.balance === undefined) return "";
    const purchases = c.transactions.filter((t) => !t.isTopUp && t.total < 0);
    const days = new Set(purchases.map((t) => M.dayKey(t.when)));
    if (!days.size) return "";
    const avg = -purchases.reduce((a, t) => a + t.total, 0) / days.size;
    const counts = {};
    for (const t of purchases) for (const i of t.items) { const n = titleCase(i.name); counts[n] = (counts[n] || 0) + 1; }
    const fav = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    const lasts = avg > 0 ? Math.floor(c.balance / avg) : null;
    return `<div class="card pad forecast">
      <div><span class="label">Lasts about</span><b>${lasts === null ? "—" : lasts}</b><span class="label">school day${lasts === 1 ? "" : "s"}</span></div>
      <div class="muted">At your usual ${fmt.money(avg)} a day.${fav ? ` Your favourite: <b>${esc(fav[0])}</b> (${fav[1]}×).` : ""}</div>
    </div>`;
  }

  // ------------------------------------------------------------- insights
  function bars14(values, labels, colorFn) {
    const max = Math.max(1, ...values);
    return `<div class="bars">${values.map((v, i) => `<div class="b ${i === values.length - 1 ? "cur" : ""}"><em>${v || ""}</em><i style="height:${(v / max) * 100}%;${colorFn ? `background:${colorFn(i)}` : ""}"></i><span>${labels[i]}</span></div>`).join("")}</div>`;
  }
  function pageInsights() {
    checkBadges(true);
    const now = new Date();
    const lvl = levelFor(fun.xp);
    const from = xpForLevel(lvl), to = xpForLevel(lvl + 1);
    const days14 = Array.from({ length: 14 }, (_, i) => M.addDays(now, i - 13));
    const focusByDay = days14.map((d) => fun.focusLog.filter((f) => f.day === M.dayKey(d)).reduce((a, f) => a + f.min, 0));
    const weekStart = M.mondayOf(now);
    const focusWeek = fun.focusLog.filter((f) => M.parseDate(f.day) >= weekStart).reduce((a, f) => a + f.min, 0);
    const doneWeek = Object.keys(fun.days).filter((k) => M.parseDate(k) >= weekStart).reduce((a, k) => a + (fun.days[k].done || 0), 0);
    const streak = streakDays();
    const h = D().homework && !D().homework.error ? D().homework : null;
    const all = h ? [...h.current, ...h.past] : [];
    const bySubj = {};
    for (const x of all) bySubj[x.subject] = (bySubj[x.subject] || 0) + 1;
    const subjRows = Object.entries(bySubj).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const subjMax = Math.max(1, ...subjRows.map((r) => r[1]));
    const facts = funFacts();
    const C = 2 * Math.PI * 34;
    return `<div class="stats insights-top">
      <div class="card stat level-stat"><svg class="ring big" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" class="ring-bg"/><circle cx="40" cy="40" r="34" class="ring-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - (fun.xp - from) / (to - from))).toFixed(1)}"/></svg>
        <div><div class="label">Level ${lvl}</div><div class="value" data-count="${fun.xp}">${fun.xp}</div><div class="foot">XP · ${to - fun.xp} to level ${lvl + 1}</div></div></div>
      <div class="card stat ${streak ? "warn" : ""}"><div class="label">Streak</div><div class="value" data-count="${streak}">${streak}</div><div class="foot">day${streak === 1 ? "" : "s"} in a row</div></div>
      <div class="card stat"><div class="label">Focus this week</div><div class="value"><span data-count="${focusWeek}">${focusWeek}</span> <small>min</small></div><div class="foot">${fun.focusLog.length} session${fun.focusLog.length === 1 ? "" : "s"} in total</div></div>
      <div class="card stat good"><div class="label">Done this week</div><div class="value" data-count="${doneWeek}">${doneWeek}</div><div class="foot">homework and tasks</div></div>
    </div>
    <div class="two"><div class="col">
      ${badgeSummary()}
      ${facts.length ? `<div class="section-title">Fun facts</div><div class="card">${facts.map((f) => `<div class="card-row"><span class="ico">${icon(f[0])}</span><div>${f[1]}</div></div>`).join("")}</div>` : ""}
    </div><div class="col">
      <div class="section-title">Focus, last 14 days</div><div class="card chart">${bars14(focusByDay, days14.map((d) => fmt.dow(d).slice(0, 2)))}</div>
      ${subjRows.length ? `<div class="section-title">Homework by subject</div><div class="card pad hbars">${subjRows.map(([s, n]) => `<div class="hb"><span>${esc(s)}</span><i style="width:${(n / subjMax) * 100}%;--c:${subjectColor(s)}"></i><em>${n}</em></div>`).join("")}</div>` : ""}
      ${mission14()}
    </div></div>`;
  }
  function mission14() {
    const days = Array.from({ length: 28 }, (_, i) => M.addDays(new Date(), i - 27));
    return `<div class="section-title">Last 4 weeks</div><div class="card pad"><div class="heat">${days.map((d) => {
      const r = fun.days[M.dayKey(d)];
      const lvl = !r ? 0 : Math.min(4, Math.ceil((r.xp || 0) / 25));
      return `<i class="h${lvl}" title="${esc(fmt.short(d))}: ${r ? r.xp || 0 : 0} XP"></i>`;
    }).join("")}</div><div class="faint" style="font-size:12px;margin-top:8px">Darker squares mean more XP that day.</div></div>`;
  }
  function funFacts() {
    const d = D();
    const out = [];
    if (d.timetable && !d.timetable.error) {
      const count = {};
      const wk = M.mondayOf(new Date());
      for (const [k, day] of d.timetable.days) if (k >= M.dayKey(wk) && k <= M.dayKey(M.addDays(wk, 6))) for (const l of day.teaching) count[l.subject] = (count[l.subject] || 0) + 1;
      const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      if (top) out.push(["calendar", `Your most common lesson this week is <b>${esc(top[0])}</b> (${top[1]} times).`]);
    }
    if (d.homework && !d.homework.error) {
      const byDow = [0, 0, 0, 0, 0, 0, 0];
      for (const x of [...d.homework.current, ...d.homework.past]) byDow[x.due.getDay()]++;
      const i = byDow.indexOf(Math.max(...byDow));
      if (byDow[i]) out.push(["book", `Most homework is due on a <b>${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i]}</b>.`]);
    }
    if (d.catering && !d.catering.error) {
      const counts = {};
      for (const t of d.catering.transactions) if (!t.isTopUp) for (const i of t.items) { const n = titleCase(i.name); counts[n] = (counts[n] || 0) + 1; }
      const fav = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (fav) out.push(["restaurant", `Your go-to lunch is <b>${esc(fav[0])}</b>.`]);
    }
    if (Array.isArray(d.clubs) && d.clubs.length) out.push(["people", `You're in <b>${d.clubs.length}</b> club${d.clubs.length === 1 ? "" : "s"}.`]);
    const total = fun.focusLog.reduce((a, f) => a + f.min, 0);
    if (total) out.push(["timer", `You've focused for <b>${total >= 60 ? Math.floor(total / 60) + "h " : ""}${total % 60}m</b> in total.`]);
    return out;
  }
  /** Numbers count up when a page first opens. */
  let countedPage = null;
  function countUp() {
    if (S.view === "app" && !fun.stats.pages.includes(S.page)) { fun.stats.pages.push(S.page); saveFun(); setTimeout(() => checkBadges(), 0); }
    if (countedPage === S.page || reducedMotion()) { countedPage = S.page; return; }
    countedPage = S.page;
    document.querySelectorAll("[data-count]").forEach((el) => {
      const end = +el.dataset.count;
      if (!(end > 1)) return;
      const t0 = performance.now();
      const step = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  // ------------------------------------------------------ command palette
  let pal = null;
  function paletteItems() {
    const items = [];
    for (const [id, label, ic, modName] of PAGES) if (!modName || has(modName)) items.push({ ic, label: `Go to ${label}`, hint: "Page", run: () => { S.page = id; render.resetScroll = true; render(); } });
    const h = D().homework;
    if (h && !h.error) for (const x of h.current) items.push({ ic: "book", label: `${x.subject}: ${x.activity}`, hint: x.completed ? "Done" : "Due " + relDay(x.due), color: subjectColor(x.subject), run: () => { S.page = "homework"; render(); openHomework(x.id); } });
    for (const l of S.learners) if (S.learners.length > 1 && l.id !== S.learnerId) items.push({ ic: "person", label: `Switch to ${l.forename}`, hint: "Learner", run: () => actions.learner({ dataset: { id: l.id } }) });
    items.push(
      { ic: "plus", label: "Add your own task", hint: "Action", run: () => { S.overlay = { type: "task" }; render(); } },
      { ic: "refresh", label: "Refresh from Edulink", hint: "F5", run: () => actions.refresh() },
      { ic: "print", label: "Print this week's timetable", hint: "Ctrl P", run: () => { S.page = "timetable"; render(); actions.print(); } },
      { ic: "moon", label: "Toggle dark mode", hint: "Action", run: () => actions.theme() },
      { ic: "tune", label: "Settings", hint: "Action", run: () => actions.settings() },
      { ic: "keyboard", label: "Keyboard shortcuts", hint: "?", run: () => { S.overlay = { type: "keys" }; render(); } },
      { ic: "open", label: "Open Edulink One in your browser", hint: "Action", run: () => actions["open-edulink"]() },
    );
    if (focus) items.unshift({ ic: "stop", label: "Stop focus session", hint: "Focus", run: () => stopFocus(false) });
    if (typeof X !== "undefined") items.push(...X.paletteItems());
    return items;
  }
  function score(label, q) {
    if (!q) return 1;
    const a = label.toLowerCase(), b = q.toLowerCase();
    const i = a.indexOf(b);
    if (i >= 0) return 100 - i;
    // Otherwise every query word must start a word in the label ("pr ti" → "Print this week's timetable").
    const words = a.split(/[\s:·,–-]+/);
    return b.split(/\s+/).every((q) => words.some((w) => w.startsWith(q))) ? 10 : 0;
  }
  function openPalette() {
    if (S.view !== "app" || pal) return;
    pal = { items: paletteItems(), sel: 0, q: "" };
    const wrap = document.createElement("div");
    wrap.className = "palette-wrap";
    wrap.innerHTML = `<div class="scrim" data-pal="close"></div><div class="palette" role="dialog" aria-label="Search">
      <div class="pal-input">${icon("search")}<input id="pal-q" placeholder="Search homework, pages and actions…" autocomplete="off" /><kbd>Esc</kbd></div>
      <div class="pal-list" id="pal-list"></div></div>`;
    document.body.appendChild(wrap);
    pal.el = wrap;
    const input = wrap.querySelector("#pal-q");
    input.addEventListener("input", () => { pal.q = input.value; pal.sel = 0; drawPalette(); });
    input.addEventListener("keydown", (e) => {
      const n = pal.shown.length;
      if (e.key === "ArrowDown") { e.preventDefault(); pal.sel = (pal.sel + 1) % Math.max(1, n); drawPalette(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); pal.sel = (pal.sel - 1 + n) % Math.max(1, n); drawPalette(); }
      else if (e.key === "Enter") { e.preventDefault(); runPalette(pal.sel); }
      else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
    });
    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-pal=close]")) return closePalette();
      const it = e.target.closest("[data-pal-i]");
      if (it) runPalette(+it.dataset.palI);
    });
    drawPalette();
    input.focus();
  }
  function drawPalette() {
    pal.shown = pal.items.map((it) => ({ it, s: score(it.label, pal.q.trim()) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 9).map((x) => x.it);
    const list = pal.el.querySelector("#pal-list");
    list.innerHTML = pal.shown.length ? pal.shown.map((it, i) => `<div class="pal-item ${i === pal.sel ? "sel" : ""}" data-pal-i="${i}" ${it.color ? `style="--c:${it.color}"` : ""}>
      <span class="pal-ic">${icon(it.ic, "sm")}</span><span class="pal-label">${esc(it.label)}</span><span class="pal-hint">${esc(it.hint || "")}</span></div>`).join("") : `<div class="empty">Nothing matches "${esc(pal.q)}"</div>`;
  }
  function runPalette(i) {
    const it = pal && pal.shown[i];
    closePalette();
    if (it) it.run();
  }
  function closePalette() { if (pal) { pal.el.remove(); pal = null; } }

  function keysModal() {
    const rows = [["Ctrl K", "Search and commands"], ["1 – 9", "Jump to a page"], ["/", "Search homework"], ["N", "Add your own task"], ["F5", "Refresh from Edulink"], ["Ctrl P", "Print the timetable"], ["?", "This list"], ["Esc", "Close a panel"]];
    return `<div class="scrim" data-act="close"></div><div class="modal"><header>${icon("keyboard")} Keyboard shortcuts</header>
      <div class="body"><div class="keys">${rows.map(([k, d]) => `<kbd>${esc(k)}</kbd><span>${esc(d)}</span>`).join("")}</div></div>
      <footer><button class="btn primary" data-act="close">Got it</button></footer></div>`;
  }

  document.addEventListener("keydown", (ev) => {
    if (S.view !== "app") return;
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); pal ? closePalette() : openPalette(); return; }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target && ev.target.tagName) || "") || pal;
    if (typing || ev.ctrlKey || ev.metaKey || ev.altKey || S.overlay) return;
    if (/^[1-9]$/.test(ev.key)) {
      const pages = PAGES.filter((p) => !p[3] || has(p[3]));
      const p = pages[+ev.key - 1];
      if (p) { ev.preventDefault(); S.page = p[0]; render.resetScroll = true; render(); }
    } else if (ev.key === "?") { ev.preventDefault(); S.overlay = { type: "keys" }; render(); }
    else if (ev.key === "/") { ev.preventDefault(); S.page = "homework"; render(); const q = document.getElementById("hwq"); if (q) q.focus(); }
    else if (ev.key.toLowerCase() === "n") { ev.preventDefault(); S.overlay = { type: "task" }; render(); setTimeout(() => { const t = document.getElementById("t-title"); if (t) t.focus(); }, 0); }
  });

  // ------------------------------------------------ data for the tray/Rust
  /** Lessons for the tray tooltip and tomorrow's kit for the evening reminder. */
  function trayExtras() {
    const d = D();
    const lessons = [], kit = [];
    if (d.timetable && !d.timetable.error) {
      const t = today();
      const keys = [...d.timetable.days.keys()].filter((k) => k >= t).sort().slice(0, 3);
      const rules = M.parseKitRules(S.settings.kitRules);
      const iso = (x) => `${M.dayKey(x)}T${fmt.time(x)}`;
      for (const k of keys) {
        const day = d.timetable.days.get(k);
        for (const l of day.lessons) lessons.push({ start: iso(l.start), end: iso(l.end), subject: l.subject, room: l.room || "" });
        if (k > t) kit.push({ date: k, items: M.kitFor(day.teaching, rules, day.date, day.cycleWeek) });
      }
    }
    return { lessons, kit };
  }

  // -------------------------------------------------------------- actions
  const act = {
    palette: () => openPalette(),
    "task-new": () => { S.overlay = { type: "task" }; render(); },
    "task-edit": (el) => { const t = myTasks().find((x) => "p:" + x.id === el.dataset.id); if (t) { S.overlay = { type: "task", task: { ...t } }; render(); } },
    "task-delete": (el) => {
      const list = myTasks(); const i = list.findIndex((x) => x.id === el.dataset.id);
      if (i >= 0) { list.splice(i, 1); saveTasks(); remerge(); }
      S.overlay = null; render(); toast("Task deleted"); pushReminders();
    },
    plan: (el) => {
      const hw = S.overlay && S.overlay.hw; if (!hw) return;
      setPlan(hw, el.dataset.day || null);
      render();
      if (el.dataset.day) toast(`Planned for ${relDay(M.parseDate(el.dataset.day)).toLowerCase()}`);
    },
    "focus-start": (el) => {
      const hw = findHomework(el.dataset.id); if (!hw) return;
      if (focus) stopFocus(false);
      startFocus(hw, +el.dataset.min || 25);
    },
    "focus-stop": () => stopFocus(false),
    "tick-one": (el) => { const hw = findHomework(el.dataset.id); if (hw) tickOne(hw); },
    "wl-day": (el) => { S.hwDay = el.dataset.day && S.hwDay !== el.dataset.day ? el.dataset.day : null; render(); },
    "badge-filter": (el) => { S.badgeFilter = el.dataset.f; render(); },
    "hw-subj": (el) => { S.hwSubject = S.hwSubject === el.dataset.subj ? null : el.dataset.subj; render(); },
  };
  Object.assign(actions, act);

  // The plan date picker and task form.
  document.addEventListener("change", (ev) => {
    if (ev.target.id === "plan-date" && ev.target.value && S.overlay && S.overlay.hw) {
      setPlan(S.overlay.hw, ev.target.value); render();
      toast(`Planned for ${fmt.short(M.parseDate(ev.target.value))}`);
    }
  });
  document.addEventListener("submit", (ev) => {
    if (ev.target.dataset && ev.target.dataset.form === "task") { ev.preventDefault(); saveTaskFromForm(ev.target); }
  });

  // A session that ended while the app was closed is wrapped up by tickFocus
  // once homework has loaded.

  return {
    xpCard, missionCard, tonightCard, dayRibbon, workloadStrip, subjectChips, filterHw, drawerExtras, planChip,
    focusPill, pageInsights, pageBadges, cateringForecast, withPersonal, togglePersonal, celebrateDone, countUp, trayExtras,
    onProgress: (hw) => { award(`progress:${hwKey(hw)}:${today()}`, 5, "progress"); },
    overlays: { task: taskModal, "focus-done": focusDoneModal, keys: keysModal },
    closePalette, isOpen: () => !!pal, checkBadges,
    award, confetti, levelFor, xpForLevel, levelName, streakDays, missionState, refreshXpCard,
    xp: () => fun.xp, dayRec, reducedMotion,
  };
})();
