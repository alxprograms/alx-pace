/**
 * Learner-usage numbers: from GoatCounter's API response to the stored file,
 * and from the stored file to what the dashboard and the Slack digest say.
 *
 * Pure functions over plain data, shared by the Node collector, the weekly
 * digest and the dashboard (see config.js on the explicit `.js` imports).
 *
 * WHAT THE COUNTS MEAN
 * GoatCounter returns visitors per path per day. The app sends its pacing
 * snapshot at most once per device per day (src/lib/analytics.js), and each
 * snapshot names the learner's week, so a day's week events, added up, are
 * the devices that opened a program that day: "active learners". A learner
 * on two devices counts twice; one whose browser sends Do Not Track or
 * Global Privacy Control is not counted. App opens (`/`, `open-*`) are
 * GoatCounter visits: opens by one browser within 8 hours count once.
 * `clean-sheet-found-3` is a daily puzzle finished, with how many of its
 * three mistakes were found, and `select-xi-7-of-11` a daily SQL game finished,
 * with how many of the eleven were in the team. `cv-add-da-1` is a tap on "Add
 * to your CV" for DA-1 on the medal card, `cv-row-da-1` the same from the status
 * card, and `cv-note-saved` a note that began with that button and was saved in
 * the app it opens, which sends it. `job-guide` is a tap on "How to get a job".
 * All of these are numbers of their own, never part of the visits.
 *
 * THE STORED FILE (metrics.json on the `metrics` branch)
 *   { version: 1, site, updatedAt, firstDay, lastDay,
 *     days: { "2026-10-05": { "week-4-behind": 3, "week-4": 9, "/": 20, ... } } }
 * A day holds only non-zero counts; a day present with no keys is a day with
 * nothing counted. Days are GoatCounter's, in the site's time zone.
 */

export const STATUSES = ['behind', 'on-track', 'ahead']

/** A finished daily Clean Sheet, by how many of its three mistakes were found. */
const SHEET = /^clean-sheet-found-([0-3])$/
/** A finished daily Select XI, by how many were in the team: the goalkeeper, then up to ten called up. */
const TEAM = /^select-xi-([1-9]|1[01])-of-11$/
/** A tap on "Add to your CV", by where it was and the module finished, or the program for the whole of it. */
const CV_TAP = /^cv-(add|row)-(da|cc|gd)(-\d+)?$/
/** A note begun with that button and saved in the app it opens. */
const CV_SAVED = 'cv-note-saved'
/** A tap on "How to get a job". */
const JOB_GUIDE = 'job-guide'

/* ---------- dates: 'YYYY-MM-DD' strings, computed in UTC ---------- */

const DAY_MS = 86_400_000
const toTime = (day) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10))
const fromTime = (t) => new Date(t).toISOString().slice(0, 10)

/** A real calendar day as 'YYYY-MM-DD': '2026-02-30' is not one. */
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromTime(toTime(s)) === s
export const addDays = (day, n) => fromTime(toTime(day) + n * DAY_MS)
export const daysBetween = (from, to) => Math.round((toTime(to) - toTime(from)) / DAY_MS)
export const todayUTC = (now = new Date()) => now.toISOString().slice(0, 10)

/**
 * The calendar day in West Africa at `now`: the team's clock, UTC+1 all year
 * (no daylight saving), so a day there ends at 23:00 UTC. GoatCounter's days
 * are UTC's, an hour behind: the last hour of one of its days is the first
 * hour of the next day in West Africa.
 */
export const todayWAT = (now = new Date()) => todayUTC(new Date(now.getTime() + 3_600_000))

