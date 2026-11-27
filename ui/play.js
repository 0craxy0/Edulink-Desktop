// Play layer on top of app.js and features.js: a study buddy that grows with
// your level, one-click ticks with sparks, "Pick for me" homework spinner,
// level-up moments, club check-ins, optional sounds and small motion touches.
// Uses only the existing colour variables and subject colours. Stored on this
// device only (localStorage) and never sent to Edulink.
"use strict";

const P = (() => {
  Object.assign(ICONS, {
    dice: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7.5 18c-.83 0-1.5-.67-1.5-1.5S6.67 15 7.5 15s1.5.67 1.5 1.5S8.33 18 7.5 18zm0-9C6.67 9 6 8.33 6 7.5S6.67 6 7.5 6 9 6.67 9 7.5 8.33 9 7.5 9zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4.5 4.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm0-9c-.83 0-1.5-.67-1.5-1.5S15.67 6 16.5 6s1.5.67 1.5 1.5S17.33 9 16.5 9z",
    tick: "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z",
    pin: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
  });

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
  const st = load("edl.play", {});
  st.clubs = st.clubs || {}; st.seen = st.seen || {};
  const saveSt = () => save("edl.play", st);
  const calm = () => F.reducedMotion();
  const set = () => ({ buddy: true, buddyName: "Sprout", sound: false, ...S.settings });
  const today = () => M.dayKey(new Date());

  // ---------------------------------------------------------------- pointer
  // Remember where the last click happened so sparks and "+XP" start there.
  let lastPt = null;
  document.addEventListener("pointerdown", (ev) => { lastPt = { x: ev.clientX, y: ev.clientY, t: Date.now() }; }, true);
  const recentPt = () => (lastPt && Date.now() - lastPt.t < 4000 ? lastPt : null);

  // ----------------------------------------------------------------- sound
  let ac = null;
  function beep(notes) {
    if (!set().sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      let t = ac.currentTime;
      for (const [f, d, type] of notes) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type || "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02);
        t += d * 0.8;
      }
    } catch { /* audio unavailable */ }
  }
  const SFX = {
    tick: () => beep([[660, 0.09], [990, 0.14]]),
    untick: () => beep([[520, 0.1], [390, 0.12]]),
    spin: () => beep([[880, 0.03, "square"]]),
    land: () => beep([[523, 0.1], [659, 0.1], [784, 0.18]]),
    level: () => beep([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
    pop: () => beep([[740, 0.08]]),
  };

  // ---------------------------------------------------------------- sparks
  function sparks(x, y, colours, n = 18) {
    if (calm()) return;
    const box = document.createElement("div");
    box.className = "sparks";
    box.style.left = x + "px"; box.style.top = y + "px";
    for (let i = 0; i < n; i++) {
      const s = document.createElement("i");
      const a = (Math.PI * 2 * i) / n + Math.random() * 0.4, r = 26 + Math.random() * 30;
      s.style.setProperty("--dx", Math.cos(a) * r + "px");
      s.style.setProperty("--dy", Math.sin(a) * r + "px");
      s.style.background = colours[i % colours.length];
      s.style.animationDelay = Math.random() * 60 + "ms";
      box.appendChild(s);
    }
    document.body.appendChild(box);
    setTimeout(() => box.remove(), 900);
  }
  function floatAt(x, y, text) {
    if (calm()) return;
    const el = document.createElement("div");
    el.className = "pt-float";
    el.textContent = text;
    el.style.left = x + "px"; el.style.top = y + "px";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }

  document.addEventListener("edl:xp", (ev) => {
    const p = recentPt();
    if (p) floatAt(p.x, p.y - 14, `+${ev.detail.xp} XP`);
    buddyMood("happy", 2600);
  });
  document.addEventListener("edl:done", (ev) => {
    const p = recentPt() || { x: innerWidth / 2, y: innerHeight / 2 };
    const c = subjectColor(ev.detail.hw.subject);
    sparks(p.x, p.y, [c, "var(--good)", "var(--primary)"], 22);
    SFX.tick();
  });
  document.addEventListener("edl:mission", () => { buddyMood("happy", 4000); say("All three missions done today. That's how it's done."); });

  // ------------------------------------------------------------ level up
  document.addEventListener("edl:levelup", (ev) => {
    ev.preventDefault();
    const { level, from, name } = ev.detail;
    S.overlay = { type: "levelup", level, from, name, back: S.overlay && S.overlay.type !== "levelup" ? S.overlay : null };
    render();
    SFX.level();
  });
  function levelModal(o) {
    const grew = stageFor(o.level) > stageFor(o.from);
    const next = F.xpForLevel(o.level + 1) - F.xp();
    return `<div class="scrim" data-act="levelup-close"></div>
      <div class="modal levelup" role="dialog">
        <div class="lu-rays"></div>
        <div class="lu-num" data-lu="${o.level}">${calm() ? o.level : o.from}</div>
        <div class="lu-label">Level up</div>
        <h2>${esc(o.name)}</h2>
        <p class="muted">${grew ? `${esc(set().buddyName)} grew a bit taller.` : "Keep it up."} ${next > 0 ? `${next} XP to level ${o.level + 1}.` : ""}</p>
        ${(() => { const got = LOOKS.filter((x) => x.hint.startsWith("level") && x.need(o.level) && !x.need(o.from)); return got.length ? `<p class="lu-unlock">${esc(set().buddyName)} unlocked: <b>${esc(got.map((x) => x.name.toLowerCase()).join(", "))}</b>. Put ${got.length === 1 ? "it" : "them"} on in Settings → Fun.</p>` : ""; })()}
        ${set().buddy ? `<div class="lu-buddy">${buddySvg(o.level, "happy")}</div>` : ""}
        <footer><button class="btn primary" data-act="levelup-close">Nice</button></footer>
      </div>`;
  }
  function animateLevel() {
    const el = document.querySelector(".lu-num[data-lu]");
    if (!el || el.dataset.done || calm()) return;
    el.dataset.done = "1";
    const to = +el.dataset.lu;
    setTimeout(() => { el.textContent = String(to); el.classList.add("bump"); }, 380);
  }

  // ---------------------------------------------------------------- buddy
  // Five growth stages by level: seed, sprout, leafy, bud, flower.
  const stageFor = (lvl) => (lvl >= 8 ? 5 : lvl >= 6 ? 4 : lvl >= 4 ? 3 : lvl >= 2 ? 2 : 1);
  const STAGE_LEVEL = [1, 2, 4, 6, 8];
  let mood = null, moodTimer = null;
  function watered() { const d = F.dayRec(); return !!(d.done || d.focus || d.progress || d.plan || d.learn); }
  function overdueCount() {
    const h = D().homework;
    if (!h || h.error) return 0;
    return h.current.filter((x) => !x.completed && M.diffDays(x.due, new Date()) < 0).length;
  }
  function currentMood() {
    if (mood) return mood;
    const hr = new Date().getHours();
    if (hr >= 22 || hr < 6) return "sleepy";
    if (overdueCount()) return "worried";
    if (!watered() && hr >= 15) return "droopy";
    return "calm";
  }
  // Things Sprout can wear, unlocked by levels (and the cap by finishing lessons).
  const LOOKS = [
    { id: "none", name: "Nothing", need: () => true, hint: "" },
    { id: "bow", name: "Bow tie", need: (lvl) => lvl >= 2, hint: "level 2" },
    { id: "glasses", name: "Sunglasses", need: (lvl) => lvl >= 3, hint: "level 3" },
    { id: "scarf", name: "Scarf", need: (lvl) => lvl >= 4, hint: "level 4" },
    { id: "party", name: "Party hat", need: (lvl) => lvl >= 5, hint: "level 5" },
    { id: "crown", name: "Crown", need: (lvl) => lvl >= 8, hint: "level 8" },
    { id: "cap", name: "Graduation cap", need: () => typeof L !== "undefined" && L.doneCount() >= 10, hint: "finish 10 lessons" },
  ];
  const ACC = {
    bow: `<path d="M30 53.6l-5.2-3.1v6.2zM30 53.6l5.2-3.1v6.2z" class="b-acc-bad"/><circle cx="30" cy="53.6" r="1.4" class="b-acc-bad"/>`,
    glasses: `<g class="b-acc-dark"><rect x="21.2" y="40.2" width="7.6" height="4.8" rx="1.7"/><rect x="31.2" y="40.2" width="7.6" height="4.8" rx="1.7"/><path d="M28.6 41.6h2.8" class="b-acc-line"/></g>`,
    scarf: `<path d="M19 50.2h22l-.35 3H19.35z" class="b-acc-primary"/><path d="M34.5 52.6l1.3 6.4 2.6-.5-1.1-6z" class="b-acc-primary"/>`,
    party: `<path d="M15.6 31.3h8.6L18.6 19.8z" class="b-acc-warn"/><path d="M17.4 27.4l4.2-.8M16.6 30.2l6.2-1.1" class="b-acc-stripe"/><circle cx="18.6" cy="19.6" r="1.6" class="b-acc-bad"/>`,
    crown: `<path d="M22.5 31.4v-5.6l3.6 2.8L30 24l3.9 4.6 3.6-2.8v5.6z" class="b-acc-warn"/><circle cx="30" cy="29.2" r="1" class="b-acc-bad"/>`,
    cap: `<path d="M32.5 26.6l7.5-3.2 7.5 3.2-7.5 3.2z" class="b-acc-dark"/><path d="M36 28.4v2.9h8v-2.9" class="b-acc-dark"/><path d="M46.6 27v4.6" class="b-acc-tassel"/>`,
  };
  const lookOk = (id, lvl) => { const x = LOOKS.find((l) => l.id === id); return !!(x && x.need(lvl)); };
  const wornLook = (lvl) => { const id = set().look || "none"; return lookOk(id, lvl) ? id : "none"; };
  function buddySvg(level, m) {
    const s = stageFor(level);
    const look = wornLook(level);
    const eyes = look === "glasses" ? "" : m === "happy" ? `<path d="M23 43q2-3 4 0M33 43q2-3 4 0" class="b-line"/>`
      : m === "sleepy" ? `<path d="M22.5 43h4.5M33 43h4.5" class="b-line"/>`
      : `<circle cx="25" cy="42.5" r="1.6" class="b-eye"/><circle cx="35" cy="42.5" r="1.6" class="b-eye"/>`;
    const mouth = m === "happy" ? `<path d="M26.5 47q3.5 4 7 0" class="b-line"/>`
      : m === "worried" ? `<path d="M27 49q3-2.5 6 0" class="b-line"/>`
      : m === "sleepy" ? `<circle cx="30" cy="48" r="1.2" class="b-eye"/>`
      : `<path d="M27 47.5q3 2 6 0" class="b-line"/>`;
    const brows = m === "worried" ? `<path d="M22.5 39.5l4-1M37.5 39.5l-4-1" class="b-line"/>` : "";
    const stemH = [0, 5, 11, 16, 19, 21][s];
    const top = 33 - stemH;
    const leaves = [
      s >= 1 ? `<path d="M30 ${33 - Math.min(stemH, 5)}c-1-4 1-6 5-6-.5 4-2 6-5 6z" class="b-leaf"/>` : "",
      s >= 2 ? `<path d="M30 ${top + 6}c1-5-1-7-6-7 .5 5 2 7 6 7z" class="b-leaf"/>` : "",
      s >= 3 ? `<path d="M30 ${top + 12}c-1-5 1-7 6-7-.5 5-2 7-6 7z" class="b-leaf"/><path d="M30 ${top + 3}c-.5-4 1-5.5 4.5-5.5-.5 4-1.5 5.5-4.5 5.5z" class="b-leaf"/>` : "",
    ].join("");
    const head = s === 4 ? `<ellipse cx="30" cy="${top - 2}" rx="3" ry="4" class="b-bud"/>`
      : s === 5 ? `<g class="b-flower" style="transform-origin:30px ${top - 3}px">${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="30" cy="${top - 8}" rx="3" ry="5" class="b-petal" transform="rotate(${a} 30 ${top - 3})"/>`).join("")}<circle cx="30" cy="${top - 3}" r="2.8" class="b-centre"/></g>` : "";
    return `<svg class="b-svg st${s}" viewBox="11 -2 38 64" aria-hidden="true">
      <g class="b-plant">${s > 1 ? `<path d="M30 33V${top}" class="b-stem"/>` : ""}${leaves}${head}</g>
      <path d="M17 33h26l-3 25a3 3 0 0 1-3 2.7H23a3 3 0 0 1-3-2.7z" class="b-pot"/>
      <path d="M15.5 31.5h29v4h-29z" class="b-rim"/>
      ${look === "glasses" ? "" : brows}${eyes}${mouth}${look !== "none" ? ACC[look] : ""}
      ${m === "sleepy" ? `<text x="44" y="22" class="b-z">z</text><text x="49" y="15" class="b-z z2">z</text>` : ""}
    </svg>`;
  }
  function buddy() {
    if (!set().buddy) return "";
    const lvl = F.levelFor(F.xp());
    const m = currentMood();
    const s = stageFor(lvl);
    const nextAt = STAGE_LEVEL[s];
    const title = `${set().buddyName}: ${nextAt ? `grows at level ${nextAt}` : "fully grown"}. Click to chat.`;
    return `<div class="buddy-wrap"><button class="buddy m-${m} ${watered() ? "" : "dry"}" data-act="buddy" title="${esc(title)}">${buddySvg(lvl, m)}</button>
      <div class="buddy-side"><b>${esc(set().buddyName)}</b><span>${m === "sleepy" ? "Sleeping" : m === "worried" ? "A bit worried" : m === "droopy" ? "Needs watering" : m === "happy" ? "Happy" : watered() ? "Watered today" : "Doing fine"}</span></div>
      ${bubble ? `<div class="bubble" role="status">${esc(bubble)}</div>` : ""}</div>`;
  }
  function refreshBuddy() {
    const old = document.querySelector(".buddy-wrap");
    if (!old) return;
    const t = document.createElement("div");
    t.innerHTML = buddy();
    if (t.firstElementChild) old.replaceWith(t.firstElementChild);
  }
  function buddyMood(m, ms) {
    mood = m; refreshBuddy();
    const b = document.querySelector(".buddy");
    if (b && !calm()) { b.classList.remove("hop"); void b.offsetWidth; b.classList.add("hop"); }
    clearTimeout(moodTimer);
    moodTimer = setTimeout(() => { mood = null; refreshBuddy(); }, ms);
  }
  let bubble = null, bubbleTimer = null, lineIx = 0;
  function say(text) {
    bubble = text; refreshBuddy();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble = null; refreshBuddy(); }, 6000);
  }
  const PEP = [
    "Small steps count. Ten minutes is better than none.",
    "Pick the easiest homework first to get going.",
    "Phone in another room = double the focus.",
    "Drink some water. Plants and people both need it.",
    "Stuck? Write down the one thing you don't get, then ask your teacher.",
    "Break it into three bits and tick them off in My progress.",
    "You don't have to like it, you just have to start it.",
  ];
  function buddyLines() {
    const out = [];
    const now = new Date();
    const name = (learner() && learner().forename) || "";
    const h = D().homework;
    const todo = h && !h.error ? h.current.filter((x) => !x.completed) : null;
    const od = overdueCount();
    if (now.getHours() >= 22 || now.getHours() < 6) out.push("It's late. Sleep helps your brain save what you learned today.");
    if (od) {
      const first = todo.filter((x) => M.diffDays(x.due, now) < 0).sort((a, b) => a.due - b.due)[0];
      out.push(`${od} overdue. How about ${first.subject} first?`);
    }
    if (!watered()) out.push(`I haven't been watered today${name ? `, ${name}` : ""}. Finish, plan or focus on anything and I'll perk up.`);
    const tt = D().timetable;
    if (tt && !tt.error) {
      const next = M.nextLesson(tt.days, now);
      if (next) out.push(`Next up: ${next.subject}${next.room ? ` in ${next.room}` : ""}, ${relTime(next.start, now).toLowerCase()}.`);
    }
    if (todo) {
      const soon = todo.filter((x) => M.diffDays(x.due, now) >= 0 && M.diffDays(x.due, now) <= 1).length;
      out.push(todo.length ? `${todo.length} homework to do${soon ? `, ${soon} due by tomorrow` : ""}. Try "Pick for me" if you can't choose.` : "Nothing due. Go and do something fun.");
    }
    const rv = typeof L !== "undefined" ? L.reviewDueCount() : 0;
    if (rv) out.push(`${rv} question${rv === 1 ? "" : "s"} to review in Learn. Two minutes keeps them in your head.`);
    const tt0 = typeof X !== "undefined" ? X.testsToday() : [];
    if (tt0.length) out.unshift(`${tt0.map((t) => t.subject).join(" and ")} test today. Breathe, read each question twice. You've got this.`);
    const ms = F.missionState(); const k = ms.filter((m) => m.done).length;
    if (k < 3) out.push(`${k} of 3 missions done today. Next: ${ms.find((m) => !m.done).title.toLowerCase()}.`);
    const streak = F.streakDays();
    if (streak > 1) out.push(`${streak}-day streak. Don't let it dry up.`);
    const lvl = F.levelFor(F.xp()); const nextAt = STAGE_LEVEL[stageFor(lvl)];
    if (nextAt) out.push(`${F.xpForLevel(nextAt) - F.xp()} XP until I grow again.`);
    else out.push("I'm fully grown. Look at these petals.");
    out.push(PEP[Math.floor(Math.random() * PEP.length)]);
    return out;
  }

  // ------------------------------------------------------------- quick tick
  let justTicked = null;
  const pending = new Set();
  function tickBtn(x, cls = "") {
    const pop = justTicked && justTicked.id === x.id && Date.now() - justTicked.t < 1500 && x.completed;
    return `<button class="qtick ${x.completed ? "on" : ""} ${pending.has(x.id) ? "busy" : ""} ${pop ? "pop" : ""} ${cls}" data-act="qtick" data-id="${esc(x.id)}" style="--c:${subjectColor(x.subject)}" title="${x.completed ? "Mark as not done" : "Mark as done"}" aria-pressed="${x.completed ? "true" : "false"}">${icon("tick", "sm")}</button>`;
  }
  async function quickTick(el) {
    const hw = findHomework(el.dataset.id);
    if (!hw || pending.has(hw.id) || S.busy) return;
    const was = hw.completed;
    pending.add(hw.id);
    el.classList.add("busy");
    try { await toggleHomework(hw); } finally { pending.delete(hw.id); }
    if (!was && hw.completed) { justTicked = { id: hw.id, t: Date.now() }; render(); }
    else if (was && !hw.completed) SFX.untick();
  }

  // ------------------------------------------------------------ pick for me
  function pool() {
    const h = D().homework;
    if (!h || h.error) return [];
    return h.current.filter((x) => !x.completed);
  }
  function weightedPick(list) {
    const now = new Date();
    const w = list.map((x) => { const d = M.diffDays(x.due, now); return d < 0 ? 4 : 3 / (d + 1) + 0.15; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
    return list[list.length - 1];
  }
  const pickBtn = (label = "Pick for me") => `<button class="btn pick-btn" data-act="pick" title="Can't decide? Let the app choose a homework for you">${icon("dice", "sm")} ${label}</button>`;
  function reelItem(x) {
    return `<div class="reel-item" style="--c:${subjectColor(x.subject)}"><span class="subj">${esc(x.subject)}</span><b>${esc(x.activity)}</b></div>`;
  }
  function pickModal(o) {
    const list = pool();
    const chosen = o.id ? findHomework(o.id) : null;
    const body = !list.length ? `<p class="muted">Nothing left to do. Nothing to pick.</p>`
      : `<div class="reel ${o.spinning ? "spinning" : chosen ? "landed" : ""}">${reelItem(chosen || list[0])}</div>
         ${chosen && !o.spinning ? `<div class="pick-meta">${dueChip(chosen)}<span class="muted">${esc(fmt.long(chosen.due))}</span></div>` : `<div class="pick-meta muted">Spinning through ${list.length} homework…</div>`}`;
    return `<div class="scrim" data-act="close"></div>
      <div class="modal pick" role="dialog">
        <header>Pick for me</header>
        <div class="body">${body}</div>
        <footer>
          ${list.length > 1 ? `<button class="btn" data-act="pick" ${o.spinning ? "disabled" : ""}>${icon("dice", "sm")} Spin again</button>` : ""}
          ${chosen && !o.spinning ? `<button class="btn" data-act="pick-open" data-id="${esc(chosen.id)}">Open</button>
            <button class="btn primary" data-act="focus-start" data-id="${esc(chosen.id)}" data-min="25">${icon("timer", "sm")} Focus 25 min</button>` : ""}
          ${!list.length ? `<button class="btn primary" data-act="close">OK</button>` : ""}
        </footer>
      </div>`;
  }
  function spin() {
    const list = pool();
    if (!list.length) { S.overlay = { type: "pick" }; render(); return; }
    const chosen = weightedPick(list);
    S.overlay = { type: "pick", spinning: true, id: null };
    render();
    if (calm() || list.length === 1) { S.overlay = { type: "pick", id: chosen.id }; render(); SFX.land(); return; }
    const o = S.overlay;
    const steps = 16 + Math.floor(Math.random() * 6);
    let i = Math.floor(Math.random() * list.length), n = 0;
    const next = () => {
      if (S.overlay !== o) return;
      const reel = document.querySelector(".reel");
      const last = n >= steps;
      const item = last ? chosen : list[i++ % list.length];
      if (reel) {
        reel.innerHTML = reelItem(item);
        reel.firstElementChild.classList.add("in");
      }
      SFX.spin();
      if (last) { setTimeout(() => { if (S.overlay === o) { S.overlay = { type: "pick", id: chosen.id }; render(); SFX.land(); } }, 260); return; }
      n++;
      setTimeout(next, 45 + Math.pow(n / steps, 3) * 260);
    };
    next();
  }

  // ---------------------------------------------------------------- clubs
  // You can check in on the day a club meets (Edulink's next session is
  // today), once per club per day, for +15 XP.
  function clubToday(c) {
    const k = today();
    if (c.next && M.dayKey(c.next) === k) st.seen[c.id] = k;
    return st.seen[c.id] === k;
  }
  function clubExtras(c, compact) {
    const rec = st.clubs[c.id] || { n: 0, days: [] };
    const checked = rec.days.includes(today());
    const can = clubToday(c);
    const cap = c.capacity && +c.capacity.maximum ? { max: +c.capacity.maximum, booked: +c.capacity.bookings || 0 } : null;
    const btn = checked ? `<span class="chip good club-in">${icon("tick", "sm")} Checked in</span>`
      : can ? `<button class="btn club-btn" data-act="club-in" data-id="${esc(c.id)}" title="Went to this club today? Check in for +15 XP">I went</button>` : "";
    if (compact) return btn;
    return `<div class="club-x">
      ${rec.n ? `<span class="club-count" title="Times you've checked in">${Array.from({ length: Math.min(rec.n, 10) }, () => "<i></i>").join("")}${rec.n > 10 ? `<em>+${rec.n - 10}</em>` : ""} <span class="faint">${rec.n} session${rec.n === 1 ? "" : "s"}</span></span>` : `<span class="faint club-hint">Check in on club days for XP</span>`}
      ${cap ? `<span class="club-cap" title="${cap.booked} of ${cap.max} places taken"><i style="width:${Math.min(100, (cap.booked / cap.max) * 100).toFixed(0)}%"></i></span><span class="faint">${cap.booked}/${cap.max}</span>` : ""}
      <span class="end">${btn}</span>
    </div>`;
  }
  function clubIn(el) {
    const c = (D().clubs || []).find((x) => x.id === el.dataset.id);
    if (!c || !clubToday(c)) return;
    const rec = (st.clubs[c.id] = st.clubs[c.id] || { n: 0, days: [] });
    if (rec.days.includes(today())) return;
    rec.days.push(today()); rec.days = rec.days.slice(-60); rec.n++;
    saveSt();
    const p = recentPt();
    if (p) sparks(p.x, p.y, ["var(--primary)", "var(--good)", "var(--warn)"], 16);
    SFX.tick();
    const got = F.award(`club:${c.id}:${today()}`, 15);
    toast(got ? `Checked in at ${c.name}. +${got} XP` : `Checked in at ${c.name}`);
    render();
  }

  // ------------------------------------------------------------- settings
  function settingsFields(s) {
    const v = { ...set(), ...s };
    return `<div class="field"><label>Fun</label>
      <label class="checkbox"><input type="checkbox" name="playBuddy" ${v.buddy ? "checked" : ""}/> Show my study buddy</label>
      <div class="rem-window" style="margin:6px 0 4px"><span class="muted">Buddy's name</span><input class="input" name="playBuddyName" maxlength="16" value="${esc(v.buddyName)}" /></div>
      <div class="rem-window" style="margin:2px 0 6px"><span class="muted">What ${esc(v.buddyName)} wears</span><select class="input" name="playLook">${LOOKS.map((x) => { const ok = x.need(F.levelFor(F.xp())); return `<option value="${x.id}" ${ok ? "" : "disabled"} ${wornLook(F.levelFor(F.xp())) === x.id ? "selected" : ""}>${esc(x.name)}${ok ? "" : x.hint.startsWith("level") ? ` (unlocks at ${x.hint})` : ` (${x.hint} to unlock)`}</option>`; }).join("")}</select></div>
      <label class="checkbox"><input type="checkbox" name="playSound" ${v.sound ? "checked" : ""}/> Sound effects</label>
      <span class="hint">Your buddy grows as you level up and droops if you do nothing all day.</span></div>`;
  }
  function readSettings(f) {
    return {
      buddy: f.get("playBuddy") === "on",
      buddyName: String(f.get("playBuddyName") || "").trim().slice(0, 16) || "Sprout",
      sound: f.get("playSound") === "on",
      look: String(f.get("playLook") || "none"),
    };
  }

  // ---------------------------------------------------------- page motion
  let lastPage = null;
  function afterRender() {
    if (S.view !== "app") { lastPage = null; return; }
    animateLevel();
    if (lastPage === S.page || calm()) { lastPage = S.page; return; }
    lastPage = S.page;
    const inner = document.querySelector(".content-inner");
    if (!inner) return;
    const items = inner.querySelectorAll(":scope > *, .grid.overview > .col > *, .row-list > .card");
    let i = 0;
    items.forEach((el) => {
      if (el.matches(".grid.overview, .row-list")) return;
      el.style.setProperty("--d", Math.min(i++, 14) * 28 + "ms");
      el.classList.add("enter");
    });
    setTimeout(() => inner.querySelectorAll(".enter").forEach((el) => el.classList.remove("enter")), 900);
  }

  // ---------------------------------------------------------- party mode
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let kIx = 0;
  document.addEventListener("keydown", (ev) => {
    if (ev.target.closest && ev.target.closest("input, textarea, select")) return;
    kIx = ev.key === KONAMI[kIx] || ev.key.toLowerCase() === KONAMI[kIx] ? kIx + 1 : ev.key === KONAMI[0] ? 1 : 0;
    if (kIx === KONAMI.length) {
      kIx = 0;
      F.confetti(); setTimeout(F.confetti, 500); setTimeout(F.confetti, 1000);
      buddyMood("happy", 5000); say("You found the secret. Now back to homework.");
      document.body.classList.add("party"); setTimeout(() => document.body.classList.remove("party"), 3200);
      SFX.level();
    }
  });

  // ------------------------------------------------------------- cheer up
  // After a while on the Behaviour page, Sprout talks about the behaviour
  // events on screen, one at a time, smaller ones first. Each event only once.
  const CHEER_AFTER = 20;
  const SMALL = [
    (n) => `That's only ${n} point${n === 1 ? "" : "s"}. Honestly, it's nothing. Don't worry too much about it.`,
    (n) => `${n} point${n === 1 ? "" : "s"}? That's a tiny thing. Everyone gets one now and then.`,
    () => "Small stuff like this is forgotten fast. You should forget it too.",
  ];
  const BIG = [
    (n, when) => `${n} points stings, I know. But that was ${when}. It's in the past, and it's going to be okay.`,
    (n, when) => `That one was ${when}. It's done and behind you now. It'll be okay.`,
    (n, when) => `Bad days happen. That was ${when}, it's over, and you're going to be fine.`,
  ];
  st.cheered = st.cheered || {};
  let dwell = 0, cheerEl = null, cheerWait = 0;
  const cheerIx = { small: 0, big: 0 };
  const cheerKey = (e) => `${S.learnerId}:${e.id || M.dayKey(e.date) + e.types.join()}`;
  function visibleEvents() {
    const box = document.querySelector(".content");
    const events = (D().behaviour && !D().behaviour.error && D().behaviour.events) || [];
    if (!box || !events.length) return [];
    const view = box.getBoundingClientRect();
    return [...document.querySelectorAll(".event[data-ev]")]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const shown = Math.min(r.bottom, view.bottom) - Math.max(r.top, view.top);
        return r.height && shown / r.height >= 0.6;
      })
      .map((el) => ({ el, e: events[+el.dataset.ev], pts: +el.dataset.pts }))
      .filter((o) => o.e && !st.cheered[cheerKey(o.e)]);
  }
  function closeCheer() {
    if (!cheerEl) return;
    cheerEl.remove(); cheerEl = null;
    document.querySelectorAll(".event.cheer-on").forEach((el) => el.classList.remove("cheer-on"));
    cheerWait = 3;
  }
  function showCheer(o) {
    st.cheered[cheerKey(o.e)] = Date.now(); saveSt();
    const big = o.pts >= 3;
    const when = lc(relDay(o.e.date));
    const pool = big ? BIG : SMALL;
    const msg = pool[cheerIx[big ? "big" : "small"]++ % pool.length](o.pts, when === "today" || when === "yesterday" ? when : `on ${fmt.short(o.e.date)}`);
    o.el.classList.add("cheer-on");
    cheerEl = document.createElement("div");
    cheerEl.className = "cheer";
    cheerEl.setAttribute("role", "status");
    cheerEl.innerHTML = `<div class="cheer-buddy">${buddySvg(F.levelFor(F.xp()), "happy")}</div>
      <div class="cheer-body"><b>${esc(set().buddyName)}</b><p>${esc(msg)}</p>
        <button class="btn primary" data-cheer="ok">${big ? "Thanks" : "Okay"}</button></div>`;
    cheerEl.addEventListener("click", (ev) => { if (ev.target.closest("[data-cheer]")) closeCheer(); });
    document.body.appendChild(cheerEl);
    buddyMood("happy", 4000);
    SFX.pop();
  }
  setInterval(() => {
    const here = S.view === "app" && S.page === "behaviour" && !S.overlay && document.visibilityState === "visible";
    if (!here) { dwell = 0; if (cheerEl && S.page !== "behaviour") closeCheer(); return; }
    dwell++;
    if (cheerWait > 0) { cheerWait--; return; }
    if (cheerEl || dwell < CHEER_AFTER || document.querySelector(".ln-pop")) return;
    const list = visibleEvents();
    if (!list.length) return;
    const small = list.filter((o) => o.pts < 3);
    showCheer(small.length ? small[0] : list[0]);
  }, 1000);

  // -------------------------------------------------------------- actions
  Object.assign(actions, {
    qtick: (el) => quickTick(el),
    pick: () => spin(),
    "pick-open": (el) => openHomework(el.dataset.id),
    "club-in": (el) => clubIn(el),
    buddy: () => {
      const lines = buddyLines();
      say(lines[lineIx++ % lines.length]);
      buddyMood(currentMood() === "sleepy" ? "sleepy" : "happy", 1800);
      SFX.pop();
    },
    "levelup-close": () => { const back = S.overlay && S.overlay.back; S.overlay = back || null; render(); },
  });
  Object.assign(F.overlays, { pick: pickModal, levelup: levelModal });

  // Mood follows the clock (sleepy at night) without a full re-render.
  setInterval(() => { if (S.view === "app" && !mood) refreshBuddy(); }, 60000);

  return {
    buddy, tickBtn, pickBtn, clubExtras, settingsFields, readSettings, afterRender, sparks,
    buddySvg: (m) => buddySvg(F.levelFor(F.xp()), m), name: () => set().buddyName, sfx: (k) => SFX[k] && SFX[k](),
  };
})();
