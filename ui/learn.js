// Learn: short lessons with quizzes, matched to your homework by a small
// neural network (learn-nn.js + learn-model.js). Sprout offers a lesson when a
// homework matches one. Progress is stored on this device only.
"use strict";

const L = (() => {
  // ---------------------------------------------------------------- data
  const lessons = LESSONS.map(([id, subject, title, keys, cards, qs]) => ({
    id, subject, title, keys, cards, fam: LearnNN.family(subject),
    qs: qs.map(([q, right, w1, w2, why]) => ({ q, right, opts: [right, w1, w2], why })),
  }));
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const SUBJECT_ORDER = [...new Set(lessons.map((l) => l.subject))];

  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch { return d; } };
  const store = load("edl.learn", {});
  store.done = store.done || {}; store.offered = store.offered || {};
  const saveStore = () => { try { localStorage.setItem("edl.learn", JSON.stringify(store)); } catch { /* storage unavailable */ } };
  const today = () => M.dayKey(new Date());
  const doneCount = () => lessons.filter((l) => store.done[l.id]).length;

  // ------------------------------------------------------------- matching
  let model = null;
  const getModel = () => model || (model = LearnNN.loadModel(LEARN_MODEL));
  const cache = new Map();
  const plain = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").slice(0, 600);
  /** The lesson that best fits a homework, or null. Only lessons from the same subject family can match. */
  function match(hw) {
    const desc = hw.description ? plain(hw.description) : "";
    const key = `${hw.id}|${hw.subject}|${hw.activity}|${desc.length}`;
    if (cache.has(key)) return cache.get(key);
    let out = null;
    const fam = LearnNN.family(hw.subject);
    if (fam || !String(hw.subject || "").trim()) {
      const m = getModel();
      const p = LearnNN.predict(m, LearnNN.featurize(`${hw.activity} ${desc}`, hw.subject));
      let best = -1, famSum = p[0];
      for (let k = 1; k < p.length; k++) {
        const l = byId.get(m.labels[k]);
        if (!l || (fam && l.fam !== fam)) continue;
        famSum += p[k];
        if (best < 0 || p[k] > p[best]) best = k;
      }
      if (best > 0) {
        const share = p[best] / famSum;
        if (share >= 0.5 && p[best] >= (fam ? 0.12 : 0.6)) out = { lesson: byId.get(m.labels[best]), p: share };
      }
    }
    cache.set(key, out);
    return out;
  }
  function homeworkMatches() {
    const h = D().homework;
    if (!h || h.error) return [];
    const now = new Date();
    return h.current
      .filter((x) => !x.completed && M.diffDays(x.due, now) >= -7)
      .map((x) => ({ hw: x, m: match(x) }))
      .filter((o) => o.m)
      .sort((a, b) => a.hw.due - b.hw.due);
  }

  // --------------------------------------------------------------- player
  // Lessons are cards then questions. Daily review mixes questions from
  // finished lessons: each comes back after 1, 3, 7, 14 then 30 days if you
  // keep getting it right, and tomorrow if you get it wrong.
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const INTERVAL = [0, 1, 3, 7, 14, 30];
  store.srs = store.srs || {};
  const dayPlus = (n) => M.dayKey(M.addDays(new Date(), n));
  function reviewDue() {
    const t = today();
    return Object.entries(store.srs)
      .filter(([k, r]) => { const [lid, i] = k.split("#"); return r.due <= t && byId.has(lid) && !!byId.get(lid).qs[+i]; })
      .sort((a, b) => a[1].due.localeCompare(b[1].due) || a[1].box - b[1].box)
      .map(([k]) => k);
  }
  function nextReview() { return Object.values(store.srs).map((r) => r.due).sort()[0] || null; }
  function schedule(key, ok) {
    const r = store.srs[key] || { box: 0 };
    r.box = ok ? Math.min(5, r.box + 1) : 1;
    r.due = dayPlus(INTERVAL[r.box]);
    store.srs[key] = r;
  }
  const qStep = (lid, i) => ({ k: "q", lid, i, opts: shuffle(byId.get(lid).qs[i].opts) });
  const fresh0 = () => ({ pos: 0, answer: null, mistakes: 0, retried: {}, right: 0, combo: 0, finished: false, first: {} });
  function start(id, hwId) {
    const l = byId.get(id);
    if (!l) return;
    const steps = [...l.cards.map((_, i) => ({ k: "card", lid: id, i })), ...shuffle(l.qs.map((_, i) => i)).map((i) => qStep(id, i))];
    S.overlay = { type: "lesson", id, hwId: hwId || null, steps, ...fresh0() };
    render();
  }
  function startReview() {
    const due = reviewDue().slice(0, 10);
    if (!due.length) { toast("Nothing to review right now"); return; }
    const steps = shuffle(due).map((k) => { const [lid, i] = k.split("#"); return qStep(lid, +i); });
    S.overlay = { type: "lesson", review: true, id: null, steps, ...fresh0() };
    render();
  }
  const PRAISE = ["Nice!", "Correct!", "Spot on.", "You got it.", "Exactly.", "Great work."];
  function lessonModal(o) {
    const s = o.steps[Math.min(o.pos, o.steps.length - 1)];
    const sl = byId.get(s.lid), l = o.review ? null : byId.get(o.id);
    const c = subjectColor(sl.subject);
    const pct = o.finished ? 100 : (o.pos / o.steps.length) * 100;
    const fresh = o.shown !== o.pos + (o.finished ? "f" : "") ? "fresh" : "";
    o.shown = o.pos + (o.finished ? "f" : "");
    let body, foot;
    if (o.finished) {
      const keys = Object.keys(o.first), good = keys.filter((k) => o.first[k]).length;
      const acc = keys.length ? Math.round((good / keys.length) * 100) : 100;
      body = `<div class="ls-end">
          ${S.settings.buddy !== false ? `<div class="ls-buddy">${P.buddySvg("happy")}</div>` : ""}
          <h2>${o.review ? "Review done" : "Lesson complete"}</h2>
          <p class="muted">${o.review ? `${keys.length} question${keys.length === 1 ? "" : "s"} from ${new Set(o.steps.map((x) => x.lid)).size} lesson${new Set(o.steps.map((x) => x.lid)).size === 1 ? "" : "s"}` : esc(l.title)}</p>
          <div class="ls-stats">
            <div><b>${acc}%</b><span>First try</span></div>
            <div><b>+${o.xp || 0}</b><span>XP</span></div>
            ${o.review ? `<div><b>${reviewDue().length}</b><span>Still due</span></div>` : `<div><b>${(store.done[l.id] || {}).n || 1}×</b><span>Completed</span></div>`}
          </div>
          ${o.mistakes === 0 ? `<div class="chip good">Perfect, no mistakes</div>` : `<div class="faint" style="font-size:12.5px">The ones you missed come back tomorrow.</div>`}
        </div>`;
      const hw = o.hwId && findHomework(o.hwId);
      foot = hw ? `<button class="btn" data-act="close">Later</button><button class="btn primary" data-act="learn-to-hw" data-id="${esc(hw.id)}">Start the homework</button>`
        : o.review ? `<button class="btn primary" data-act="close">Done</button>`
        : `<button class="btn" data-act="learn-again">Practise again</button><button class="btn primary" data-act="close">Done</button>`;
    } else if (s.k === "card") {
      body = `<div class="ls-card ${fresh}">
          <div class="ls-eyebrow">Learn · ${s.i + 1} of ${sl.cards.length}</div>
          ${s.i === 0 ? `<h2>${esc(sl.title)}</h2>` : ""}
          <p class="ls-text selectable">${esc(sl.cards[s.i])}</p>
        </div>`;
      foot = `<span class="faint ls-hint">Enter to continue</span><button class="btn primary" data-act="learn-next">Continue</button>`;
    } else {
      const q = sl.qs[s.i], a = o.answer;
      body = `<div class="ls-q ${fresh}">
          <div class="ls-eyebrow">${o.review ? `Review · ${esc(sl.title)}` : "Question"}${o.combo >= 2 ? ` <span class="chip good ls-combo">${o.combo} in a row</span>` : ""}</div>
          <h2 class="selectable">${esc(q.q)}</h2>
          <div class="ls-opts">${s.opts.map((t, i) => {
            const cls = !a ? "" : t === q.right ? "right" : t === a.choice ? "wrong" : "dim";
            return `<button class="ls-opt ${cls}" data-act="learn-pick" data-i="${i}" ${a ? "disabled" : ""}><kbd>${i + 1}</kbd><span>${esc(t)}</span></button>`;
          }).join("")}</div>
        </div>`;
      foot = !a ? `<span class="faint ls-hint">Press 1, 2 or 3</span>`
        : `<div class="ls-verdict ${a.ok ? "ok" : "no"}"><b>${a.ok ? esc(PRAISE[(o.right + o.pos) % PRAISE.length]) : "Not quite."}</b><span>${a.ok ? "" : `Answer: ${esc(q.right)}. `}${esc(q.why)}</span></div>
           <button class="btn primary" data-act="learn-next">Continue</button>`;
    }
    return `<div class="scrim"></div>
      <div class="modal lesson ${o.answer ? (o.answer.ok ? "is-ok" : "is-no") : ""}" role="dialog" style="--c:${c}">
        <div class="ls-top">
          <button class="icon-btn" data-act="close" title="Quit (Esc)">${icon("close")}</button>
          <div class="ls-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
          <span class="ls-subj">${o.review ? "Review" : esc(sl.subject)}</span>
        </div>
        <div class="body">${body}</div>
        <footer>${foot}</footer>
      </div>`;
  }
  function pick(i) {
    const o = S.overlay;
    if (!o || o.type !== "lesson" || o.answer || o.finished) return;
    const s = o.steps[o.pos];
    if (s.k !== "q") return;
    const sl = byId.get(s.lid), q = sl.qs[s.i];
    const choice = s.opts[i];
    if (choice === undefined) return;
    const ok = choice === q.right, key = `${s.lid}#${s.i}`;
    if (!(key in o.first)) o.first[key] = ok;
    o.answer = { choice, ok };
    if (ok) {
      o.right++; o.combo++;
      P.sfx("tick");
      const btn = document.querySelector(`.ls-opt[data-i="${i}"]`);
      if (btn) { const r = btn.getBoundingClientRect(); P.sparks(r.left + 28, r.top + r.height / 2, [subjectColor(sl.subject), "var(--good)"], 14); }
    } else {
      o.combo = 0; o.mistakes++;
      P.sfx("untick");
      // Wrong answers come back once at the end, like Duolingo.
      if (!o.retried[key]) { o.retried[key] = 1; o.steps.push(qStep(s.lid, s.i)); }
    }
    render();
  }
  function next() {
    const o = S.overlay;
    if (!o || o.type !== "lesson" || o.finished) return;
    const s = o.steps[o.pos];
    if (s.k === "q" && !o.answer) return;
    o.answer = null;
    o.pos++;
    if (o.pos >= o.steps.length) finish(o);
    render();
  }
  function finish(o) {
    o.finished = true;
    let xp = 0;
    if (o.review) {
      for (const [key, ok] of Object.entries(o.first)) schedule(key, ok);
      xp = F.award(`review:${today()}`, 10, "learn");
    } else {
      const l = byId.get(o.id);
      const rec = (store.done[l.id] = store.done[l.id] || { n: 0, best: 0 });
      const first = !rec.n;
      rec.n++; rec.last = today();
      const keys = Object.keys(o.first);
      rec.best = Math.max(rec.best, Math.round((keys.filter((k) => o.first[k]).length / Math.max(1, keys.length)) * 100));
      for (const [key, ok] of Object.entries(o.first)) {
        if (store.srs[key]) schedule(key, ok);
        else store.srs[key] = { box: ok ? 2 : 1, due: dayPlus(ok ? 3 : 1) };
      }
      xp = F.award(`learn:${l.id}`, 15, "learn");
      if (o.mistakes === 0) xp += F.award(`learn-perfect:${l.id}`, 5);
      if (!first) xp += F.award(`learn:${l.id}:${today()}`, 3, "learn");
    }
    saveStore();
    o.xp = xp;
    P.sfx("land");
    if (!F.reducedMotion()) setTimeout(() => F.confetti(), 150);
  }

  // ---------------------------------------------------------------- page
  function node(l, i) {
    const rec = store.done[l.id];
    return `<button class="ln ${rec ? "done" : ""}" data-act="learn-start" data-id="${esc(l.id)}" title="${esc(l.title)}${rec ? ` · done ${rec.n}×, best ${rec.best}%` : ""}" style="--i:${i}">
      <span class="ln-dot">${rec ? icon("tick") : `<b>${i + 1}</b>`}${rec && rec.n > 1 ? `<em>${Math.min(rec.n, 9)}</em>` : ""}</span>
      <span class="ln-label">${esc(l.title)}</span>
    </button>`;
  }
  function page() {
    const q = (S.learnQ || "").trim().toLowerCase();
    const list = q ? lessons.filter((l) => `${l.title} ${l.subject} ${l.keys.join(" ")}`.toLowerCase().includes(q)) : lessons;
    const matches = homeworkMatches();
    const n = doneCount();
    const head = `<div class="card ln-head">
        <div class="ln-ring">${(() => { const r = 26, cc = 2 * Math.PI * r, pc = n / lessons.length; return `<svg class="ring big" viewBox="0 0 64 64"><circle class="ring-bg" cx="32" cy="32" r="${r}"/><circle class="ring-fg" cx="32" cy="32" r="${r}" stroke-dasharray="${cc.toFixed(1)}" stroke-dashoffset="${(cc * (1 - pc)).toFixed(1)}"/></svg>`; })()}<b>${n}</b></div>
        <div><b>${n} of ${lessons.length} lessons done</b><div class="sub">Short lessons with a quick quiz. ${esc(P.name())} suggests one when your homework matches a topic, and questions come back for review so you don't forget them.</div></div>
        ${(() => { const due = reviewDue().length, nx = nextReview(); return due ? `<button class="btn primary ln-review" data-act="learn-review">${icon("refresh", "sm")} Review ${due} question${due === 1 ? "" : "s"}</button>` : nx ? `<span class="chip good ln-review" title="Next review ${esc(lc(relDay(M.parseDate(nx))))}">${icon("tick", "sm")} Reviews done</span>` : ""; })()}
        <div class="search ln-search">${icon("search", "sm")}<input id="learnq" placeholder="Search topics" value="${esc(S.learnQ || "")}" /></div>
      </div>`;
    const sugg = matches.length && !q ? `<div class="section-title">For your homework</div>
      <div class="ln-sugg">${matches.slice(0, 6).map(({ hw, m }) => `
        <div class="card card-row" style="--c:${subjectColor(hw.subject)}">
          <span class="ln-mini" style="background:var(--c)"></span>
          <div style="min-width:0;flex:1"><b>${esc(m.lesson.title)}</b><div class="sub">For ${esc(hw.subject)}: ${esc(hw.activity)} · due ${esc(lc(relDay(hw.due)))}</div></div>
          <div class="end">${store.done[m.lesson.id] ? `<span class="chip good">Done</span>` : ""}<button class="btn primary" data-act="learn-start" data-id="${esc(m.lesson.id)}" data-hw="${esc(hw.id)}">${store.done[m.lesson.id] ? "Again" : "Start"}</button></div>
        </div>`).join("")}</div>` : "";
    const units = SUBJECT_ORDER.map((subj) => {
      const ls = list.filter((l) => l.subject === subj);
      if (!ls.length) return "";
      const d = ls.filter((l) => store.done[l.id]).length;
      return `<div class="card ln-unit" style="--c:${subjectColor(subj)}">
        <div class="ln-unit-head"><b>${esc(subj)}</b><span class="faint">${d} / ${ls.length}</span><span class="ln-unit-bar"><i style="width:${((d / ls.length) * 100).toFixed(0)}%"></i></span></div>
        <div class="ln-path">${ls.map((l, i) => node(l, i)).join("")}</div>
      </div>`;
    }).join("");
    return head + sugg + `<div class="section-title">All topics</div>` + (units || `<div class="card">${empty("search", "No topics match your search")}</div>`);
  }

  // --------------------------------------------------------- drawer + pop-up
  function drawerHint(h) {
    if (h.completed) return "";
    const m = match(h);
    if (!m) return "";
    const done = store.done[m.lesson.id];
    return `<div class="ln-drawer" style="--c:${subjectColor(m.lesson.subject)}">
      <div class="ln-drawer-buddy">${P.buddySvg("calm")}</div>
      <div style="flex:1;min-width:0"><b>Learn it first: ${esc(m.lesson.title)}</b><div class="sub">${m.lesson.cards.length} short cards and ${m.lesson.qs.length} questions, about 2 minutes${done ? " · you've done this one" : ""}</div></div>
      <button class="btn ${done ? "" : "primary"}" data-act="learn-start" data-id="${esc(m.lesson.id)}" data-hw="${esc(h.id)}">${done ? "Again" : "Start"}</button>
    </div>`;
  }

  let popEl = null, popTimer = null, lastPop = 0;
  const hwKey = (hw) => `${S.learnerId}:${hw.id}`;
  function closePop(mark) {
    if (popEl) { if (mark) { store.offered[popEl.dataset.key] = Date.now(); saveStore(); } popEl.remove(); popEl = null; }
  }
  function candidate() {
    return homeworkMatches().find(({ hw, m }) => !store.offered[hwKey(hw)] && !store.done[m.lesson.id]);
  }
  function afterRender() {
    if (S.view !== "app") { closePop(false); return; }
    if (popEl || popTimer || S.overlay || S.page === "behaviour" || Date.now() - lastPop < 10 * 60000) return;
    if (!candidate()) return;
    popTimer = setTimeout(() => {
      popTimer = null;
      if (popEl || S.overlay || S.view !== "app" || S.page === "behaviour") return;
      const c = candidate();
      if (!c) return;
      lastPop = Date.now();
      const { hw, m } = c;
      popEl = document.createElement("div");
      popEl.className = "ln-pop";
      popEl.dataset.key = hwKey(hw);
      popEl.setAttribute("role", "dialog");
      popEl.style.setProperty("--c", subjectColor(hw.subject));
      popEl.innerHTML = `<div class="ln-pop-buddy">${P.buddySvg("happy")}</div>
        <div class="ln-pop-body">
          <b>${esc(P.name())}</b>
          <p>Your ${esc(hw.subject)} homework "${esc(hw.activity)}" is about <b>${esc(m.lesson.title)}</b>. Want a 2-minute lesson before you start?</p>
          <div class="ln-pop-btns"><button class="btn primary" data-pop="go">Teach me</button><button class="btn" data-pop="no">Not now</button></div>
        </div>
        <button class="icon-btn ln-pop-x" data-pop="no" title="Close">${icon("close", "sm")}</button>`;
      popEl.addEventListener("click", (ev) => {
        const b = ev.target.closest("[data-pop]");
        if (!b) return;
        const go = b.dataset.pop === "go";
        closePop(true);
        if (go) start(m.lesson.id, hw.id);
      });
      document.body.appendChild(popEl);
      P.sfx("pop");
    }, 2500);
  }

  // ------------------------------------------------------------- wiring
  Object.assign(actions, {
    "learn-start": (el) => { closePop(true); start(el.dataset.id, el.dataset.hw); },
    "learn-pick": (el) => pick(+el.dataset.i),
    "learn-next": () => next(),
    "learn-again": () => { const o = S.overlay; if (o) start(o.id, o.hwId); },
    "learn-review": () => { closePop(true); startReview(); },
    "learn-to-hw": (el) => openHomework(el.dataset.id),
  });
  F.overlays.lesson = lessonModal;
  document.addEventListener("keydown", (ev) => {
    const o = S.overlay;
    if (!o || o.type !== "lesson" || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (/^[1-3]$/.test(ev.key)) { ev.preventDefault(); pick(+ev.key - 1); }
    else if (ev.key === "Enter") { ev.preventDefault(); next(); }
  });
  document.addEventListener("input", (ev) => {
    if (ev.target.id === "learnq") { S.learnQ = ev.target.value; render(); }
  });

  return { page, drawerHint, afterRender, match, count: lessons.length, doneCount, reviewDueCount: () => reviewDue().length };
})();
