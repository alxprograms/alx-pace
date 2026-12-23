# ALX Pace — Self-Pace Tracker

A responsive, **mobile-first** web app that helps ALX Africa learners track their
progress through their self-paced curriculum. No sign-up, no login — everything
lives in the browser. Styled after **alxafrica.com**'s live brand system.

| Program | Length | Modules | Lessons |
| --- | --- | --- | --- |
| **Data Analytics** | 14 weeks | 4 | 27 |

<p>
  <a href="https://github.com/alxprograms/alx-pace/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/alxprograms/alx-pace/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="React" src="https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white">
</p>

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173  (Vite dev server)
```

Other scripts:

```bash
npm run build          # production build to dist/
npm run preview        # serve the production build
npm run lint           # ESLint (flat config)
npm test               # Vitest unit tests (pacing, parser, schedules, programs, forecast)
npm run parser:check   # verify all three program CSVs with the production parser in Node
```

Every push and pull request runs lint → unit tests → parser verification → build
via [GitHub Actions](.github/workflows/ci.yml); deployment to GitHub Pages only
runs after those gates pass on `main`.

> Requires Node 18+ (developed on Node 24).

---

## What it does

| Area | Behaviour |
| --- | --- |
| **Program picker** | The first screen says what Pace is (*Free · No login · Saved on this phone*), then asks *Which program are you in?* Change it any time from the hero card; each program's ticks are kept separately. |
| **Zero-login state** | Program, name, start date and completed lessons persist in `localStorage`. |
| **Pacing engine** | Enter a start date → the app computes the current week of *your* program and shows exactly what to work on. The week advances live at midnight, even with the tab left open. |
| **Current Focus** | The precise Module + Week + lessons for *this* week, with checkboxes, directly under the status card so the first lesson is on the first screen. A long week stays open in full under one line naming its next graded item: *Next checkpoint: Quiz 1 · 9 items away*. |
| **Already started?** | Past Week 1 with nothing in the program ticked (a learner who found Pace mid-course), a card under the status card asks *You're in Week 9 of Data Analytics. Have you already finished Weeks 1–8 on the ALX platform?* *Yes, tick Weeks 1–8* ticks them all in one go, records any module that completes as already celebrated (no share dialogue for work done weeks ago), and says *Marked 19 lessons done*, with *Undo*. *Not yet, show me what's open* puts the card away for the visit and goes to *Catch up first*. In Week 1, the status card says how Pace works instead: *Week 1 is under way. Study each lesson on ALX, then tick it off here.* Nothing new is saved: once anything in the program is ticked, the next visit shows neither. |
| **Catch up first** | Behind in an ordinary week, the focus card opens with the three oldest items still open from earlier weeks, each labelled with its week, above this week's lessons; the status card's *Catch up now* goes straight there. Where the curriculum has catch-up weeks, it ends by naming the next one: *Next catch-up week: Week 10, from Oct 27*. |
| **Catch-up weeks** | A week the curriculum sets aside for catching up (a buffer week) turns the focus card into a catch-up list: the oldest still-open items from earlier weeks, under a heading for each week (*Week 12 — 10 open*), six at a time, with *Show all 14* to open the rest in place. The status card plans the week instead of nudging: *Catch-up week: 14 items to clear · 5 days left (about 3 a day)*. |
| **Get ahead** | Once this week is done, the focus card says so and lists the first three open items of the next week with anything to tick (catch-up weeks skipped), so there is always something to tick; from the next visit, the week's ticks fold behind *Show N done*. A learner with anything overdue catches up first instead. |
| **Graded Milestones** | Evaluation quizzes, graded tests, integrated projects, module quizzes and mastery projects due this week are surfaced prominently; once all of them were done before a visit, the card is one green line. |
| **Progress** | Overall % complete across every item in the program, plus per-week counts. In an active week the status card also shows it in one line ("41% · 11 of 27"), and in a program with many modules the progress card names the module of the week (*Module 3 of 10*, 0/31). |
| **Moments** | A lesson ticked, a week finished and a module finished are each marked once, as they happen: the box jumps and its tick is drawn; the week's number flips over into a green tick with a burst of confetti; a medal with the module's code drops into the card that offers the LinkedIn post. Nothing plays as Pace opens, and nothing loops. A phone set to reduce motion shows the medal and moves nothing. |
| **Add to your CV** | On the medal card as a module is finished and, from the next visit on, in the status card under the day's games, with Pace in English. It opens a separate app that turns short notes into lines for a CV, with the first line already written (*I finished SQL for Data Analytics at ALX.*). Only that sentence crosses over, and it stays on the learner's device until they save it there. |
| **How to get a job** | Beside it in the status card, in every language: [80,000 Hours' guide to getting hired](https://80000hours.org/career-guide/how-to-get-a-job/), free and in English. The card for the end of the course has both, as what comes next. |
| **Your pace** | Where the learner stands against the plan, by the status card's own rule (see [The finish forecast](#the-finish-forecast)): *On track for Dec 16, 2026*, *≈ 4 weeks behind · oldest open: Week 3* or *≈ 2 weeks ahead of plan*, with the finish that puts them on, from the first visit. Lessons (or items) a week follow once a week's worth is ticked. |
| **Clean Sheet** | A daily puzzle, opened from the foot of the status card: a small table, the same for everyone that day, with three mistakes to find before three misses. Each one found says why it is wrong and what would catch it in a real spreadsheet (*=COUNTBLANK(D2:D7) counts the empty cells. Here it gives 1.*). Easy on Monday, hard on Sunday; practice tables any time; the result shares to WhatsApp, and its link (`#clean-sheet`) opens the puzzle for anyone. A missed day costs nothing. Every sheet is worked out from its date on the phone, so it is free, works offline and never runs out. |
| **Select XI** | A daily SQL game, beside Clean Sheet in the status card for Data Analytics learners. The learner is the database: three queries, the same for everyone that day, each fill one line of a football team with the players they return, and three wrong calls end the match. A wrong pick shows why its row isn't returned (*NULL <> 'Drums'* unknown), every query ends with a one-line lesson, and tapping a keyword says what it does. Easy on Monday, hard on Sunday; practice matches any time; the result shares to WhatsApp, and its link (`#select-xi`) opens the game for anyone. Like Clean Sheet it is worked out from the date on the phone, and a missed day costs nothing. |
| **Full roadmap** | Collapsible week / module browser (buffer and ½ weeks flagged); once the course has begun, the current week is flagged *Current* (and in Data Analytics auto-expands), and each earlier week with items still open is marked *N overdue* in amber. In a program with many modules, each finished one folds into one row (its title, weeks and count, with its Share button) that opens to its weeks; the current module stays open. |
| **Edge states** | No program → picker · future start date → countdown · past the final week → graduation · no date → onboarding · storage reset → clean defaults. |
| **Theming** | Light (default, matching alxafrica.com) and deep-navy dark mode, persisted. |