/** Every day from `from` to `to`, both included. */
export function dayRange(from, to) {
  const out = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/** The last Thursday before `day`: the day before a Friday, a week before a Thursday. */
export function thursdayBefore(day) {
  const weekday = new Date(toTime(day)).getUTCDay() // 0 = Sunday, 4 = Thursday
  return addDays(day, -(((weekday + 2) % 7) + 1))
}

/* ---------- GoatCounter → stored days ---------- */

/**
 * The name a path is stored under. Events come back without a slash
 * ("program-da"); the one pageview is "/". A stray leading slash on an event
 * is dropped, as GoatCounter itself does when it stores one.
 */
export function pathKey(hit) {
  const path = String(hit?.path ?? '').trim()
  if (hit?.event) return path.replace(/^\/+/, '')
  return path || '/'
}

/**
 * The days of one fetch, from `/api/v0/stats/hits?group=day` pages: every day
 * of the window, each with its non-zero counts. A day of the window that no
 * path reports is still listed, empty: nothing was counted that day.
 */
export function hitsToDays(hits, from, to) {
  const days = Object.fromEntries(dayRange(from, to).map((d) => [d, {}]))
  for (const hit of hits ?? []) {
    const key = pathKey(hit)
    if (!key) continue
    for (const stat of hit.stats ?? []) {
      const n = Number(stat?.daily) || 0
      if (!n || !(stat.day in days)) continue
      days[stat.day][key] = (days[stat.day][key] ?? 0) + n
    }
  }
  return days
}

/**
 * The stored days with a fresh fetch laid over them. Each fetched day replaces
 * the stored one whole, except the first day of the window, which a fetch
 * starting at UTC midnight may hold only part of: it fills a gap, and never
 * overwrites a day already stored.
 */
export function mergeDays(stored, fresh) {
  const out = { ...(stored ?? {}) }
  const freshDays = Object.keys(fresh).sort()
  freshDays.forEach((day, i) => {
    if (i === 0 && day in out) return
    out[day] = { ...fresh[day] }
  })
  return out
}

/** The stored file, made from its days. */
export function buildFile(days, { site, updatedAt }) {
  const sorted = Object.keys(days).sort()
  return {
    version: 1,
    site,
    updatedAt,
    firstDay: sorted[0] ?? null,
    lastDay: sorted.at(-1) ?? null,
    days: Object.fromEntries(sorted.map((d) => [d, sortKeys(days[d])])),
  }
}

const sortKeys = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)))

/**
 * Whether a stored file can be read: the wrong shape is treated as nothing
 * stored, so the collector rebuilds it from COLLECT_FROM rather than merge
 * into it, and the dashboard says it has no data rather than draw nonsense.
 * Only real days are kept, none after `until` when given (a day from the
 * future would stop the collector fetching until it came), and the first and
 * last day are worked out from them, never taken on trust.
 */
export function readFile(file, { until } = {}) {
  if (!file || file.version !== 1 || typeof file.days !== 'object' || file.days === null) return null
  const days = {}
  for (const [day, counts] of Object.entries(file.days)) {
    if (!isDay(day) || (until && day > until) || typeof counts !== 'object' || counts === null) continue
    days[day] = {}
    for (const [k, v] of Object.entries(counts)) {
      const n = Number(v)
      if (Number.isFinite(n) && n > 0) days[day][k] = n
    }
  }
  const sorted = Object.keys(days).sort()
  return {
    version: 1,
    site: typeof file.site === 'string' ? file.site : null,
    updatedAt: typeof file.updatedAt === 'string' && !Number.isNaN(Date.parse(file.updatedAt)) ? file.updatedAt : null,
    firstDay: sorted[0] ?? null,
    lastDay: sorted.at(-1) ?? null,
    days,
  }
}

/**
 * The last day of a stored file whose counts are complete: at the latest,
 * the day before the file was written, by West Africa's clock (todayWAT).
 * Each file also holds today so far, which would read as a drop. A run just
 * after midnight there (23:23 UTC), such as the Friday digest's, counts the
 * day before to its end in West Africa; GoatCounter's day runs an hour on, and
 * the next run to collect adds that hour.
 */
export function lastCompleteDay(file) {
  const written = file.updatedAt ? todayWAT(new Date(file.updatedAt)) : null
  return written && file.lastDay >= written ? addDays(written, -1) : file.lastDay
}

/**
 * Whether there are numbers to collect: a day has ended since the file was
 * written, on either clock. West Africa's day ends at 23:00 UTC, which is when
 * the digest and lastCompleteDay above move on; GoatCounter's an hour later.
 * So a day is collected once or twice, however often the job runs.
 */
export function collectDue(updatedAt, now = new Date()) {
  if (!updatedAt) return true
  const written = new Date(updatedAt)
  return todayWAT(written) !== todayWAT(now) || todayUTC(written) !== todayUTC(now)
}

/* ---------- stored days → what the dashboard and digest say ---------- */

