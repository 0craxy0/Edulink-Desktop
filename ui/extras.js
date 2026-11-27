// Extras on top of app.js, features.js, play.js and learn.js:
// "since you were last here", tests and exams, backup/restore, suggested
// homework steps, the weekly recap and focus background sounds.
// Everything is stored on this device only and never sent to Edulink.
"use strict";

const X = (() => {
  Object.assign(ICONS, {
    news: "M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z",
    exam: "M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z",
    download: "M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z",
    upload: "M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z",
    wand: "M7.5 5.6 10 7 8.6 4.5 10 2 7.5 3.4 5 2l1.4 2.5L5 7zm12 9.8L17 14l1.4 2.5L17 19l2.5-1.4L22 19l-1.4-2.5L22 14zM22 2l-2.5 1.4L17 2l1.4 2.5L17 7l2.5-1.4L22 7l-1.4-2.5zm-7.63 5.29a.996.996 0 0 0-1.41 0L1.29 18.96a.996.996 0 0 0 0 1.41l2.34 2.34c.39.39 1.02.39 1.41 0L16.7 11.05a.996.996 0 0 0 0-1.41l-2.33-2.35zm-1.03 5.49-2.12-2.12 2.44-2.44 2.12 2.12-2.44 2.44z",
    rain: "M12 2c-5.33 4.55-8 8.48-8 11.8 0 4.98 3.8 8.2 8 8.2s8-3.22 8-8.2C20 10.48 17.33 6.55 12 2z",
    rain_off: "M12 2c-1.94 1.66-3.53 3.24-4.78 4.74l11.6 11.6A7.66 7.66 0 0 0 20 13.8C20 10.48 17.33 6.55 12 2zM3.27 3 2 4.27l3.06 3.06C4.36 9.6 4 11.73 4 13.8 4 18.78 7.8 22 12 22c2.04 0 3.95-.76 5.38-2.08L19.73 22 21 20.73 3.27 3z",
  });
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const today = () => M.dayKey(new Date());
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  // ============================================== since you were last here
  // Remembers which homework, achievement and behaviour events this device has
  // already seen, and lists what's new when data arrives from Edulink.
  const seen = load("edl.seen", {});
  const news = {};
  const lastRefs = new Map();
  function checkNews() {
    const lid = S.learnerId, d = S.data[lid];
    if (!d) return;
    const hw = d.homework && !d.homework.error ? d.homework : null;
    const ach = Array.isArray(d.achievement) ? d.achievement : null;
    const beh = d.behaviour && !d.behaviour.error && Array.isArray(d.behaviour.events) ? d.behaviour.events : null;
    const refs = [hw, ach, beh], prev = lastRefs.get(lid);
    if (prev && prev.every((r, i) => r === refs[i])) return;
    lastRefs.set(lid, refs);
    const snap = (seen[lid] = seen[lid] || {});
    const n = (news[lid] = news[lid] || { hw: [], ach: [], beh: [] });
    let fresh = false;
    const diff = (key, all, show) => {
      if (!all) return;
      if (snap[key]) {
        const old = new Set(snap[key]);
        for (const x of show) if (!old.has(x.id) && !n[key].some((y) => y.id === x.id)) { n[key].push(x); fresh = true; }
      }
      snap[key] = all.map((x) => x.id).slice(0, 500);
    };
    if (hw) { const real = (l) => l.filter((x) => !x.personal); diff("hw", [...real(hw.current), ...real(hw.past)], real(hw.current).filter((x) => !x.completed)); }
    diff("ach", ach, ach || []);
    diff("beh", beh, beh || []);
    save("edl.seen", seen);
    // The check runs after drawing, so draw again to show the card.
    if (fresh) setTimeout(() => { if (S.view === "app" && !S.overlay) render(); }, 0);
    if (fresh && n.ach.length && n.ach.reduce((s, e) => s + Math.abs(e.points || 0), 0) > 0) setTimeout(() => F.confetti(), 600);
  }
  function newsCard() {
    const n = news[S.learnerId];
    if (!n || !(n.hw.length || n.ach.length || n.beh.length)) return "";
    const rows = [];
    if (n.hw.length) rows.push(`<div class="news-row"><span class="news-tag">${plural(n.hw.length, "new homework").replace("homeworks", "homework")}</span>
      ${n.hw.slice(0, 4).map((h) => `<button class="news-item" data-act="hw" data-id="${esc(h.id)}" style="--c:${subjectColor(h.subject)}"><i></i>${esc(h.subject)}: ${esc(h.activity)}<span class="faint"> · due ${esc(lc(relDay(h.due)))}</span></button>`).join("")}
      ${n.hw.length > 4 ? `<span class="faint">and ${n.hw.length - 4} more</span>` : ""}</div>`);
    if (n.ach.length) {
      const pts = n.ach.reduce((s, e) => s + Math.abs(e.points || 0), 0);
      rows.push(`<div class="news-row good"><span class="news-tag">+${pts} achievement point${pts === 1 ? "" : "s"}</span>
        ${n.ach.slice(0, 3).map((e) => `<button class="news-item" data-act="page" data-page="achievement"><i></i>${esc(e.types.join(", ") || "Achievement")}${e.staff ? `<span class="faint"> · ${esc(e.staff)}</span>` : ""}</button>`).join("")}</div>`);
    }
    if (n.beh.length) {
      const pts = n.beh.reduce((s, e) => s + Math.abs(e.points || 0), 0);
      rows.push(`<div class="news-row soft"><span class="news-tag">${plural(n.beh.length, "new behaviour event")}${pts ? ` (${pts} pt${pts === 1 ? "" : "s"})` : ""}</span>
        <button class="news-item" data-act="page" data-page="behaviour"><i></i>Have a look, then move on. One event doesn't define you.</button></div>`);
    }
    const lead = n.ach.length ? "Nice, you earned some points!" : n.hw.length ? "Here's what's new." : "Here's what changed.";
    return `<div class="section-title">Since you were last here</div>
      <div class="card news">
        <div class="news-buddy">${P.buddySvg(n.ach.length ? "happy" : "calm")}</div>
        <div class="news-body"><b>${esc(P.name())}: ${lead}</b>${rows.join("")}
          <button class="btn ghost news-ok" data-act="news-ok">Got it</button></div>
      </div>`;
  }

  // ======================================================== tests and exams
  const tests = load("edl.tests", {});
  const myTests = () => (tests[S.learnerId] = tests[S.learnerId] || []);
  const saveTests = () => save("edl.tests", tests);
  const testDate = (t) => M.parseDate(t.date);
  function upcoming() {
    const now = new Date();
    return myTests().filter((t) => M.diffDays(testDate(t), now) >= 0).sort((a, b) => testDate(a) - testDate(b));
  }
  function subjects() {
    const out = new Set();
    const d = D();
    if (d.timetable && !d.timetable.error) for (const day of d.timetable.days.values()) for (const l of day.lessons) if (!l.isRegistration) out.add(l.subject);
    if (d.homework && !d.homework.error) for (const h of [...d.homework.current, ...d.homework.past]) out.add(h.subject);
    return [...out].filter(Boolean).sort();
  }
  function testLessons(t) {
    const parts = [t.title, ...String(t.topics || "").split(/[\n,;]+/)].map((s) => s.trim()).filter(Boolean);
    const found = new Map();
    for (const p of parts) {
      const m = L.match({ id: `test:${t.id}:${p}`, subject: t.subject, activity: p });
      if (m && !found.has(m.lesson.id)) found.set(m.lesson.id, m.lesson);
    }
    return [...found.values()].slice(0, 4);
  }
  function countdown(t, now = new Date()) {
    const n = M.diffDays(testDate(t), now);
    return n === 0 ? `<span class="chip warn">Today</span>` : n === 1 ? `<span class="chip warn">Tomorrow</span>` : `<span class="chip ${n <= 7 ? "primary" : ""}">in ${n} days</span>`;
  }
  function testsCard() {
    const list = upcoming().slice(0, 4);
    const now = new Date();
    return `<div class="section-title">Tests<span class="end"><button class="btn ghost mini-btn" data-act="test-new">${icon("plus", "sm")} Add</button></span></div>
      ${list.length ? `<div class="card">${list.map((t) => {
        const n = M.diffDays(testDate(t), now);
        const revisedToday = (t.revised || []).includes(today());
        const ls = testLessons(t);
        return `<div class="card-row test-row" style="--c:${subjectColor(t.subject)}">
          <span class="test-stripe"></span>
          <div style="min-width:0;flex:1">
            <button class="test-title" data-act="test-edit" data-id="${esc(t.id)}"><b>${esc(t.subject)}${t.title ? `: ${esc(t.title)}` : ""}</b></button>
            <div class="sub">${n === 0 ? "Good luck today. You've prepared for this." : `${fmt.short(testDate(t))} · revised ${plural((t.revised || []).length, "time")}`}</div>
            ${ls.length && n > 0 ? `<div class="test-learn">${ls.map((l) => `<button class="chip" data-act="learn-start" data-id="${esc(l.id)}" title="2-minute lesson">${icon("school", "sm")} ${esc(l.title)}</button>`).join("")}</div>` : ""}
          </div>
          <div class="end test-end">${countdown(t, now)}${n > 0 ? (revisedToday ? `<span class="chip good">${icon("tick", "sm")} Revised</span>` : `<button class="btn mini-btn" data-act="test-rev" data-id="${esc(t.id)}" title="Did some revision today? +10 XP">I revised</button>`) : ""}</div>
        </div>`;
      }).join("")}</div>` : `<button class="card test-empty" data-act="test-new">${icon("exam", "sm")} Got a test coming up? Add it and get a countdown.</button>`}`;
  }
  function testModal(o) {
    const t = o.test || {};
    const subj = subjects();
    return `<div class="scrim" data-act="close"></div>
      <form class="modal" data-form="test">
        <header>${t.id ? "Edit test" : "Add a test"}</header>
        <div class="body">
          <div class="field"><label for="tst-subj">Subject</label><input class="input" id="tst-subj" name="subject" list="tst-subjects" required maxlength="60" value="${esc(t.subject || "")}" placeholder="e.g. Physics" />
            <datalist id="tst-subjects">${subj.map((s) => `<option value="${esc(s)}"></option>`).join("")}</datalist></div>
          <div class="field"><label for="tst-title">What is it?</label><input class="input" id="tst-title" name="title" maxlength="80" value="${esc(t.title || "")}" placeholder="e.g. End of topic test, Mock exam paper 1" /></div>
          <div class="field"><label for="tst-date">Date</label><input class="input" id="tst-date" name="date" type="date" required value="${esc(t.date || "")}" min="${today()}" /></div>
          <div class="field"><label for="tst-topics">Topics (optional)</label><textarea class="input" id="tst-topics" name="topics" maxlength="600" placeholder="One per line, e.g.&#10;Specific heat capacity&#10;Energy stores">${esc(t.topics || "")}</textarea>
            <span class="hint">${esc(P.name())} suggests lessons from Learn that match these topics.</span></div>
        </div>
        <footer>${t.id ? `<button type="button" class="btn" data-act="test-delete" data-id="${esc(t.id)}" style="margin-right:auto">${icon("trash", "sm")} Delete</button>` : ""}
          <button type="button" class="btn" data-act="close">Cancel</button><button class="btn primary">Save</button></footer>
      </form>`;
  }
  function saveTestForm(form) {
    const f = new FormData(form);
    const subject = String(f.get("subject") || "").trim(), date = String(f.get("date") || "");
    if (!subject || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast("Add a subject and a date", true); return; }
    const old = S.overlay && S.overlay.test && S.overlay.test.id ? myTests().find((x) => x.id === S.overlay.test.id) : null;
    const t = old || { id: Date.now().toString(36), revised: [] };
    Object.assign(t, { subject, date, title: String(f.get("title") || "").trim(), topics: String(f.get("topics") || "").trim() });
    if (!old) myTests().push(t);
    // Tidy up: forget tests more than 60 days old.
    tests[S.learnerId] = myTests().filter((x) => M.diffDays(new Date(), testDate(x)) <= 60);
    saveTests();
    S.overlay = null; render();
    toast(old ? "Test updated" : `Added. ${M.diffDays(testDate(t), new Date())} days to go.`);
  }
  function ttTests(day) {
    const k = M.dayKey(day);
    const list = myTests().filter((t) => t.date === k);
    return list.map((t) => `<span class="tt-test" style="--c:${subjectColor(t.subject)}" title="${esc(t.title || "Test")}">${icon("exam", "sm")} ${esc(t.subject)}</span>`).join("");
  }
  const testsToday = () => myTests().filter((t) => t.date === today());

  // ============================================================ backup
  // Progress lives in this browser or app only, so this moves it between the
  // Windows app and a Chromebook, or keeps a copy.
  const BACKUP_KEYS = ["edl.fun", "edl.plan", "edl.tasks", "edl.progress", "edl.learn", "edl.play", "edl.tests", "edl.settings"];
  function makeBackup() {
    const data = {};
    for (const k of BACKUP_KEYS) { const v = localStorage.getItem(k); if (v !== null) data[k] = v; }
    return JSON.stringify({ app: "edulink-desktop", kind: "progress-backup", version: 1, made: new Date().toISOString(), data });
  }
  function downloadBackup() {
    const blob = new Blob([makeBackup()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `edulink-desktop-progress-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast("Backup saved to your Downloads folder");
  }
  function readBackup(text) {
    let b;
    try { b = JSON.parse(text); } catch { throw new Error("That isn't an Edulink Desktop backup file."); }
    if (!b || b.app !== "edulink-desktop" || b.kind !== "progress-backup" || !b.data || typeof b.data !== "object") throw new Error("That isn't an Edulink Desktop backup file.");
    for (const [k, v] of Object.entries(b.data)) {
      if (!BACKUP_KEYS.includes(k) || typeof v !== "string") throw new Error("This backup has something unexpected in it, so it wasn't used.");
      JSON.parse(v);
    }
    return b;
  }
  function restoreModal(o) {
    const b = o.backup, fun = b.data["edl.fun"] ? JSON.parse(b.data["edl.fun"]) : {};
    const learnDone = b.data["edl.learn"] ? Object.keys(JSON.parse(b.data["edl.learn"]).done || {}).length : 0;
    return `<div class="scrim" data-act="close"></div>
      <div class="modal"><header>Restore this backup?</header>
        <div class="body"><p class="muted" style="margin-top:0">Made ${esc(fmt.long(new Date(b.made)))}. It has <b>${(fun.xp || 0).toLocaleString("en-GB")} XP</b>, ${plural(Object.keys(fun.badges || {}).length, "badge")} and ${plural(learnDone, "finished lesson")}.</p>
          <p class="muted">It replaces the progress on this ${DEVICE}: XP, badges, tasks, plans, lessons, tests and settings. Your Edulink data isn't affected.</p></div>
        <footer><button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="restore-go">Restore</button></footer></div>`;
  }
  let pendingBackup = null;
  function backupFields() {
    return `<div class="field"><label>Your progress</label>
      <div class="backup-row">
        <button type="button" class="btn" data-act="backup-save">${icon("download", "sm")} Save a backup</button>
        <label class="btn backup-pick">${icon("upload", "sm")} Restore from a file<input type="file" id="backup-file" accept=".json,application/json" hidden /></label>
      </div>
      <span class="hint">XP, badges, tasks, lessons and tests are only kept on this ${DEVICE}. Save a backup to keep them safe, or to move them to ${WEB ? "the Windows app" : "your Chromebook"}.</span></div>`;
  }
  document.addEventListener("change", async (ev) => {
    if (ev.target.id !== "backup-file" || !ev.target.files || !ev.target.files[0]) return;
    const file = ev.target.files[0];
    ev.target.value = "";
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("That file is too big to be a backup.");
      pendingBackup = readBackup(await file.text());
      S.overlay = { type: "restore", backup: pendingBackup }; render();
    } catch (e) { toast(e.message, true); }
  });

  // =================================================== suggested steps
  function plainText(html) {
    return String(html || "").replace(/<\/(li|p|div|h\d)>|<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").replace(/[ \t]+/g, " ");
  }
  function chunks(a, b, size) {
    const out = [];
    for (let s = a; s <= b; s += size) out.push([s, Math.min(b, s + size - 1)]);
    return out;
  }
  /** Breaks a homework into steps from its title and description. */
  function suggestSteps(hw) {
    const text = `${hw.activity}\n${plainText(hw.description)}`;
    const out = [];
    const range = /\b(questions?|qs?|exercises?|tasks?|pages?|pp?)\.?\s*(\d{1,3})\s*(?:-|–|—|to)\s*(\d{1,3})\b/gi;
    let m;
    while ((m = range.exec(text))) {
      const kind = m[1].toLowerCase(), a = +m[2], b = +m[3];
      if (b < a || b - a > 60) continue;
      const page = /^p/.test(kind) && !/^q/.test(kind);
      const label = page ? "Page" : /^ex/.test(kind) ? "Exercise" : /^t/.test(kind) ? "Task" : "Questions";
      const n = b - a + 1;
      if (page && n <= 6) for (let i = a; i <= b; i++) out.push(`Page ${i}`);
      else if (label === "Task" || label === "Exercise") for (let i = a; i <= Math.min(b, a + 9); i++) out.push(`${label} ${i}`);
      else for (const [x, y] of chunks(a, b, n <= 6 ? 2 : n <= 15 ? 3 : Math.ceil(n / 5))) out.push(x === y ? `${label === "Page" ? "Page" : "Question"} ${x}` : `${label === "Page" ? "Pages" : "Questions"} ${x}–${y}`);
    }
    const ext = /\bextension\s*(?:task)?\s*[:\-–]\s*([^\n.]{3,60})/i.exec(text);
    if (ext) out.push(`Extension: ${ext[1].trim()}`);
    if (!out.length) {
      const items = (String(hw.description || "").match(/<li[^>]*>([\s\S]*?)<\/li>/gi) || []).map((x) => plainText(x).trim()).filter((x) => x.length > 2 && x.length < 90);
      if (items.length >= 2) out.push(...items.slice(0, 10));
    }
    if (!out.length) out.push("Read the task and check what you need", "Do the main part", "Check it over and hand it in");
    return [...new Set(out)];
  }
  function suggestBtn(h) {
    if (h.completed) return "";
    return `<button class="btn ghost" data-act="prog-suggest" style="font-size:12.5px" title="Break this homework into steps">${icon("wand", "sm")} Suggest steps</button>`;
  }
  function applySuggest() {
    const hw = S.overlay && S.overlay.hw;
    if (!hw) return;
    const p = getProgress(hw);
    const have = new Set([...lines(p.done), ...lines(p.left)].map((x) => x.toLowerCase()));
    const add = suggestSteps(hw).filter((x) => !have.has(x.toLowerCase()));
    if (!add.length) { toast("Those steps are already in your list"); return; }
    p.mode = "list";
    p.left = [...lines(p.left), ...add].join("\n");
    setProgress(hw, p);
    render();
    toast(`Added ${plural(add.length, "step")}. Move each one to "What you've done" as you go.`);
  }

  // ============================================================ week recap
  // A short story of your week, from Friday afternoon to Sunday.
  function weekRange(now = new Date()) {
    const mon = M.mondayOf(now);
    return { mon, keys: Array.from({ length: 7 }, (_, i) => M.dayKey(M.addDays(mon, i))) };
  }
  function recapOpen(now = new Date()) {
    const dow = now.getDay();
    return dow === 0 || dow === 6 || (dow === 5 && now.getHours() >= 15);
  }
  function recapData() {
    const { mon, keys } = weekRange();
    const days = keys.map((k) => ({ k, ...F.dayRec(k) }));
    const sum = (f) => days.reduce((s, d) => s + (d[f] || 0), 0);
    const best = days.reduce((a, b) => ((b.xp || 0) > (a.xp || 0) ? b : a), days[0]);
    const d = D();
    const inWeek = (e) => keys.includes(M.dayKey(e.date));
    const ach = Array.isArray(d.achievement) ? d.achievement.filter(inWeek) : [];
    return {
      mon, done: sum("done"), focus: sum("focus"), xp: sum("xp"), learn: sum("learn"), plan: sum("plan"),
      achPts: ach.reduce((s, e) => s + Math.abs(e.points || 0), 0), achN: ach.length,
      bestDay: best && best.xp ? M.parseDate(best.k) : null, streak: F.streakDays(), level: F.levelFor(F.xp()),
    };
  }
  function recapCard() {
    if (!recapOpen()) return "";
    const r = recapData();
    const wk = M.dayKey(r.mon);
    const viewed = (load("edl.play", {}).recapSeen || "") === wk;
    return `<button class="card recap-card ${viewed ? "" : "fresh"}" data-act="recap">
      <span class="recap-icon">${icon("star")}</span>
      <span><b>Your week in review</b><span class="sub">${r.xp ? `${r.xp} XP, ${plural(r.done, "homework").replace("homeworks", "homework")} done${r.focus ? `, ${r.focus} min focused` : ""}` : "See how your week went"}</span></span>
      ${viewed ? "" : `<span class="chip primary" style="margin-left:auto">New</span>`}
    </button>`;
  }
  function slides(r) {
    const s = [{ big: "Your week", text: `${fmt.short(r.mon)} to ${fmt.short(M.addDays(r.mon, 6))}. Here's how it went.` }];
    if (r.done) s.push({ big: String(r.done), unit: r.done === 1 ? "homework done" : "homework done", text: r.done >= 5 ? "That's a seriously productive week." : "Every one you finish is one less thing to think about." });
    if (r.focus) s.push({ big: String(r.focus), unit: "minutes focused", text: r.focus >= 120 ? "Over two hours of proper focus. Impressive." : "Focused time beats distracted hours." });
    if (r.learn) s.push({ big: String(r.learn), unit: r.learn === 1 ? "lesson learned" : "lessons learned", text: `${P.name()} noticed. Learning before homework makes it easier.` });
    if (r.achPts) s.push({ big: `+${r.achPts}`, unit: "achievement points", text: "Your teachers noticed too." });
    if (r.xp) s.push({ big: `${r.xp}`, unit: "XP earned", text: `You're level ${r.level}${r.bestDay ? `, and your best day was ${r.bestDay.toLocaleDateString("en-GB", { weekday: "long" })}` : ""}.` });
    if (r.streak > 1) s.push({ big: `${r.streak}`, unit: "day streak", text: "Keep it going next week." });
    if (s.length === 1) s.push({ big: "Fresh start", text: "A quiet week. That's fine: next week is a new one, and one small step counts." });
    s.push({ buddy: true, big: "See you next week", text: `${P.name()} is proud of you.` });
    return s;
  }
  function recapModal(o) {
    const s = o.slides, cur = s[o.i];
    return `<div class="scrim" data-act="close"></div>
      <div class="modal recap" role="dialog" data-act="recap-next">
        <div class="recap-bars">${s.map((_, i) => `<i class="${i < o.i ? "done" : i === o.i ? "on" : ""}"></i>`).join("")}</div>
        <button class="icon-btn recap-x" data-act="close" title="Close">${icon("close")}</button>
        <div class="recap-slide" data-i="${o.i}">
          ${cur.buddy ? `<div class="recap-buddy">${P.buddySvg("happy")}</div>` : ""}
          <div class="recap-big">${esc(cur.big)}</div>
          ${cur.unit ? `<div class="recap-unit">${esc(cur.unit)}</div>` : ""}
          <p>${esc(cur.text)}</p>
        </div>
        <div class="recap-hint faint">${o.i < s.length - 1 ? "Click or press → for next" : "Click to close"}</div>
      </div>`;
  }
  let recapTimer = null;
  function recapAdvance(dir = 1) {
    const o = S.overlay;
    if (!o || o.type !== "recap") return;
    clearTimeout(recapTimer);
    const i = o.i + dir;
    if (i >= o.slides.length) { S.overlay = null; render(); return; }
    o.i = Math.max(0, i);
    render();
    if (!F.reducedMotion()) recapTimer = setTimeout(() => recapAdvance(1), 4200);
  }
  function openRecap() {
    const r = recapData();
    const st = load("edl.play", {});
    st.recapSeen = M.dayKey(r.mon);
    save("edl.play", st);
    S.overlay = { type: "recap", slides: slides(r), i: -1 };
    recapAdvance(1);
  }

  // ===================================================== focus sounds
  // Soft rain-like noise while a focus session runs. Off unless you turn it on.
  let audio = null;
  const soundOn = () => !!load("edl.play", {}).focusSound;
  function startSound() {
    if (audio) return;
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const len = ac.sampleRate * 4, buf = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        let last = 0;
        for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
      }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100;
      const g = ac.createGain(); g.gain.value = 0;
      g.gain.linearRampToValueAtTime(0.5, ac.currentTime + 1.5);
      src.connect(lp).connect(g).connect(ac.destination); src.start();
      audio = { ac, g };
    } catch { audio = null; }
  }
  function stopSound() {
    if (!audio) return;
    const a = audio; audio = null;
    try { a.g.gain.linearRampToValueAtTime(0, a.ac.currentTime + 0.6); setTimeout(() => a.ac.close(), 800); } catch { /* already closed */ }
  }
  function soundBtn() {
    const on = soundOn();
    return `<button class="icon-btn" data-act="focus-sound" title="${on ? "Turn off rain sounds" : "Play rain sounds while you focus"}" aria-pressed="${on}">${icon(on ? "rain" : "rain_off", "sm")}</button>`;
  }
  setInterval(() => {
    const focusing = !!document.querySelector(".focus-pill");
    if (focusing && soundOn()) startSound(); else stopSound();
  }, 1000);

  // ============================================================== wiring
  function afterRender() { if (S.view === "app") checkNews(); }
  Object.assign(actions, {
    "news-ok": () => { news[S.learnerId] = { hw: [], ach: [], beh: [] }; render(); },
    "test-new": () => { S.overlay = { type: "test" }; render(); setTimeout(() => { const el = document.getElementById("tst-subj"); if (el) el.focus(); }, 0); },
    "test-edit": (el) => { const t = myTests().find((x) => x.id === el.dataset.id); if (t) { S.overlay = { type: "test", test: { ...t } }; render(); } },
    "test-delete": (el) => { tests[S.learnerId] = myTests().filter((x) => x.id !== el.dataset.id); saveTests(); S.overlay = null; render(); toast("Test deleted"); },
    "test-rev": (el) => {
      const t = myTests().find((x) => x.id === el.dataset.id);
      if (!t) return;
      t.revised = [...new Set([...(t.revised || []), today()])].slice(-60);
      saveTests();
      const got = F.award(`test-rev:${t.id}:${today()}`, 10, "progress");
      P.sfx("tick");
      render();
      toast(got ? `Revision logged. +${got} XP` : "Revision logged");
    },
    "backup-save": () => downloadBackup(),
    "restore-go": () => {
      const b = S.overlay && S.overlay.backup;
      if (!b) return;
      for (const [k, v] of Object.entries(b.data)) localStorage.setItem(k, v);
      location.reload();
    },
    "prog-suggest": () => applySuggest(),
    recap: () => openRecap(),
    "recap-next": () => recapAdvance(1),
    "focus-sound": () => {
      const st = load("edl.play", {});
      st.focusSound = !st.focusSound;
      save("edl.play", st);
      if (st.focusSound) startSound(); else stopSound();
      render();
    },
  });
  Object.assign(F.overlays, { test: testModal, restore: restoreModal, recap: recapModal });
  document.addEventListener("submit", (ev) => {
    if (ev.target.dataset && ev.target.dataset.form === "test") { ev.preventDefault(); saveTestForm(ev.target); }
  });
  document.addEventListener("keydown", (ev) => {
    const o = S.overlay;
    if (!o || o.type !== "recap") return;
    if (ev.key === "ArrowRight" || ev.key === " ") { ev.preventDefault(); recapAdvance(1); }
    else if (ev.key === "ArrowLeft") { ev.preventDefault(); recapAdvance(-1); }
  });

  /** Extra entries for the Ctrl+K search. */
  function paletteItems() {
    const run = (act, ds = {}) => () => actions[act]({ dataset: ds });
    const items = [
      { ic: "exam", label: "Add a test or exam", hint: "Action", run: run("test-new") },
      { ic: "dice", label: "Pick a homework for me", hint: "Action", run: run("pick") },
      { ic: "download", label: "Save a backup of my progress", hint: "Action", run: run("backup-save") },
    ];
    if (L.reviewDueCount()) items.unshift({ ic: "refresh", label: `Review ${L.reviewDueCount()} questions`, hint: "Learn", run: run("learn-review") });
    if (recapOpen()) items.push({ ic: "star", label: "Your week in review", hint: "Action", run: run("recap") });
    for (const l of LESSONS) items.push({ ic: "school", label: `Lesson: ${l[2]}`, hint: l[1], color: subjectColor(l[1]), run: run("learn-start", { id: l[0] }) });
    return items;
  }

  return { paletteItems, newsCard, testsCard, ttTests, testsToday, backupFields, suggestBtn, suggestSteps, recapCard, soundBtn, afterRender };
})();