### The four learner states

```
no-program (picker)  →  no-start-date  →  future (countdown)  →  active (week 1..N)  →  completed (graduation)
```

Learners who used the tracker before programs existed (they have a start date
or ticked lessons but no `program` key) are pinned to Data Analytics on their
first load, so their tracker opens exactly as before — no picker, no lost ticks.

---

## 📱 Install on your phone

The app is a **PWA** — visiting the live URL once is enough to install it like a
native app (standalone window, ALX home-screen icon, works offline afterwards):

- **Android (Chrome)**: open the app → tap the **⋮** menu → **Add to Home screen**
  (or tap the **Install app** prompt when it appears).
- **iPhone/iPad (Safari)**: open the app → tap **Share** (□↑) → **Add to Home
  Screen** → **Add**.
- **Desktop (Chrome/Edge)**: click the install icon in the address bar.

Progress is stored on the device, so the installed app picks up exactly where the
browser left off.

---

## 🔔 Weekly reminders

Learners can opt in via **Enable weekly reminders** in the footer, offered once
they have set a start date. Two delivery modes, best available wins:

1. **Local (zero infrastructure, on by default)** — Periodic Background Sync: the
   service worker wakes and shows the learner's latest status ("Week 3 — 2 graded
   items due", or the catch-up count on a buffer week) composed from data
   mirrored on-device. No data leaves the phone.
   Chromium on Android/desktop; installed app recommended.
