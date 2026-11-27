# Edulink Desktop

A native desktop app for **Edulink One**: timetable, homework, achievement,
behaviour, attendance, dinner money and clubs, all in one window.

Built with **Tauri 2**: a Rust backend plus the system webview (WebView2 on Windows).
It's not Electron and contains no Python.

Local builds skip link-time optimisation so `update.bat` finishes quickly after a change.
The GitHub Actions build turns it back on for a smaller `.exe`.

The Edulink calls are ported from
[carpet/edulink](https://github.com/carpet/edulink) (`custom_components/edulink/api.py`
and `models.py`). That project is a Python Home Assistant integration, so its JSON-RPC
client was rewritten in Rust (`src-tauri/src/edulink.rs`) and its parsers in JS
(`ui/model.js`).

## Build on Windows

You need:
- [Rust](https://rustup.rs) (stable, MSVC toolchain)
- [Node.js](https://nodejs.org) 18+ (only for the Tauri CLI)
- Visual Studio Build Tools with the **Desktop development with C++** workload
- WebView2, which is already installed on Windows 10/11

```powershell
npm install
npm run dev      # run with hot reload
npm run build    # release build + installers
```

The build writes:
- `src-tauri\target\release\edulink-desktop.exe` (portable, runs on its own)
- `src-tauri\target\release\bundle\nsis\Edulink Desktop_1.0.0_x64-setup.exe`
- `src-tauri\target\release\bundle\msi\Edulink Desktop_1.0.0_x64_en-US.msi`

Without Node, you can use `cargo install tauri-cli --version "^2"` and then run
`cargo tauri dev` / `cargo tauri build`.

**CI:** `.github/workflows/build.yml` builds the installer on GitHub Actions.
Push the repo, then run it from the Actions tab.

**Preview the UI only:** open `ui/index.html` in a browser. Outside Tauri it runs
on built-in demo data (`ui/mock.js`).

## Chromebook (web version)

The same app also runs as a website, for Chromebooks where Linux and Android apps
are blocked. Nothing needs installing with admin rights, and there's no server of
our own: the page talks straight to Edulink from your browser (Edulink's servers
allow this). `ui/web-backend.js` does in JavaScript what the Rust code does on Windows.

**Put it online (once):**
1. Push this repo to GitHub. On a free account the repo has to be public for Pages
   (there's nothing secret in it).
2. In the repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Run **Actions → Publish web version (ChromeOS) → Run workflow**, or push a change
   under `ui/`. The site appears at `https://<your-name>.github.io/<repo>/`.

No GitHub? Any static host works: drag the `ui` folder onto
[Netlify Drop](https://app.netlify.com/drop) or Cloudflare Pages.

**On the Chromebook:**
1. Open the site in Chrome. In the address bar, click **Install** (or ⋮ → Cast, save
   and share → Install page as app). It then opens in its own window with a shelf icon.
2. **Google sign-in needs a bookmark, once.** Find your school, then drag the
   **Back to Edulink Desktop** button onto your bookmarks bar (Ctrl+Shift+B shows it).
3. Click **Continue with Google**. A new tab opens Google's sign-in. Once Edulink's
   own site has loaded, click the **Back to Edulink Desktop** bookmark. You're signed in.

Why the bookmark: a web page isn't allowed to read another site's address bar, so it
can't catch Edulink's sign-in like the Windows app does. The bookmark runs on Edulink's
page, takes Edulink's session token (kept in that tab's `sessionStorage` as `aToken`)
and hands it to this app in the part of the address after `#`, which never goes to any
server and is removed straight away. The app then asks Edulink for your account
details with `EduLink.LoginContext`, the same call Edulink's own site makes.

**Differences from Windows:**
- Reminders, the focus timer alert and the evening "pack for tomorrow" alert only come
  while the app is open. A minimised window is fine. A closed web app can't wake itself
  up on ChromeOS.
- No tray. Your password is never saved: tick *Keep me signed in* to keep the Edulink
  session until it runs out (about 2 idle hours), or let Chrome's password manager fill
  it in.
- Progress, XP, badges, tasks and settings are stored in that browser only. They don't
  copy over from the Windows app.
- Your school can still block the site with its web filter, or block bookmarklets.

**Test it without Edulink:** add `?demo` to the address for the demo data. Opening
`ui/index.html` straight from disk also uses the demo.

## Signing in

1. Enter your school's Edulink code or postcode. It's the same code the Edulink One
   app asks for.
2. If your school uses Google or Microsoft accounts, click **Continue with Google**
   (or Microsoft). A small window opens on Google's own sign-in page. Sign in there
   and it closes itself. This app never sees your Google password.
3. Otherwise, enter your Edulink username and password.

How the single sign-on works (taken from the official Edulink One app's source):
Edulink's `SchoolDetails` gives a sign-in link per provider. After you sign in,
Edulink redirects to `…edulinkone.com/#!/login?idp_token=…`. The Rust side spots that
URL, closes the window and exchanges the one-time token with `EduLink.LoginFromIDP`.
Google keeps its own sign-in cookie in that window, so signing in next time is
usually just one click. Edulink sessions end after about two idle hours, and Google
sessions can't be renewed silently, so the app sends you back to the sign-in screen
when that happens.

## Features

- **Overview:** what's on now and next with a countdown, today's (or the next day's)
  lessons, a "Pack for tomorrow" kit reminder, homework grouped by due date, dinner
  money, clubs, a school record summary and Edulink inbox counts.
- **Timetable:** week grid with A/B cycle weeks, highlights the current lesson, and you
  can browse weeks back and forward.
- **Homework:** To do / Current / Past tabs and search. Click an item for the full
  description and attachments, and mark it done or not done (writes back to Edulink).
- **Achievement and Behaviour:** points this year and this week, a monthly chart, and
  each event with its type, staff member, lesson and comments.
- **Attendance:** percentage, present/absent/unauthorised sessions by month, and the
  dates of absences and lates.
- **Dinner money:** balance with a low-balance warning, spend today and this week,
  and transactions grouped by day.
- **Clubs:** next session, location and description.
- Parent accounts with several children get a switcher in the sidebar.
- Light and dark themes (follows Windows by default), auto-refresh, F5 to refresh.

## Fun and productivity features

Everything here is saved on your PC only and never sent to Edulink.

- **XP and levels:** earn XP for finishing homework (+50, +20 more if it's 2+ days
  early), logging progress (+5 a day per homework), focus time (1 XP a minute),
  planning (+10) and adding tasks (+5). Your level and streak sit in the sidebar.
- **Today's mission:** three small goals a day (make progress, focus for 15 minutes,
  plan something). Finish all three for +25 XP and confetti in your subject colours.
- **Badges:** 14 to unlock on the Insights page, like "On a roll" (a 3-day streak)
  and "Early bird".
- **Focus timer:** start 15, 25 or 45 minutes from any homework. A countdown ring
  sits in the top bar, Windows notifies you when it ends (even with the window
  closed), and you can tick off the next step.
- **I'll do it on…:** plan when you'll do each homework. "Tonight's plan" on the
  Overview lists what you planned for today.
- **Your own tasks:** "Add your own task" on the Homework page. They work with
  progress, planning, focus and reminders like Edulink homework.
- **Workload strip:** the next 14 days of homework as coloured blocks. Click a day
  to filter. Subject chips filter by subject.
- **School-day ribbon:** today's lessons as a coloured bar with a "now" marker and
  a countdown to home time.
- **Insights:** XP, streak, focus charts, homework by subject, a 4-week activity
  grid and fun facts.
- **Dinner money forecast:** how many school days your balance lasts, plus your
  favourite lunch.
- **Tray:** the tooltip shows your current or next lesson, and an optional evening
  "pack for tomorrow" notification (Settings → Homework reminders).
- **Keyboard:** **Ctrl+K** searches everything, **1–9** jump to pages, **/** searches
  homework, **N** adds a task, **?** lists shortcuts.

- **Study buddy:** a little plant in the sidebar (called Sprout, rename it in Settings). It
  grows from a seed to a flower as you level up, droops if you do nothing all day, gets
  worried when homework is overdue and sleeps at night. Click it for your next lesson,
  what's due and tips.
- **One-click ticks:** tick homework done straight from the Overview or Homework list,
  with sparks in the subject's colour. Click again to undo.
- **Pick for me:** can't choose? It spins through your homework and lands on one
  (overdue and soon-due ones come up more), then starts a focus timer.
- **Level-up moments:** a proper level-up screen instead of a pop-up message.
- **Club check-ins:** on a club's day, press **I went** for +15 XP. Each club keeps a tally,
  and shows how full it is.
- **Learn:** 257 short lessons with over 1,000 quiz questions (GCSE-level Maths, English, Biology, Chemistry, Physics,
  History, Geography, French, Spanish, German, Computer Science and RE), each with a few
  cards and a quiz. Ctrl+K finds any lesson by name.
  Wrong answers come back at the end, like Duolingo. +15 XP the first time, +5 for no mistakes.
  When a homework matches a lesson, Sprout pops up and offers it before you start, and the
  homework panel shows "Learn it first".
  The matching is a small neural network (`ui/learn-nn.js`) that reads the homework's title,
  subject and description. It only matches lessons from the same subject and stays quiet
  when it isn't sure. It runs on your device and nothing is sent anywhere.
  To add lessons, edit `ui/lessons.js`, then run `node tools/learn/train.js` to retrain
  (a couple of minutes, no packages needed).
- **Daily review:** questions from lessons you've finished come back after 1, 3, 7, 14 and
  30 days while you keep getting them right, and the next day if you don't. Review them
  from the Learn page (+10 XP a day).
- **Since you were last here:** the Overview lists new homework, achievement points and
  behaviour events that arrived since you last opened the app.
- **Tests:** add a test with its date and topics. The Overview counts down to it, shows
  matching lessons from Learn, and gives +10 XP a day for pressing "I revised". Tests also
  show on the timetable.
- **Suggest steps:** in a homework's "My progress", it breaks the task into steps from
  its description (pages, question ranges, extension tasks).
- **Your week in review:** from Friday afternoon to Sunday, a short story of your week.
- **Sprout's wardrobe:** bow tie, sunglasses, scarf, party hat and crown unlock as you
  level up, and a graduation cap after 10 lessons. Pick one in Settings → Fun.
- **Rain sounds:** a button in the focus timer plays soft background rain.
- **Backup:** Settings → Your progress saves everything (XP, badges, tasks, lessons,
  tests, settings) to a file, and restores it on another device. Use it to move your
  progress between the Windows app and a Chromebook.
- **Cheer-up:** stay on the Behaviour page for 20 seconds and Sprout talks about the events
  on screen, smaller ones first: under 3 points it's nothing to worry about, 3 or more
  it's in the past and it'll be okay. Each event only once.
- **Sounds:** optional, off by default (Settings → Fun).
- Motion is switched off if your system asks for less motion.

Modules your school blocks for your account (for example Dinner money or Clubs)
are hidden automatically.

## Security

- Your password is kept only if you tick *Keep me signed in*. It goes in **Windows
  Credential Manager** (via the `keyring` crate) and is never written to a file.
  `account.json` in `%APPDATA%\uk.sir.edulinkdesktop\` holds only the school and username.
- The Edulink auth token stays in Rust memory and is never passed to the webview.
- The webview can only call an allow-listed set of Edulink methods. Homework
  descriptions (HTML from Edulink) are sanitised before display, and a strict CSP is set.
- **Sign out → Sign out and forget me** deletes the saved account and password.
- The Google/Microsoft sign-in window shows only their pages and can't call any of the app's commands.

## Limitations

- Edulink has no public API. This app uses the same calls as the Edulink website, so
  it can break if Edulink changes them.
- Google/Microsoft sign-in follows the Edulink app's own flow but hasn't been tested
  against a live school yet. If Google says "This browser or app may not be secure",
  please report it: that means Google is blocking embedded sign-in windows.
- `EduLink.AchievementBehaviourLookups` (achievement/behaviour type names) is optional.
  If your school doesn't return it, events show as "Achievement" / "Behaviour".
- Attachment downloads open Edulink One in your browser.

## Layout

```
src-tauri/src/edulink.rs   Edulink JSON-RPC client + Tauri commands
src-tauri/tauri.conf.json  window, CSP, bundle settings
ui/index.html, styles.css  shell and design system
ui/app.js                  pages, navigation, refresh
ui/features.js             XP, missions, badges, focus timer, planning, insights
ui/play.js                 study buddy, quick ticks, pick for me, level-up, club check-ins
ui/learn.js                Learn page, lesson player, daily review, Sprout's lesson pop-up
ui/extras.js               catch-up card, tests, backup, suggested steps, week review, focus sounds
ui/lessons.js              the lessons and quizzes
ui/learn-nn.js, learn-model.js  homework → lesson neural network and its trained weights
tools/learn/train.js       retrains the network after you change lessons.js
ui/model.js                response parsers (port of models.py)
ui/api.js                  picks the backend: Rust (Windows), web or demo
ui/web-backend.js          the web version's backend (Edulink calls, sign-in, reminders)
ui/sw.js, manifest.webmanifest, icons/   make the web version installable and work offline
ui/mock.js                 demo data
.github/workflows/pages.yml  publishes ui/ to GitHub Pages
```

Licence: MIT. Edulink One is a trademark of its owner; this project isn't affiliated with it.