/**
 * One day's counts, read into what they mean, for one program.
 *
 * The app has sent three sets of daily events (src/lib/analytics.js), and a
 * day can hold more than one while learners' apps update:
 *   from 20 Jul 2026  week-4, status-behind
 *   from 4 Oct 2026   program-da, week-4, status-behind
 *   from Oct 2026     week-4-behind, alone
 * Each sends exactly one week event a day for every active learner, plain or
 * with the pace, so a program's week events added up are its active
 * learners in every era. Data Analytics' weeks are bare (`week-N`); the other
 * programs' are prefixed (`gd-week-13.5`).
 *
 * `status-*` names no program. It is read as Data Analytics', which was all
 * there was until 4 Oct: Creative Tech was offered from 4 to 7 Oct, and its
 * few learners' paces from those days are in it.
 */
export function readDay(counts = {}, program = 'da') {
  const prefix = program === 'da' ? '' : `${program}-`
  const weekRe = new RegExp(`^${prefix}week-(\\d+(?:\\.\\d+)?)(?:-(${STATUSES.join('|')}))?$`)
  const status = Object.fromEntries(STATUSES.map((s) => [s, program === 'da' ? (counts[`status-${s}`] ?? 0) : 0]))
  const weeks = {}
  const weekStatus = {}
  const paths = {}
  const sheets = { finished: 0, solved: 0, mistakes: 0 }
  const teams = { finished: 0, full: 0, called: 0 }
  const cv = { taps: 0, saved: 0 }
  let jobGuide = 0
  for (const [key, n] of Object.entries(counts)) {
    const found = SHEET.exec(key)?.[1]
    if (found) {
      sheets.finished += n
      sheets.solved += found === '3' ? n : 0
      sheets.mistakes += Number(found) * n
      continue
    }
    const inTeam = TEAM.exec(key)?.[1]
    if (inTeam) {
      teams.finished += n
      teams.full += inTeam === '11' ? n : 0
      teams.called += (Number(inTeam) - 1) * n
      continue
    }
    if (CV_TAP.test(key)) {
      cv.taps += n
      continue
    }
    if (key === CV_SAVED) {
      cv.saved += n
      continue
    }
    if (key === JOB_GUIDE) {
      jobGuide += n
      continue
    }
    paths[key] = n
    const m = weekRe.exec(key)
    if (!m) continue
    const week = m[1]
    weeks[week] = (weeks[week] ?? 0) + n
    if (m[2]) {
      weekStatus[week] ??= { behind: 0, 'on-track': 0, ahead: 0 }
      weekStatus[week][m[2]] += n
      status[m[2]] += n
    }
  }
  return {
    active: Object.values(weeks).reduce((a, b) => a + b, 0),
    // GoatCounter's own count: every path's visits, events included, all but
    // the finished daily games and the steps towards a CV or a job. They came
    // five months into the count, and left in, they would read as more visits
    // rather than as themselves.
    visits: Object.values(paths).reduce((a, b) => a + b, 0),
    paths,
    // Daily Clean Sheets finished, how many of those had all three mistakes
    // found, and the mistakes found in all of them. Every program's, and
    // anyone's who opened a shared sheet.
    sheets,
    // Daily Select XI teams finished, how many of those were a full XI, and the
    // players called up in all of them, goalkeepers left out: the same three
    // numbers as in a learner's own record.
    teams,
    // Taps on "Add to your CV", and the notes those became. Not learners: one may
    // tap twice, or save the next day.
    cv,
    // Taps on "How to get a job", as above.
    jobGuide,
    status,
    weeks,
    weekStatus,
    opens: counts['/'] ?? 0,
    installed: counts['open-installed'] ?? 0,
    browser: counts['open-browser'] ?? 0,
  }
}

/** The days from `from` to `to`, each read for `program`, zero where nothing is stored. */
export function series(days, from, to, program = 'da') {
  return dayRange(from, to).map((day) => ({ day, ...readDay(days[day], program) }))
}

const sum = (rows, pick) => rows.reduce((a, r) => a + pick(r), 0)
const share = (part, whole) => (whole > 0 ? part / whole : null)

/** Weeks in course order: "2" before "10", "13.5" between "13" and "14". */
export const byWeek = (a, b) => Number(a) - Number(b)