2. **True Web Push (dormant until activated)** — works with the app fully closed,
   including iOS 16.4+ home-screen installs. Everything is wired: VAPID keys live
   as repo secrets, [`push/worker.js`](push/worker.js) is a ready-to-paste
   Cloudflare Worker (KV-backed subscription store), and
   [`.github/workflows/remind.yml`](.github/workflows/remind.yml) sends every
   Monday 08:00 WAT via [`scripts/send-reminders.mjs`](scripts/send-reminders.mjs).
   Activation steps are documented in
   [`src/lib/pushConfig.js`](src/lib/pushConfig.js) — deploy the worker, paste its
   URL, done. Until then the workflow exits as a no-op.

---

## 📊 Anonymous usage stats and the learner dashboard

[`src/lib/analytics.js`](src/lib/analytics.js) reports aggregate, cookieless
tallies to the free [GoatCounter](https://www.goatcounter.com) site `alxpace`
(set in [`src/lib/analyticsConfig.js`](src/lib/analyticsConfig.js)): app opens,
installed-vs-browser, once per device per day one event naming the
learner's week and pace together (`week-4-behind`; any program but Data
Analytics puts its id in front), and each day's two games as they are finished:
Clean Sheet with how many of its three mistakes were found
(`clean-sheet-found-3`), Select XI with how many of the eleven were in the team,
its goalkeeper among them (`select-xi-11-of-11`). Practice is never counted. A
tap on *Add to your CV* is counted by the module finished, on the medal card
(`cv-add-da-1`) or in the status card (`cv-row-da-1`), and the app it opens adds
to the same site one `cv-note-saved` for each note that began there and was
saved. A tap on *How to get a job* is one `job-guide`.
Never anything identifying a learner. Do Not Track and Global Privacy Control
are honored, and no third-party script runs (plain GET beacons).

One daily event, not one per fact: GoatCounter's published limit is 4 hits a
second from one device, and the day's first open already sends two. From
4 October the app sent program, week and pace separately, five hits in all;
the hosted service let them through, but one event keeps well inside the
limit. The dashboard reads every set of events the app has sent since 20 July
(see `readDay` in [`src/metrics/model.js`](src/metrics/model.js)).

