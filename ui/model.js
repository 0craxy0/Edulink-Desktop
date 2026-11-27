// Parsers for Edulink responses. A port of models.py from
// https://github.com/carpet/edulink, extended to keep the details a
// learner wants to see (comments, types, staff, descriptions).
// Edulink is UK-only and returns naive local times; we treat them as local.
"use strict";

const M = (() => {
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const str = (v) => (v === null || v === undefined ? "" : String(v));
  const int = (v) => {
    if (typeof v === "boolean") return 0;
    if (typeof v === "number") return Number.isInteger(v) ? v : Math.round(v);
    if (typeof v === "string" && /^\s*-?\d+\s*$/.test(v)) return parseInt(v, 10);
    return 0;
  };

  /** "YYYY-MM-DD", "YYYY-MM-DD HH:MM[:SS]" or "DD/MM/YYYY" → local Date. */
  function parseDate(v) {
    if (typeof v !== "string" || !v) return null;
    let m = v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    m = v.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    return null;
  }
  const dayKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mondayOf = (d) => addDays(startOfDay(d), -((d.getDay() + 6) % 7));
  const withTime = (day, hhmm) => {
    const m = typeof hhmm === "string" && hhmm.match(/^(\d{1,2}):(\d{2})/);
    return m ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), +m[1], +m[2]) : null;
  };
  const diffDays = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / 86400000);

  /** Academic year starts 1st September in England. */
  function academicYearStart(today, startMonth = 9) {
    const y = today.getMonth() + 1 >= startMonth ? today.getFullYear() : today.getFullYear() - 1;
    return new Date(y, startMonth - 1, 1);
  }

  // ------------------------------------------------------------ timetable
  function parseTimetable(result) {
    const days = new Map();
    for (const week of arr(result.weeks)) {
      const weekLetter = cycleLetter(str(week.name));
      for (const raw of arr(week.days)) {
        const date = parseDate(raw.date);
        if (!date) continue;
        const periods = new Map(arr(raw.periods).map((p) => [str(p.id), p]));
        const lessons = [];
        for (const l of arr(raw.lessons)) {
          const p = periods.get(str(l.period_id));
          if (!p) continue;
          const start = withTime(date, p.start_time);
          const end = withTime(date, p.end_time);
          if (!start || !end) continue;
          const name = str(p.name);
          const group = obj(l.teaching_group);
          // Registration / form time: ":Reg" periods, or schools that call the
          // period "F"/"Form"/"Tutor", or a lesson named "Form Time: ...".
          const label = name.includes(":") ? name.split(":").pop() : name;
          const subj = str(group.subject) || str(group.name);
          const isReg = isRegistrationName(label) || /^(form time|form tutor|tutor time|registration)\b/i.test(subj);
          lessons.push({
            periodId: str(p.id),
            period: name.includes(":") ? name.split(":").slice(1).join(":") : name,
            start, end,
            subject: str(group.subject) || str(group.name),
            group: str(group.name),
            room: str(obj(l.room).name) || null,
            teacher: str(l.teachers) || null,
            isRegistration: isReg,
          });
        }
        lessons.sort((a, b) => a.start - b.start);
        // Every period of the day, including empty ones, for the grid.
        const slots = arr(raw.periods)
          .map((p) => ({ id: str(p.id), name: str(p.name), label: str(p.name).split(":").pop(), start: withTime(date, p.start_time), end: withTime(date, p.end_time) }))
          .filter((p) => p.start && p.end)
          .sort((a, b) => a.start - b.start);
        days.set(dayKey(date), {
          date, name: str(raw.name), cycleWeek: cycleLetter(str(raw.name)) || weekLetter, lessons, slots,
          get teaching() { return this.lessons.filter((l) => !l.isRegistration); },
          get start() { return this.lessons.length ? this.lessons[0].start : null; },
          get end() { return this.lessons.length ? new Date(Math.max(...this.lessons.map((l) => l.end))) : null; },
        });
      }
    }
    return days;
  }

  /** Week letter from names like "AMon", "MonB", "Mon A", "Week A", "Mon1", "Week 2". */
  function cycleLetter(name) {
    const n = name.trim();
    const DAY = "(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*";
    let m = n.match(new RegExp(`^([A-Z])${DAY}$`)) || n.match(new RegExp(`^${DAY}\\s*([A-Z])$`)) || n.match(/^Week\s+([A-Z])\b/i);
    if (m) return m[1].toUpperCase();
    m = n.match(new RegExp(`^([1-9])${DAY}$`)) || n.match(new RegExp(`^${DAY}\\s*([1-9])$`)) || n.match(/^Week\s+([1-9])$/i);
    if (m) return String.fromCharCode(64 + +m[1]); // 1 → A, 2 → B
    return null;
  }

  /** Period labels that mean registration rather than a lesson. */
  function isRegistrationName(label) {
    return /^(reg|registration|f|form|tutor|tut)$/i.test(String(label || "").trim());
  }

  function currentState(days, now) {
    const today = days.get(dayKey(now));
    if (!today || !today.start || now < today.start || now >= today.end) return { label: "Not in school", lesson: null, day: today || null };
    for (const l of today.lessons) {
      if (l.start <= now && now < l.end) return { label: l.isRegistration ? "Registration" : l.subject, lesson: l, day: today };
    }
    return { label: "Break", lesson: null, day: today };
  }

  function nextLesson(days, now) {
    const keys = [...days.keys()].filter((k) => k >= dayKey(now)).sort();
    for (const k of keys) for (const l of days.get(k).teaching) if (l.start > now) return l;
    return null;
  }

  /** Today if school has not finished yet, otherwise the next school day. */
  function currentDay(days, now) {
    const t = days.get(dayKey(now));
    if (t && t.end && now < t.end) return t;
    const k = [...days.keys()].filter((x) => x > dayKey(now)).sort()[0];
    return k ? days.get(k) : null;
  }

  function parseKitRules(text) {
    const rules = [];
    for (const line of String(text || "").split(/\r?\n/)) {
      if (!line.trim()) continue;
      const i = line.indexOf("=");
      if (i < 0) continue;
      const kw = line.slice(0, i).trim();
      let rest = line.slice(i + 1).trim();
      if (!kw || !rest) continue;
      // Rotating kit: "PE = Football kit | Basketball kit @ 2026-11-16"
      // cycles through the items one week at a time, with the first item
      // in the week containing the @ date.
      let anchor = null;
      const at = rest.match(/@\s*(\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{4})\s*$/);
      if (at) {
        const d = at[1].includes("/") ? parseDate(at[1].split("/").map((x) => x.padStart(2, "0")).join("/")) : parseDate(at[1]);
        if (d) anchor = mondayOf(d);
        rest = rest.slice(0, at.index).trim();
      }
      // Week-letter kit: "PE = Football @ A | Basketball @ B" follows Edulink's A/B weeks.
      const parts = rest.split("|").map((x) => x.trim()).filter(Boolean);
      const byWeek = {};
      const items = parts.map((x) => {
        const w = x.match(/^(.*?)\s*@\s*([A-Za-z])$/);
        if (!w) return x;
        byWeek[w[2].toUpperCase()] = w[1].trim();
        return w[1].trim();
      });
      if (!items.length) continue;
      const quote = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      // Schools name PE many ways ("Other Physical Subject", "Games: Year 07"),
      // so a "PE" keyword also matches those.
      const words = /^p\.?e\.?$/i.test(kw) ? ["PE", "P.E.", "Physical", "Games"] : [kw];
      const alt = words.map(quote).join("|");
      rules.push([new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alt})(?![\\p{L}\\p{N}_])`, "iu"), items, anchor, Object.keys(byWeek).length ? byWeek : null]);
    }
    return rules;
  }
  /** Items needed for a day's lessons, in lesson order, without repeats. */
  function kitFor(lessons, rules, day, cycleWeek) {
    const items = [];
    for (const l of lessons) {
      const when = day || l.start;
      for (const [re, choices, anchor, byWeek] of rules) {
        // Match the subject or the teaching group ("Games: Year 07: 7RB2/Ga").
        if (!re.test(l.subject) && !re.test(l.group || "")) continue;
        let item = choices[0];
        if (byWeek) {
          // Follow Edulink's week letter; skip the rule if this week has no item.
          if (cycleWeek) { item = byWeek[cycleWeek]; if (!item) break; }
        } else if (choices.length > 1) {
          const base = anchor || mondayOf(new Date(2026, 8, 7));
          const weeks = Math.round((mondayOf(when) - base) / (7 * 86400000));
          item = choices[((weeks % choices.length) + choices.length) % choices.length];
        }
        if (!items.includes(item)) items.push(item);
        break; // first matching rule wins, so "PE" and "Physical Education" don't double up
      }
    }
    return items;
  }

  // ------------------------------------------------------------- homework
  function hw(raw) {
    const due = parseDate(raw.due_date);
    if (raw.id === undefined || raw.id === null || !due) return null;
    return {
      id: str(raw.id),
      subject: str(raw.subject) || "General",
      activity: str(raw.activity),
      due,
      setOn: parseDate(raw.available_date),
      setBy: str(raw.set_by),
      status: str(raw.status),
      completed: raw.completed === true,
      source: str(raw.source) || "EduLink",
      dueText: str(raw.due_text),
      attachments: arr(raw.attachments).map((a) => ({ name: str(a.filename), size: int(a.filesize), mime: str(a.mime_type) })),
    };
  }
  function parseHomework(result) {
    const data = obj(result.homework);
    return {
      current: arr(data.current).map(hw).filter(Boolean).sort((a, b) => a.due - b.due),
      past: arr(data.past).map(hw).filter(Boolean).sort((a, b) => b.due - a.due),
    };
  }

  // ------------------------------------------------------------- catering
  function parseCatering(result) {
    const tx = [];
    for (const raw of arr(result.transactions)) {
      const when = parseDate(raw.date);
      if (!when) continue;
      const items = arr(raw.items)
        .filter((i) => typeof i.price === "number")
        .map((i) => ({ name: str(i.item).trim(), price: i.price }));
      const total = Math.round(items.reduce((s, i) => s + i.price, 0) * 100) / 100;
      tx.push({ when, items, total, isTopUp: items.some((i) => i.name === "PC Revaluer") || total > 0 });
    }
    tx.sort((a, b) => b.when - a.when);
    const b = result.balance;
    return { balance: typeof b === "number" ? b : (typeof b === "string" && b.trim() !== "" && !isNaN(+b) ? +b : null), transactions: tx };
  }
  const spentSince = (cat, since) =>
    Math.round(-cat.transactions.filter((t) => !t.isTopUp && t.when >= since).reduce((s, t) => s + t.total, 0) * 100) / 100;

  // ------------------------------------------------- achievement/behaviour
  function staffMap(result) {
    const m = new Map();
    for (const e of arr(result.employees)) m.set(str(e.id), [e.title, e.forename, e.surname].filter(Boolean).join(" "));
    return m;
  }
  function typeMap(list) {
    const m = new Map();
    for (const t of arr(list)) m.set(str(t.id), str(t.description || t.name || t.code));
    return m;
  }
  function records(list, result, types, activities) {
    const staff = staffMap(result);
    return arr(list)
      .map((r) => {
        const date = parseDate(r.date);
        if (!date) return null;
        const typeIds = Array.isArray(r.type_ids) ? r.type_ids.map(str) : [];
        return {
          id: str(r.id),
          date,
          points: int(r.points),
          types: typeIds.map((id) => types.get(id)).filter(Boolean),
          activity: activities.get(str(r.activity_id)) || "",
          comments: str(r.comments).trim(),
          lesson: str(r.lesson_information),
          staff: staff.get(str(obj(r.recorded).employee_id)) || "",
          status: str(r.status),
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.date - a.date);
  }
  function parseAchievement(result, lookups = {}) {
    return records(result.achievement, result, typeMap(lookups.achievement_types), typeMap(lookups.activity_types));
  }
  function parseBehaviour(result, lookups = {}) {
    return {
      events: records(result.behaviour, result, typeMap(lookups.behaviour_types), typeMap(lookups.behaviour_activity_types || lookups.activity_types)),
      detentions: arr(result.detentions).map((d) => ({
        date: parseDate(d.date || d.start_time),
        description: str(d.description || d.type || "Detention"),
        attended: str(d.attended),
        location: str(d.location),
        start: str(d.start_time),
        end: str(d.end_time),
      })),
    };
  }

  // ----------------------------------------------------------- attendance
  function parseAttendance(result) {
    return arr(result.statutory)
      .map((m) => {
        const v = obj(m.values);
        return {
          month: str(m.month),
          present: int(v.present),
          absent: int(v.absent),
          unauthorised: int(v.unauthorised),
          late: int(v.late),
          exceptions: arr(m.exceptions)
            .map((e) => ({ date: parseDate(e.date), type: str(e.type), description: str(e.description), period: str(e.period) }))
            .filter((e) => e.date)
            .sort((a, b) => b.date - a.date),
        };
      })
      .sort((a, b) => (a.month < b.month ? 1 : -1));
  }

  // ---------------------------------------------------------------- clubs
  function parseClubs(result) {
    return arr(result.clubs)
      .filter((c) => c.deleted !== true && str(c.name).trim())
      .map((c) => ({
        id: str(c.id),
        name: str(c.name).trim(),
        description: str(c.description).trim(),
        location: str(c.location).trim(),
        next: parseDate(c.next_session),
        capacity: obj(c.capacity),
      }))
      .sort((a, b) => (a.next || Infinity) - (b.next || Infinity));
  }

  function parseStatus(result) {
    return {
      messages: int(result.new_messages),
      forms: int(result.new_forms),
      noticeboard: int(obj(result.noticeboard).new_items),
    };
  }

  /** Edulink homework descriptions are HTML: keep a small safe subset. */
  function sanitizeHtml(html) {
    const allowed = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "A", "H1", "H2", "H3", "H4", "H5", "H6", "SPAN", "DIV", "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "BLOCKQUOTE", "PRE", "CODE", "HR"]);
    const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
    const out = document.createElement("div");
    const walk = (src, dst) => {
      for (const n of src.childNodes) {
        if (n.nodeType === 3) dst.appendChild(document.createTextNode(n.textContent));
        else if (n.nodeType === 1) {
          if (!allowed.has(n.tagName)) { walk(n, dst); continue; }
          const el = document.createElement(n.tagName);
          if (n.tagName === "A") {
            const href = n.getAttribute("href") || "";
            if (/^https?:\/\//i.test(href)) { el.dataset.href = href; el.href = "#"; el.className = "ext"; }
          }
          walk(n, el);
          dst.appendChild(el);
        }
      }
    };
    walk(doc.body.firstChild, out);
    return out;
  }

  return {
    parseDate, dayKey, startOfDay, addDays, mondayOf, diffDays, academicYearStart,
    parseTimetable, isRegistrationName, currentState, nextLesson, currentDay, parseKitRules, kitFor,
    parseHomework, parseCatering, spentSince, parseAchievement, parseBehaviour,
    parseAttendance, parseClubs, parseStatus, sanitizeHtml,
  };
})();