/**
 * A stretch of days summed up, in exact counts: learner-days (one learner on
 * one day), the busiest day, the pace mix, installed share, where learners
 * are by week, and the same by week and pace where the combined events have
 * been counted.
 */
export function summarize(rows) {
  const n = rows.length
  const learnerDays = sum(rows, (r) => r.active)
  const statusTotals = Object.fromEntries(STATUSES.map((s) => [s, sum(rows, (r) => r.status[s])]))
  const statusAll = Object.values(statusTotals).reduce((a, b) => a + b, 0)
  const weeks = {}
  const weekStatus = {}
  for (const r of rows) {
    for (const [w, c] of Object.entries(r.weeks)) weeks[w] = (weeks[w] ?? 0) + c
    for (const [w, by] of Object.entries(r.weekStatus)) {
      weekStatus[w] ??= { behind: 0, 'on-track': 0, ahead: 0 }
      for (const s of STATUSES) weekStatus[w][s] += by[s]
    }
  }
  const installed = sum(rows, (r) => r.installed)
  const browser = sum(rows, (r) => r.browser)
  const peak = rows.reduce((best, r) => (r.active > (best?.active ?? -1) ? r : best), null)
  const paths = {}
  for (const r of rows) for (const [p, c] of Object.entries(r.paths ?? {})) paths[p] = (paths[p] ?? 0) + c
  return {
    days: n,
    visits: sum(rows, (r) => r.visits ?? 0),
    paths,
    sheets: {
      finished: sum(rows, (r) => r.sheets.finished),
      solved: sum(rows, (r) => r.sheets.solved),
      mistakes: sum(rows, (r) => r.sheets.mistakes),
    },
    teams: {
      finished: sum(rows, (r) => r.teams.finished),
      full: sum(rows, (r) => r.teams.full),
      called: sum(rows, (r) => r.teams.called),
    },
    cv: { taps: sum(rows, (r) => r.cv.taps), saved: sum(rows, (r) => r.cv.saved) },
    jobGuide: sum(rows, (r) => r.jobGuide),
    learnerDays,
    peak: peak && peak.active > 0 ? { day: peak.day, active: peak.active } : null,
    // Unique learners: nothing identifies a learner from one day to the next,
    // so over several days only a range, of the learners counted. At least the
    // most on any one day (each counted once a day, in each browser), at most
    // one per learner-day. They meet when every learner counted was on one day.
    unique: { atLeast: peak && peak.active > 0 ? peak.active : 0, atMost: learnerDays },
    status: statusTotals,
    statusShare: Object.fromEntries(STATUSES.map((s) => [s, share(statusTotals[s], statusAll)])),
    installed,
    browser,
    installedShare: share(installed, installed + browser),
    opens: sum(rows, (r) => r.opens),
    weeks,
    weekStatus,
    hasWeekStatus: Object.keys(weekStatus).length > 0,
  }
}

/**
 * The weekly rhythm: average learners on each weekday, Monday first, with the
 * busiest and the quietest. Null until every weekday has been seen twice (one
 * Monday is an anecdote, not a rhythm) or when the days don't differ. A
 * busiest or quietest shared by two weekdays is null: naming one would be
 * wrong.
 */
export function weekdayPattern(rows) {
  const totals = Array(7).fill(0)
  const seen = Array(7).fill(0)
  for (const r of rows) {
    const weekday = (new Date(`${r.day}T00:00:00Z`).getUTCDay() + 6) % 7
    totals[weekday] += r.active
    seen[weekday] += 1
  }
  if (seen.some((n) => n < 2)) return null
  const avg = totals.map((t, i) => t / seen[i])
  const max = Math.max(...avg)
  const min = Math.min(...avg)
  if (max === min) return null
  const only = (v) => (avg.filter((a) => a === v).length === 1 ? avg.indexOf(v) : null)
  const busiest = only(max)
  const quietest = only(min)
  return busiest == null && quietest == null ? null : { avg, busiest, quietest }
}

/**
 * The course week where being behind is most common, among weeks with at
 * least `minimum` learner-days of pace counted (fewer is a handful of people,
 * and a share of a handful says little). Ties go to the earlier week.
 */