**The dashboard** at
[alxprograms.github.io/alx-pace/metrics/](https://alxprograms.github.io/alx-pace/metrics/)
leads with GoatCounter's own number, its **visits** (every page view and event
it recorded, the "N out of M visits shown" on its page), with what a visit is
written beside it. Finished **daily games** (Clean Sheet and Select XI) are left
out of the visits and share a card of their own, and so do the steps **towards a
job** (taps on *Add to your CV*, the notes saved, and taps on *How to get a
job*), so GoatCounter's page shows that many visits more. Then the charts: active
learners each day, the pace mix, and where in the course learners are, with what
each chart says written beside it. Every number is an exact count, never an average: learners on one
day, and over several days **learner-days** (one learner on one day), since
nothing tells the same learner apart from one day to the next. For the same
reason **unique learners** over several days are a range: at least the most on
any one day, at most one per learner-day. Pick the last
7, 30 or 90 days, everything, or any day or dates in the date boxes (or click
a day's column); the choice stays in the address
(`?from=2026-10-05&to=2026-10-11`, `?range=all`), so a link opens the same
view, and the Slack digest's link opens its own week. The numbers are
public, like the repo, unless the owner gives them a password (below).

**How it stays current, with nobody updating it:**

```
GoatCounter ──API──▶ .github/workflows/metrics.yml (every three hours)
                       ├─ scripts/metrics/collect.mjs → metrics.json on the `metrics` branch
                       └─ scripts/metrics/digest.mjs → Slack, once a week (digest.json)
metrics.json ──raw.githubusercontent.com──▶ /metrics/ (the dashboard page)
```

The numbers live on their own `metrics` branch, never `main`: a commit to
`main` redeploys the app and tags a rollback point, and a daily one would bury
the real ones. The dashboard reads the file straight from GitHub, so new
numbers show without a deploy.

**GitHub starts scheduled runs late**, or drops them when it is busy. While
this job was set for once a day, it ran 8 hours late on a typical day between
13 October and 21 December 2026, and 24 at worst. So it is set for every three
hours, and any run can do a day's work: the first one after a day ends collects
it, and the others find nothing to do and stop. *Run workflow* always collects.
A run that fails is tried again three hours later, so something that needs
fixing, such as an expired key, turns every run red until it is fixed.

The digest covers Friday to Thursday and goes out on the Friday, from the first
run after midnight, West Africa Time (the one set for 00:23 WAT, which is 23:23
UTC on the Thursday), after that run's numbers are pushed, so its *Open the
dashboard* link finds its week. It leads with every visit since counting began
on 20 July, up to the day before it posts (GoatCounter's running total), then
the week's own visits. The link is a plain link, not a button: Slack sends a
button's click to the app, and a webhook has nothing to answer it with. The last
week posted is kept in `digest.json` beside the numbers, so each goes out once.

GoatCounter's days are UTC's, so its Thursday runs on to 01:00 WAT. A digest
posted before then counts the week to midnight WAT; the hour after comes in with
the next numbers collected, so the dashboard's Thursday can end up a few visits
above the digest's.

The dashboard is its own build (`vite.metrics.config.js`), run by `npm run
build` after the app's, into `dist/metrics/`. Built apart, it can't change a
single file of the app's.

**Setting it up (repository owner, once):**

1. In GoatCounter, *Settings → API*: create a key with only **Read statistics**.
   Add it as the Actions secret `GOATCOUNTER_API_KEY` (repo *Settings → Secrets
   and variables → Actions*).
2. In Slack, create an app with an **Incoming Webhook** for the channel the
   digest goes to. Add its URL as the secret `SLACK_WEBHOOK_URL`.
3. *Actions → Learner metrics → Run workflow*. The first run collects every
   day since 20 July and posts the last full week's digest, Friday to
   Thursday. (Tick *Post the last full week's Slack digest again* to repeat
   one already posted.)

Without the key the job collects nothing and says so; without the webhook it
prints the digest in the log. Neither turns the run red.

**Putting a password on the dashboard (optional):**

1. Choose one of at least 12 characters; four unrelated words work well. The
   locked numbers can still be downloaded, and guessed at, by anyone, so they
   are as safe as the password is hard to guess. Keep it in a password manager:
   it can't be looked up later, only replaced.
2. Add it as the Actions secret `DASHBOARD_PASSWORD`, beside the other two.
3. *Actions → Learner metrics → Run workflow*.

From that run on, `metrics.json` is encrypted
([`src/metrics/lock.js`](src/metrics/lock.js)), the page asks for the password
and opens the numbers on the reader's own device, and the run's log, which
anyone can read too, leaves them out. **Slack gets the same digest as before**;
only its link needs the password.

The same run starts the `metrics` branch again as a single commit, since every
commit before it holds the numbers unlocked. Two traces stay for a while: GitHub
may still show an old commit to someone who has its address (GitHub Support can
clear those), and the logs of earlier runs keep their headline figures until
they expire, after 90 days, or are deleted. Nothing can take back a copy
somebody already saved.

To change the password, or replace a forgotten one, change the secret and run
the workflow again: the numbers are collected afresh from GoatCounter, and every
device asks for the new one. GoatCounter still has them all unless *Data
retention in days*, in its settings, has been changed from 0 (never delete):
check that first. To take the password off, delete the secret *and*
`metrics.json` on the `metrics` branch, then run the workflow. With only the
secret gone, the run turns red and publishes nothing, so a secret lost by
mistake never makes the numbers public.

**Working on it locally:**

```bash
mkdir -p metrics-data                                         # git-ignored, as in the workflow
node scripts/metrics/sample.mjs > metrics-data/metrics.json   # made-up data (--today to move it; DASHBOARD_PASSWORD=… to lock it)
npm run dev                          # then open /metrics/?data=/metrics-data/metrics.json
node scripts/metrics/digest.mjs --dir metrics-data --dry-run  # the Slack message, printed
```

`?data=` works only under `npm run dev`, so the public page can't be pointed at
made-up numbers by a link.

---

## How the data works (deterministic by design)

This project applies the **Deterministic Tool & Data Normalization** principle: the
curriculum is a fixed developer asset and parsing is a pure, predictable state
machine — no AI, no guessing, same bytes → same model every time.

- **Source of truth:** one CSV per program in [`src/data/`](src/data) — the real ALX
  self-paced curricula. Learners never see a file input.
  [`da-schedule.csv`](src/data/da-schedule.csv) is Data Analytics; the other two
  belong to programs that are switched off.
- **Program registry:** [`src/lib/programs.js`](src/lib/programs.js) lists each
  program's family (drives the two-step picker), sheet layout and CSV file.
  `hidden: true` switches a program off: its code, curriculum and tests stay, and
  it is named nowhere a visitor can read, this page included.
- **Build-time bundling:** the CSVs are imported with Vite's `?raw` suffix
  ([`src/lib/schedule.js`](src/lib/schedule.js)) so they are compiled straight into the
  bundle — the curriculum data needs no runtime `fetch` and is never missing or
  stale. The Poppins typeface is bundled too (`src/assets/fonts`, OFL), so
  first paint waits on no third party and the app keeps its look offline.
- **RFC 4180 parser** ([`src/lib/csvParser.js`](src/lib/csvParser.js)) handles the
  messy realities of a spreadsheet export: quoted cells containing commas and
  **newlines** (the Integrated Projects span two lines), escaped `""`, and mixed
  CRLF/LF line endings.
- **Forward-fill:** the export uses *merged cells*, so `Module` and `Week` are blank
  on continuation rows. `forwardFill()` carries the last value downward, so every
  item is deterministically tied to its module and week.
- **Two sheet layouts, same five columns:**
  - *`cyu`* (`Module | Week | Lessons | Check Your Understanding | Graded`), Data
    Analytics' — one row per lesson; its CYU line and graded milestone ride along.
  - *`activity`* (`Module | Week | Lessons | Activity | Evaluation quiz`) — one
    item per row: a lesson, an activity, or a graded quiz / mastery project.
    Buffer weeks hold a single `Buffer / catch-up week` marker, which declares the
    week but is not a task.
- **Stable ids:** lesson ids are content-derived slugs
  (`da-1-w1-ways-of-work`), not row positions — inserting or removing a CSV row
  can never silently re-map a learner's saved completion state. Module codes namespace them, so one `completedLessons` array
  holds every program's progress without collisions.
- **Verification:** [`scripts/verify-parser.mjs`](scripts/verify-parser.mjs) runs the
  **production parser** against all three CSVs in plain Node and asserts each
  program's length, module counts, a gap-free day timeline, buffer and half weeks,
  forward-fill integrity, multi-line cell parsing, graded classification, one
  mastery project per module where a curriculum has them (in its final content
  week, named as a module post quotes it), and id uniqueness within and across
  programs. Run it with `npm run parser:check`.

### The pacing formula

Implemented in [`src/lib/pacing.js`](src/lib/pacing.js). For a plain N-week
program (Data Analytics) it is exactly the original spec:

```
elapsedDays = today − startDate            (whole days, local midnight)
currentWeek = min(N, max(1, ⌊elapsedDays / 7⌋ + 1))
```

A sheet can also have **half weeks** (`Week 13 (½ week)`) followed by weeks labelled
mid-week (`Week 13.5 (Buffer)`, `Week 14.5`, …). So every schedule carries a day
timeline built from its labels, and pacing looks the elapsed day up in it:

```
startDay(Week W) = ⌈(W − 1) × 7⌉           (a mid-day start begins next morning)
endDay(Week W)   = startDay(next week)     (last week: a full week, or half if "½ week")
totalDays        = endDay(final week)      Data Analytics: 98
```

On a uniform timeline this reduces to the formula above (unit-tested), and the
target finish date is always `start + totalDays − 1`.

Dates are parsed as **local** dates (not UTC) so the calendar day never shifts in
negative timezones.

### The finish forecast

Implemented in [`src/lib/paceStatus.js`](src/lib/paceStatus.js). It reads where
the learner stands, not how fast they tick: weeks differ too much in weight (Data
Analytics' Weeks 1–4 hold 13 of its 27 lessons) for a rate to say when anyone
finishes.

```
oldest open item in an earlier week  →  behind by  startDay(this week) − startDay(its week)
oldest open item in this week        →  on track
oldest open item in a later week     →  ahead by   the days of the weeks with content
                                                     after this one, already done
nothing open                         →  finished
projected finish = planned end, moved by those days    (shown as ≈ weeks; at least 1 behind)
```

The current week counts neither way, as in the status card: it is in progress,
so it is never late, and finishing it early is not yet ahead. A catch-up week has
nothing to tick, so passing one never puts a learner ahead. The forecast moves
only when the learner ticks or the week turns.

---

## localStorage contract

| Key | Type | Default | Travels on a move? |
| --- | --- | --- | --- |
| `program` | a program's id (`"da"`) \| `""` (not chosen) | `""` — or `"da"` for pre-existing learners (one-time migration) | **no** — derived on arrival, see below |
| `learnerName` | string | `""` (unset) | yes |
| `startDate` | ISO date string `YYYY-MM-DD` | `""` (unset) | yes |
| `completedLessons` | JSON array of lesson ids | `[]` | yes |
| `alx-theme` | `"light"` \| `"dark"` | `"light"` | yes |
| `alx-lang` | `"en"` \| `"fr"` \| `"ar"` | browser language | yes |
| `alx-celebrated` | JSON array of milestone ids already shown, or passed over by *Already started?* (`module:DA-1`, `programme` for the whole of Data Analytics, `programme:<id>` for any other) | `[]` | yes (unioned) |
| `alx-tick-dates` | JSON object, lesson id → the day it was ticked (`{"da-1-w1-ways-of-work":"2026-12-22"}`). Ticks from before this was saved, and those *Already started?* makes, have none. Nothing shows it yet: it is there because it cannot be recovered later | `{}` | **no** — see below |
| `alx-clean-sheet` | JSON object, daily sheet number → the flags raised on it, each `[row, column, 1 if a mistake, else 0]` | `{}` | **no** — see below |
| `alx-select-xi` | JSON object, daily team number → the calls made for it, each `[players picked, those of them the query doesn't return]`. Both are sets of rows written as bits: 1 is the first row, 2 the second, 4 the third | `{}` | **no** — see below |
| `alx-reminders` | reminder mode | unset | **no** — see below |
| `alx-metrics-day` | analytics dedupe stamp | unset | **no** — see below |
| `alx-handoff-done` | ISO date the handoff ran | unset | n/a |
| `alx-reminders-lapsed` | `"1"` while the re-enable prompt is pending | unset | set *by* the handoff |
| `alx-dashboard-key` | not the app's: the key to the [learner dashboard](#-anonymous-usage-stats-and-the-learner-dashboard)'s locked numbers, on a device asked to remember its password | unset | **no** — not a learner's |

`program` does not travel because it does not need to: the old address only ever
paced Data Analytics. A handoff that brings a start date or completed lessons
pins `program` to `"da"` when none has been chosen on the new origin (including
`""` from an earlier empty visit), and `main.jsx` runs the handoff *before*
`migrateLegacyProgram`, so an arrival never sees the program picker.

Completed-lesson ids are validated against the active program's bundled schedule
(and deduplicated) on read, so stale or corrupt entries are silently dropped — a
defensive guardrail. Ids from the *other* programs stay in storage untouched, so
switching program and back restores each program's progress.

---

## Moving the app to a new address

`localStorage` is scoped to the **origin**. Publishing the app from a different
GitHub account changes the hostname, which means every learner's start date and
completed lessons become unreachable — silently, with no error and nothing to
restore from. Re-pointing a DNS record would avoid this; changing accounts does
not.

The fix is a one-way handoff. The only code that can read the old origin's
storage is code served *by* the old origin, so:

```
old origin                          new origin
──────────                          ──────────
bridge/index.html
  ├─ retires the old service worker and its caches
  ├─ reads the five keys marked "travels" above
  └─ encodes them into a URL FRAGMENT ─────────▶  src/lib/handoff.js
                                                    ├─ decodes + validates
     (a fragment, never a query string, so a         ├─ merges (see below)
      learner's name is never sent to a server       └─ strips the fragment
      or written to an access log)
```

`runHandoff()` is called from [`src/main.jsx`](src/main.jsx) **before React
mounts** — `useLocalStorage` reads storage in a `useState` initialiser that runs
once and never re-reads, so a handoff applied after render would sit invisibly
in storage until the learner happened to reload.

**Merge rules are deliberately asymmetric.** Completed lessons are *unioned*: a
lesson wrongly ticked costs one click to correct, while a lesson wrongly cleared
is indistinguishable from work never done. Everything else is written only if
the new origin has nothing there, so a stale bookmark cannot overwrite a date
the learner has since set. The whole thing runs at most once per device.

**Five keys deliberately stay behind.** `alx-reminders` records that the learner
granted notification permission — permission is origin-scoped and does *not*
survive the move, so carrying the flag across would leave the app promising a
weekly nudge it can never send. `alx-metrics-day` is the once-per-day analytics
dedupe stamp; carrying it would suppress the learner's first day on the new
origin from the counts. `alx-tick-dates`, `alx-clean-sheet` and `alx-select-xi`
are newer than the old address, so nobody arriving from it has any of them; if
the app ever moves again, carry all three, because none can be rebuilt.

**But dropping the reminder flag silently is its own failure.** A learner who
had reminders on would find their Monday nudge simply stops, with nothing to
explain it. So the bridge sends a separate advisory field, `remindersWereOn`,
which sets `alx-reminders-lapsed` on arrival. `ReminderToggle` reads that and
shows a dismissible line asking them to switch reminders back on. The asymmetry
is the point: the flag can only ever produce a *prompt*, never the claim that
anything is already enabled, so a stale hint costs one dismissed line rather
than a notification nothing is registered to send.

The bridge is dependency-free and unbuilt, because it has to keep working long
after nobody is maintaining it. Its encoder is a hand-mirrored copy of the one
in `handoff.js`; [`src/lib/handoff.test.js`](src/lib/handoff.test.js) reads
`bridge/index.html` off disk, extracts the block between the `handoff-codec`
sentinels and asserts it round-trips against the shipped decoder, so the two
cannot drift apart unnoticed.

---

## Project structure

```
src/
├── data/                    # bundled curricula (source of truth)
│   ├── da-schedule.csv      #   Data Analytics
│   └── {cc,gd}-schedule.csv #   programs that are switched off
├── assets/alx/              # official alx logo + duotone learner portraits
├── lib/
│   ├── csvParser.js         # RFC 4180 parser + forward-fill (pure)
│   ├── scheduleModel.js     # normalize CSV → weeks/modules/lessons + day timeline (pure)
│   ├── programs.js          # program registry + legacy-learner migration (pure)
│   ├── schedule.js          # Vite ?raw imports → SCHEDULES (one per program)
│   ├── pacing.js            # deterministic date/pacing engine (pure)
│   ├── paceStatus.js        # behind / on-track / ahead, catch-up list, forecast
│   ├── slogans.js           # ALX motivational slogans
│   ├── tickDates.js         # which day each lesson was ticked (pure)
│   ├── cleanSheetTables.js  # Clean Sheet: a table and its three mistakes, from a date (pure)
│   ├── cleanSheet.js        # Clean Sheet: which sheet is whose day, scores, sharing (pure)
│   ├── selectXiQueries.js   # Select XI: a squad and three SQL queries, from a date (pure)
│   ├── selectXi.js          # Select XI: which team is whose day, scores, sharing (pure)
│   ├── seeded.js            # both games' randomness: the same number, the same puzzle
│   ├── daily.js             # both games' days: which number is today's
│   ├── addToCv.js           # "Add to your CV": the link, and the first line it carries (pure)
│   ├── confetti.js          # the confetti: its pieces, and where each is by when (pure)
│   └── appUrl.js            # canonical address + per-program share URLs
├── hooks/
│   ├── useLocalStorage.js   # defensive persisted state (pure updaters, cross-tab sync)
│   ├── useLearnerProfile.js # the zero-login profile (name/date/completed)
│   ├── useDialog.js         # focus, Escape and Tab for a dialogue over the page
│   ├── useHashOpen.js       # a dialogue the Back button closes and a link opens
│   ├── useWentUp.js         # the moment something is ticked or finished, to mark it once
│   └── useTheme.js          # light/dark, persisted
├── components/              # AlxLogo, PersonalizationWidget, ProgramPicker,
│                            # CurrentFocusCard, GradedMilestonesAlert, ProgressBar,
│                            # WeekAccordion, CountdownState, GraduationState,
│                            # StartDatePrompt, Footer, Medal, Burst (the confetti),
│                            # CleanSheet and SelectXi (each with its Row and Art;
│                            # GameParts and GameRow are shared), CareerLinks (the
│                            # links towards a job; FootRow draws them and the games')
├── metrics/                 # the learner dashboard and the job that feeds it
│   ├── model.js             #   counts → days → summaries, the Friday digest (pure)
│   ├── goatcounter.js       #   GoatCounter API client (paging, rate limits)
│   ├── slack.js             #   the digest as a Slack message
│   └── dashboard/           #   the /metrics/ page (its own entry, styles and charts)
├── App.jsx                  # state machine wiring it all together
└── main.jsx
metrics/index.html           # the dashboard's HTML entry (its own build: vite.metrics.config.js)
scripts/metrics/             # collect.mjs, digest.mjs, sample.mjs (run by metrics.yml)
```

---

## Branding

Design tokens sampled from the live **alxafrica.com** site (July 2026), typeface
**Poppins** (bundled under `src/assets/fonts`, with a system-sans fallback for
scripts it does not cover, such as Arabic):

| Token | Hex | Use |
| --- | --- | --- |
| Deep Navy | `#03134F` / `#020B33` | hero banner, dark-mode surfaces |
| Cobalt | `#0452F0` (`#0345C9` for small text) | primary brand blue, CTAs, focus ring, the status card and *Catch up first* when behind |
| Lime | `#C4E878` / `#DAF2A7` | signature accent, chips, current-week highlight, focus ring on navy and cobalt, the medal |
| Violet | `#5F3DC4` | graded-milestone alerts, exams |
| Green | `#02B75E` | integrated projects, completed weeks |
| Amber | `#EAB308` | graded tests, the small *overdue* and *weeks behind* labels |
| Ink | `#1C1F2A` | body text on light |
| Off-white | `#F8F8F8` | page background (light) |

The header wordmark and the duotone learner portraits in the hero widget are the
official assets from alxafrica.com (this is an internal ALX learner tool).

Built for **375px+** smartphone browsers: 44px minimum tap targets, safe-area
insets, WCAG-AA text contrast in both themes, `prefers-reduced-motion` support,
and a theme-aware focus ring: cobalt on light surfaces, lime on navy and cobalt
ones. The hero is navy in both themes: mark such a surface `on-navy`. The status
card of a learner who is behind is cobalt in both: `on-cobalt`, which also gives
whatever sits on it the `on-cobalt:` variant. Native controls follow the app's
theme, not the phone's. Each setup step hands focus to the next card's heading,
and the milestone dialogue keeps focus inside it and hands it back when it closes.

---

## Link previews (one card per program)

LinkedIn, WhatsApp, X and Slack build a link's preview from Open Graph tags in
the HTML they are served, and never run JavaScript — so the app root can only
ever show one card. The root's card (`index.html`, `public/og-image.png`) names
the programs on offer. Each of them also has a tiny static page with a card of its
own: `share/da/` is *Data Analytics · 14 weeks*. The page of a program that is
switched off carries the root's card, so a post that already links there still
opens the app, and names nothing learners can't choose.

A milestone post links to the learner's program page; a person following it is
sent straight on to the app (JavaScript at once, a meta refresh after two
seconds without it, and a visible link). The service worker leaves `share/`
alone, so a share page can never be cached as the offline app shell.

The pages and images are generated, not hand-edited — `src/lib/sharePages.test.js`
fails if a committed page drifts from the generator, or `index.html` from the
root's card. After switching a program on or off, run it with `--images`:

```bash
npm run share:cards                 # rewrite public/share/*/index.html
npm run share:cards -- --images     # …and re-render every og-image.png (needs Playwright)
```

Images render an HTML template in headless Chromium with Poppins vendored under
`scripts/share-cards/fonts` (OFL), so they come out the same offline. If
`playwright` is not installed in the repo, set `PLAYWRIGHT_MODULE` to its path and
`CHROMIUM_PATH` to a browser binary. LinkedIn caches a card per URL: after
changing one, run the URL through LinkedIn's Post Inspector to refresh it.

---

## A note on the source CSVs

The bundled CSVs are the curricula as provided:

- **Data Analytics** — verbatim, with one surgical correction: the Week 12 graded
  cell in the original export contained an accidental duplicated paste of the
  project title ("…Maji NdogoIntegrated Project…"), fixed to the single title.
- **The two that are switched off** — sheets of their own self-paced workbook,
  exported cell-for-cell (columns A–E, blank rows kept; the parser skips them).

Edit a file in `src/data/` and re-run `npm run parser:check` to update a
curriculum. To add a program, drop its CSV in `src/data/`, register it in
`src/lib/programs.js` and `src/lib/schedule.js`, add its name to
`t.programs` in `src/i18n/translations.js`, and give it a block in the
verification script.
