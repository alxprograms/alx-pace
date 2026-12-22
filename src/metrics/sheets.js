/**
 * The Google Sheets export: the stored numbers as tabs of rows, for a
 * teammate's own pivots and charts. Sent once a week, with the Slack digest,
 * by scripts/metrics/sheets.mjs to the Apps Script web app in
 * scripts/metrics/sheets-webhook.gs, which rewrites each tab whole.
 *
 * Every number is an exact count, as on the dashboard and in the digest:
 * learners on one day, learner-days over several, unique learners as a
 * range. Each column says what it holds (`date`, `number` or `text`), so the
 * sheet never has to guess: a GoatCounter path is text even when it looks
 * like a number, a date or a formula.
 *
 * Runs in plain Node as well as under Vite, so imports name their `.js`
 * (see config.js).
 */
import { DASHBOARD_URL } from './config.js'
import { addDays, isDay, readDay, summarize, series, thursdayBefore } from './model.js'

/** The tabs the export writes, in order; the Apps Script leaves every other tab alone. */
export const TABS = ['Weekly', 'Daily', 'Raw counts', 'About']

const col = (title, type = 'number') => ({ title, type })

const WEEKLY = [
  col('Week from (Friday)', 'date'),
  col('Week to (Thursday)', 'date'),
  col('Days on record'),
  col('Visits'),
  col('Page views'),
  col('Learner-days'),
  col('Unique learners, at least'),
  col('Unique learners, at most'),
  col('Behind (learner-days)'),
  col('On track (learner-days)'),
  col('Ahead (learner-days)'),
  col('Opened from the home screen'),
  col('Opened in a browser'),
]

const DAILY = [
  col('Date', 'date'),
  col('Weekday', 'text'),
  col('Visits'),
  col('Page views'),
  col('Learners'),
  col('Behind'),
  col('On track'),
  col('Ahead'),
  col('Opened from the home screen'),
  col('Opened in a browser'),
]

const RAW = [col('Date', 'date'), col('Path', 'text'), col('Count')]

const ABOUT = [col('What', 'text'), col('What it means', 'text')]

const fmtDay = (day, opts) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts })
const longDay = (day) => fmtDay(day, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
const fmtWAT = (iso) =>
  `${new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} West Africa Time`

/** The Friday that starts the Friday-to-Thursday week holding `day`. */
export const fridayOf = (day) => addDays(thursdayBefore(day), 1)

/**
 * The export as it would be sent on `today`, the day in West Africa
 * (model.todayWAT), like the digest: every day on record up to yesterday, and
 * every Friday-to-Thursday week up to the last full one, which is `week`, the
 * week the send is recorded under. `updatedAt` is when the numbers were
 * collected (the stored file's). Data Analytics' learners, as on the
 * dashboard; visits and the raw counts are all of Pace.
 */
export function sheetExport(days, today, { program = 'da', updatedAt = null } = {}) {
  const asOf = addDays(today, -1)
  const onRecord = Object.keys(days)
    .filter((d) => isDay(d) && d <= asOf)
    .sort()
  const weekTo = thursdayBefore(today)
  const week = { from: addDays(weekTo, -6), to: weekTo }

  const weekly = []
  if (onRecord.length) {
    for (let from = fridayOf(onRecord[0]); from <= week.from; from = addDays(from, 7)) {
      const to = addDays(from, 6)
      const s = summarize(series(days, from, to, program))
      weekly.push([
        from,
        to,
        onRecord.filter((d) => d >= from && d <= to).length,
        s.visits,
        s.opens,
        s.learnerDays,
        s.unique.atLeast,
        s.unique.atMost,
        s.status.behind,
        s.status['on-track'],
        s.status.ahead,
        s.installed,
        s.browser,
      ])
    }
  }

  const daily = onRecord.map((day) => {
    const r = readDay(days[day], program)
    return [day, fmtDay(day, { weekday: 'long' }), r.visits, r.opens, r.active, r.status.behind, r.status['on-track'], r.status.ahead, r.installed, r.browser]
  })

  const raw = onRecord.flatMap((day) =>
    Object.keys(days[day])
      .sort()
      .map((path) => [day, path, days[day][path]]),
  )

  const first = onRecord[0]
  const through = onRecord.at(-1)
  const about = [
    ['Collected', updatedAt ? fmtWAT(updatedAt) : 'not known'],
    [
      'Days',
      first
        ? `${longDay(first)} to ${longDay(through)}. Days are GoatCounter's, which are UTC days: each runs from 01:00 to 01:00 West Africa Time. A day collected just after midnight West Africa Time is missing its last hour; the next export, which rewrites every row, adds it.`
        : 'Nothing collected yet.',
    ],
    ['Weekly', 'One row per week, Friday to Thursday, as in the Slack digest, up to the last full week. Days on record is how many of its days were collected: counting began on Monday 20 July 2026.'],
    ['Daily', 'One row per day collected, up to yesterday.'],
    [
      'Raw counts',
      'Every count GoatCounter returned, by day and path, for all of Pace. "/" is the app opening (a page view); open-installed and open-browser are how it was opened; week-4-behind is one learner\'s daily week and pace (gd-week-…, cc-week-… for Creative Tech). Versions of the app before 11 October 2026 sent the week and the pace as separate events (week-4, status-behind), with program-da from 4 October. The other tabs are counted from these.',
    ],
    ['Visits', "GoatCounter's own count: every page view and event it recorded for Pace, all programs. A learner's first open of the day makes three visits."],
    ['Page views', 'The app being opened. Opens from one browser within 8 hours of each other count once.'],
    [
      'Learners',
      'Data Analytics learners on that day: a browser with a course under way that opened Pace, counted once however often it was opened. A learner in two browsers counts twice, and so can one who opens Pace either side of midnight. In versions of the app before 11 October 2026, learners sharing a network and a kind of browser could be counted as one. Learners whose browser asks not to be tracked are not counted.',
    ],
    ['Learner-days', 'One learner on one day, added up over the week. Not unique learners: one learner on five days is five learner-days.'],
    [
      'Unique learners, at least / at most',
      'Nothing identifies a learner from one day to the next, so over a week there is only a range for the learners counted: at least the most counted on any one day of it, at most its learner-days. Counted as in Learners, above: two browsers count as two, and learners who asked not to be tracked are in neither number.',
    ],
    [
      'Behind / On track / Ahead',
      'Learners (Daily) or learner-days (Weekly) by pace, worked out from the lessons they have ticked. Versions of the app before 11 October 2026 sent the pace apart from the week, and without naming the program, so where learners still had one the three can add up to a little more or less than the learners.',
    ],
    ['Opened from the home screen / in a browser', 'How the app was opened: installed to the home screen, or in a browser tab. GoatCounter visits, like page views.'],
    ['Every number', 'An exact count, never an average.'],
    ['Rewritten', 'Once a week, on Friday, the export rewrites these four tabs whole. Build your own tabs and charts from them: anything typed into these four is replaced.'],
    ['Dashboard', DASHBOARD_URL],
  ]

  return {
    week,
    asOf,
    through: through ?? null,
    tabs: [
      { name: 'Weekly', columns: WEEKLY, rows: weekly },
      { name: 'Daily', columns: DAILY, rows: daily },
      { name: 'Raw counts', columns: RAW, rows: raw },
      { name: 'About', columns: ABOUT, rows: about },
    ],
  }
}