export function mostBehindWeek(weekStatus, minimum = 10) {
  let best = null
  for (const [week, by] of Object.entries(weekStatus).sort(([a], [b]) => byWeek(a, b))) {
    const total = STATUSES.reduce((a, s) => a + by[s], 0)
    if (total < minimum || by.behind === 0) continue
    const shareBehind = by.behind / total
    if (!best || shareBehind > best.share) best = { week, share: shareBehind }
  }
  return best
}

/**
 * GoatCounter's dashboard lists its top `limit` paths (10 unless changed in
 * its settings) and says "N out of M visits shown": N is what those paths
 * hold, M is every visit. The same for a stretch of days here.
 */
export function shownVisits(paths, limit = 10) {
  return Object.values(paths)
    .sort((a, b) => b - a)
    .slice(0, limit)
    .reduce((a, b) => a + b, 0)
}

/**
 * What the visits were: app opens (the page view), how the app was opened,
 * and the daily week-and-pace events (program, week and pace, in every set
 * the app has sent). Anything else, such as a test hit, is `other`.
 */
export function visitKinds(paths) {
  const kinds = { opens: 0, howOpened: 0, weekPace: 0, other: 0 }
  for (const [p, n] of Object.entries(paths)) {
    if (p === '/') kinds.opens += n
    else if (p.startsWith('open-')) kinds.howOpened += n
    else if (/^(program-|status-|(?:[a-z]+-)?week-)/.test(p)) kinds.weekPace += n
    else kinds.other += n
  }
  return kinds
}

/**
 * The first day on record on which `count` found anything, or null when none
 * has: `countedSince(days, (d) => d.sheets.finished)`.
 */
export const countedSince = (days, count) =>
  Object.keys(days)
    .filter((day) => count(readDay(days[day])) > 0)
    .sort()[0] ?? null

/** The change from `before` to `after` as a fraction (0.12 = +12%); null with nothing before. */
export const change = (after, before) => (before > 0 ? (after - before) / before : null)

/**
 * The Friday digest: the last full Friday-to-Thursday week before `today`,
 * the day in West Africa it is posted (todayWAT), and the week before it to
 * compare with. `program` as in readDay.
 */
export function weeklyDigest(days, today, program = 'da') {
  const to = thursdayBefore(today)
  const from = addDays(to, -6)
  const rows = series(days, from, to, program)
  const week = summarize(rows)
  const prior = summarize(series(days, addDays(from, -7), addDays(from, -1), program))
  const topWeeks = Object.entries(week.weeks)
    .sort(([wa, a], [wb, b]) => b - a || byWeek(wa, wb))
    .slice(0, 3)
    .map(([w, learnerDays]) => ({ week: w, learnerDays }))
  // Every visit since counting began, to the last complete day (yesterday):
  // the running total, which GoatCounter's own page shows over all its days.
  // On a Friday that is the week's Thursday; a digest posted later, or posted
  // again, still counts every day so far. `through` is the last day on record:
  // before `asOf` only when collecting has stopped, and then the total isn't
  // "so far".
  const asOf = addDays(today, -1)
  const onRecord = Object.keys(days).filter((d) => isDay(d) && d <= asOf).sort()
  const since = onRecord[0] ?? null
  const through = onRecord.at(-1) ?? null
  const all = summarize(since ? series(days, since, through, program) : [])
  return {
    from,
    to,
    program,
    since,
    through,
    asOf,
    visitsTotal: all.visits,
    visits: week.visits,
    visitsChange: change(week.visits, prior.visits),
    learnerDays: week.learnerDays,
    learnerDaysChange: change(week.learnerDays, prior.learnerDays),
    unique: week.unique,
    uniqueTotal: all.unique,
    peak: week.peak,
    // Days that share the peak: more than one, and no single day was busiest.
    peakDays: week.peak ? rows.filter((r) => r.active === week.peak.active).length : 0,
    status: week.status,
    statusShare: week.statusShare,
    installed: week.installed,
    browser: week.browser,
    installedShare: week.installedShare,
    topWeeks,
    hasData: week.learnerDays > 0 || week.opens > 0,
  }
}

/**
 * Whether the weekly digest should be posted: its week is later than the last
 * one posted (`posted`, that week's first day, or null for none yet), or it is
 * asked for again.
 */
export const digestDue = (posted, digest, force = false) => force || !posted || posted < digest.from
