// Demo backend used only when the UI runs outside Tauri. It returns data in
// the same shapes as Edulink (based on the fixtures in carpet/edulink/tests),
// with dates generated around today so every screen has something to show.
"use strict";

window.MockBackend = (() => {
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dt = (d, h = 0, m = 0) => `${ymd(d)} ${pad(h)}:${pad(m)}:00`;
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monday = add(today, -((today.getDay() + 6) % 7));
  const wait = (v) => new Promise((r) => setTimeout(() => r(JSON.parse(JSON.stringify(v))), 120 + Math.random() * 200));
  const fail = (kind, message) => new Promise((_, j) => setTimeout(() => j({ kind, message }), 300));

  const learners = [
    { id: "7001", forename: "Alex", surname: "Example", year: 10 },
    { id: "7002", forename: "Sam", surname: "Example", year: 8 },
  ];
  const periods = [
    ["Reg", "08:40", "09:00"], ["1", "09:00", "10:00"], ["2", "10:00", "11:00"],
    ["3", "11:20", "12:20"], ["4", "13:10", "14:10"], ["5", "14:10", "15:10"],
  ];
  const plans = {
    "7001": [
      ["English", "Physics", "Chemistry", "Religious Education", "History"],
      ["Mathematics", "Computer Science", "Computer Science", "Geography", "Physical Education"],
      ["English", "Mathematics", "Biology", "Art & Design", "Art & Design"],
      ["Physics", "History", "Mathematics", "English", "French"],
      ["Chemistry", "Geography", "Physical Education", "Mathematics", "Biology"],
    ],
    "7002": [
      ["Computer Science", "English", "Physical Education", "Mathematics", "Chemistry"],
      ["Food Technology", "Food Technology", "Mathematics", "History", "Music"],
      ["English", "Geography", "Physics", "Mathematics", "Drama"],
      ["Biology", "English", "French", "Art & Design", "Mathematics"],
      ["Mathematics", "Physical Education", "Computer Science", "English", "Geography"],
    ],
  };
  const code = { English: "En", Mathematics: "Ma", Physics: "Ph", Chemistry: "Ch", Biology: "Bi", History: "Hi", Geography: "Gg", "Computer Science": "Cs", "Physical Education": "Pe", "Religious Education": "Re", "Art & Design": "Ar", French: "Fr", Music: "Mu", Drama: "Dr", "Food Technology": "Ft" };
  const teacher = { English: "Ms Patel", Mathematics: "Mr Okafor", Physics: "Dr Hughes", Chemistry: "Dr Hughes", Biology: "Mrs Lin", History: "Mr Byrne", Geography: "Miss Reid", "Computer Science": "Mr Novak", "Physical Education": "Mr Grant", "Religious Education": "Mrs Shah", "Art & Design": "Ms Ito", French: "Mme Durand", Music: "Mr Cole", Drama: "Ms Avery", "Food Technology": "Mrs Moss" };
  const room = { English: "E4", Mathematics: "M2", Physics: "S3", Chemistry: "S1", Biology: "S2", History: "H1", Geography: "H3", "Computer Science": "C12", "Physical Education": "Sports Hall", "Religious Education": "H2", "Art & Design": "A1", French: "L2", Music: "Mu1", Drama: "Studio", "Food Technology": "T4" };

  function timetable(learnerId, from) {
    const start = add(from, -((from.getDay() + 6) % 7));
    const weeks = [];
    for (let w = 0; w < 4; w++) {
      const wk = add(start, w * 7);
      const letter = (Math.floor((wk - new Date(2026, 8, 7)) / 604800000) % 2 + 2) % 2 ? "B" : "A";
      const days = [];
      for (let d = 0; d < 5; d++) {
        const date = add(wk, d);
        const dn = letter + ["Mon", "Tue", "Wed", "Thu", "Fri"][d];
        const plan = plans[learnerId][(d + (letter === "B" ? 2 : 0)) % 5];
        const ps = periods.map(([n, s, e], i) => ({ id: `${dn}${i}`, name: `${dn}:${n}`, start_time: s, end_time: e }));
        const lessons = ps.map((p, i) => {
          if (i === 0) return { period_id: p.id, teachers: "Mr Ward", teaching_group: { name: "10W", subject: "10W" }, room: { name: "F7" } };
          const subj = plan[i - 1];
          return { period_id: p.id, teachers: teacher[subj], teaching_group: { name: `10X/${code[subj]}${1 + (i % 2)}`, subject: subj }, room: { name: room[subj] } };
        });
        days.push({ cycle_day_id: String(90 + d), date: ymd(date), name: dn, lessons, periods: ps });
      }
      weeks.push({ name: `Week commencing ${ymd(wk)}`, days });
    }
    return { success: true, weeks };
  }

  const hwList = {
    "7001": [
      [2, "English", "Pastoral survey - last chance!", "Ms Patel"],
      [4, "English", "Fun Friday – Jekyll and Hyde chapter 5 response", "Ms Patel"],
      [4, "English", "Homework booklet Task 7", "Ms Patel"],
      [4, "Mathematics", "Sparx – weekly XP target", "Mr Okafor"],
      [7, "Physics", "Specific heat capacity questions", "Dr Hughes"],
      [9, "History", "Source analysis: the Treaty of Versailles", "Mr Byrne"],
    ],
    "7002": [
      [0, "Computer Science", "Mission Encodable – Programming", "Mr Novak"],
      [0, "Computer Science", "Teams – Primary Memory Worksheet", "Mr Novak"],
      [1, "Mathematics", "Maths written homework", "Mr Okafor"],
      [1, "Geography", "Extra time – volcano case study", "Miss Reid"],
      [2, "Physics", "Science homework questions", "Dr Hughes"],
      [3, "English", "Pastoral survey - last chance!", "Ms Patel"],
    ],
  };
  function homework(id) {
    const current = hwList[id].map(([d, s, a, by], i) => ({
      id: `${id}-${i}`, activity: a, subject: s, due_date: ymd(add(today, d)), available_date: dt(add(today, d - 7)),
      completed: i === 1 && id === "7001", set_by: by, source: "EduLink", status: i === 1 && id === "7001" ? "Submitted" : "Not submitted",
      attachments: i === 0 ? [{ id: "a", filename: "worksheet.pdf", filesize: 182044, mime_type: "application/pdf" }] : [],
    }));
    const past = [3, 6, 8, 12, 15].map((d, i) => ({
      id: `${id}-p${i}`, activity: ["Algebra recap", "Poetry comparison", "Electricity worksheet", "Revision mind map", "Vocab test prep"][i],
      subject: ["Mathematics", "English", "Physics", "History", "French"][i], due_date: ymd(add(today, -d)), available_date: dt(add(today, -d - 7)),
      completed: i !== 2, set_by: "Staff", source: "EduLink", status: i !== 2 ? "Submitted" : "Not submitted", attachments: [],
    }));
    return { success: true, homework: { current, past } };
  }

  const catering = (id) => ({
    success: true,
    balance: id === "7001" ? 11 : 13.5,
    transactions: [
      { date: dt(add(today, -0), 12, 31), items: [{ item: "DISH OF DAY ", price: -2.4 }, { item: "FLAVOURED WATER ", price: -1 }] },
      { date: dt(add(today, -1), 10, 52), items: [{ item: "TOAST", price: -0.6 }] },
      { date: dt(add(today, -1), 12, 34), items: [{ item: "PIZZA SLICE ", price: -1.8 }, { item: "FLAVOURED WATER ", price: -1 }] },
      { date: dt(add(today, -2), 8, 0), items: [{ item: "PC Revaluer", price: 15 }] },
      { date: dt(add(today, -3), 12, 30), items: [{ item: "PASTA ", price: -2.2 }, { item: "COOKIE", price: -0.8 }] },
      { date: dt(add(today, -6), 12, 28), items: [{ item: "JACKET POTATO", price: -2.3 }] },
    ],
  });

  const employees = [{ id: "301", title: "Ms", forename: "A", surname: "Patel" }, { id: "302", title: "Mr", forename: "J", surname: "Novak" }, { id: "303", title: "Dr", forename: "R", surname: "Hughes" }];
  const achievement = () => ({
    success: true, employees,
    achievement: [
      [1, "1", "301", 3, "Excellent analysis of Mr Hyde's character.", "10X/En1"],
      [4, "2", "302", 5, "Outstanding Python project – went beyond the brief.", "10X/Cs1"],
      [8, "1", "303", 2, "Great effort in the practical.", "10X/Ph2"],
      [15, "3", "301", 5, "Represented the school at the debate competition.", ""],
      [22, "1", "302", 2, "", "10X/Cs2"],
      [30, "4", "303", 3, "100% attendance for the half term.", ""],
      [41, "1", "301", 2, "Homework of a very high standard.", "10X/En1"],
      [55, "2", "302", 3, "Helped peers debug their code.", "10X/Cs1"],
      [70, "1", "303", 2, "", "10X/Ph2"],
    ].map(([ago, t, e, p, c, l], i) => ({ id: String(10 + i), type_ids: [t], activity_id: "1", date: ymd(add(today, -ago)), recorded: { employee_id: e }, comments: c, points: p, lesson_information: l || null })),
  });
  const behaviour = () => ({
    success: true, employees, detentions: [],
    behaviour: [
      [12, "5", "302", "Mobile phone out during lesson.", "10X/Cs2"],
      [34, "6", "301", "Homework not handed in.", "10X/En1"],
    ].map(([ago, t, e, c, l], i) => ({ id: String(20 + i), type_ids: [t], activity_id: "2", date: ymd(add(today, -ago)), recorded: { employee_id: e }, comments: c, points: -1, lesson_information: l })),
  });
  const lookups = () => ({
    success: true,
    achievement_types: [{ id: "1", description: "Positive contribution" }, { id: "2", description: "Excellent work" }, { id: "3", description: "Representing the school" }, { id: "4", description: "Attendance award" }],
    behaviour_types: [{ id: "5", description: "Disruption" }, { id: "6", description: "Missing homework" }],
    activity_types: [{ id: "1", description: "Lesson" }, { id: "2", description: "Lesson" }],
  });
  const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  const prevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const attendance = () => ({
    success: true, show_statutory: true,
    statutory: [
      { month: monthKey(today), values: { present: 22, unauthorised: 0, absent: 2 }, exceptions: [{ date: ymd(add(today, -5)), description: "Illness", type: "Absent", period: "AM" }, { date: ymd(add(today, -5)), description: "Illness", type: "Absent", period: "PM" }, { date: ymd(add(today, -9)), description: "Late (before registers closed)", type: "Present", period: "AM" }] },
      { month: monthKey(prevMonth), values: { present: 38, unauthorised: 1, absent: 1 }, exceptions: [{ date: ymd(new Date(prevMonth.getFullYear(), prevMonth.getMonth(), 14)), description: "Unauthorised", type: "Absent", period: "PM" }] },
    ],
  });
  const clubs = (id) => ({
    success: true,
    clubs: (id === "7001"
      ? [["KS4 GCSE Art Club", "A1", 1, 15, 15], ["KS4 GCSE Lunch time Art Club", "A1", 2, 12, 30], ["Chess Club", "Library", 3, 15, 20]]
      : [["GCSE Computer Science Homework Club", "C12", 2, 15, 15], ["GCSE Computer Science Lunch Club", "C12", 4, 12, 30]]
    ).map(([n, l, d, h, m], i) => ({ id: `${id}${i}`, name: n, deleted: false, description: "", location: l, next_session: dt(add(today, d), h, m), capacity: { maximum: 20, bookings: 12 } })),
  });

  const done = new Set();
  return {
    async invoke(cmd, args = {}) {
      switch (cmd) {
        case "saved_account": return null;
        case "resume": return fail("Auth", "No saved account");
        case "find_school":
          if (!args.code || args.code.trim().length < 2) return fail("SchoolNotFound", "Enter your school code or postcode.");
          return wait({ server: "https://demo.invalid/api/", establishment_id: "999", name: "Example Academy (demo)", idp_only: false, google: "https://demo.invalid/sso/google", microsoft: null });
        case "login":
          if (!args.password) return fail("Auth", "Login failed: The username or password is incorrect.");
          return wait({ success: true, user: { id: "5001", forename: "Pat", surname: "Parent", types: ["parent"] }, children: learners, learner_menu: ["timetable", "homework", "catering", "attendance", "behaviour", "achievement", "clubs"].map((id) => ({ id })), establishment: { name: "Example Academy (demo)" } });
        case "login_sso":
          await new Promise((r) => setTimeout(r, 900));
          return wait({ success: true, user: { id: "7001", forename: "Alex", surname: "Example", username: "p26example", types: ["learner"] }, learner_menu: ["timetable", "homework", "catering", "attendance", "behaviour", "achievement", "clubs"].map((id) => ({ id })), establishment: { name: "Example Academy (demo)" } });
        case "logout": return null;
        case "session_info": return null;
        case "set_reminders": window.__lastReminders = args; return null;
        case "test_reminder": return "sent";
        case "focus_notify": window.__lastFocus = args; return null;
        case "call": {
          const p = args.params || {};
          switch (args.method) {
            case "EduLink.Timetable": { const [y, m, d] = p.date.split("-").map(Number); return wait(timetable(p.learner_id, new Date(y, m - 1, d))); }
            case "EduLink.Homework": { const r = homework(p.learner_id); r.homework.current.forEach((h) => { if (done.has(h.id)) { h.completed = true; h.status = "Submitted"; } }); return wait(r); }
            case "EduLink.HomeworkDetails": return wait({ success: true, homework: { description: "<p>Complete the questions on <b>pages 42–44</b> of your workbook.</p><ul><li>Show all of your working</li><li>Use the formula sheet</li></ul><p>Extension: <a href=\"https://www.bbc.co.uk/bitesize\">BBC Bitesize</a> quiz.</p>" } });
            case "EduLink.HomeworkCompleted": p.completed === "true" ? done.add(p.homework_id) : done.delete(p.homework_id); return wait({ success: true });
            case "EduLink.Catering": return wait(catering(p.learner_id));
            case "EduLink.Achievement": return wait(achievement());
            case "EduLink.Behaviour": return wait(behaviour());
            case "EduLink.AchievementBehaviourLookups": return wait(lookups());
            case "EduLink.Attendance": return wait(attendance());
            case "EduLink.Clubs": return wait(clubs(p.learner_id));
            case "EduLink.Status": return wait({ success: true, new_messages: 2, new_forms: 1, noticeboard: { new_items: 3 } });
          }
          return fail("Other", `${args.method} not in demo`);
        }
      }
      return fail("Other", `unknown command ${cmd}`);
    },
  };
})();
