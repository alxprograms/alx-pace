#!/usr/bin/env node
/**
 * Collects learner-usage counts from GoatCounter into metrics.json.
 *
 *   GOATCOUNTER_API_KEY=… node scripts/metrics/collect.mjs --dir metrics-data
 *   … --scheduled                  # as a scheduled run: only if there is something to collect
 *   … --now 2026-10-15T23:23:00Z   # as if run then
 *
 * Reads <dir>/metrics.json if there is one, fetches the last REFETCH_DAYS days
 * again (or everything since COLLECT_FROM on the first run), lays them over
 * what is stored and writes the file back. Run every three hours by
 * .github/workflows/metrics.yml, which commits the file to the `metrics` branch.
 *
 * A scheduled run (SCHEDULED=true from the workflow) stops there unless a day
 * has ended since the file was written (model.collectDue), or the file isn't
 * locked as it should be now. So the first one after a day ends collects it,
 * however late GitHub starts it, and the others ask GoatCounter for nothing and
 * commit nothing.
 *
 * With no API key it says so and exits 0: until the owner adds the secret, the
 * scheduled job is a no-op rather than a red run every time.
 *
 * With DASHBOARD_PASSWORD set, the file is locked with it (io.mjs), and the
 * first run after a change of password collects every day again: the numbers
 * stored under the old one can't be opened.
 */
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { COLLECT_FROM, GOATCOUNTER_SITE, METRICS_FILE, REFETCH_DAYS } from '../../src/metrics/config.js'
import { addDays, buildFile, collectDue, hitsToDays, mergeDays, readDay, readFile as readStored, todayUTC } from '../../src/metrics/model.js'
import { fetchDailyHits } from '../../src/metrics/goatcounter.js'
import { dashboardPassword, readMetrics, writeMetrics } from './io.mjs'

const args = process.argv.slice(2)
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const dir = opt('--dir', 'metrics-data')
// --now: as if run at that moment (an ISO time), for checking the schedule.
const now = new Date(opt('--now', Date.now()))
const scheduled = args.includes('--scheduled') || process.env.SCHEDULED === 'true'
const token = process.env.GOATCOUNTER_API_KEY
const site = process.env.GOATCOUNTER_SITE || GOATCOUNTER_SITE

if (!token) {
  console.log('GOATCOUNTER_API_KEY is not set: nothing collected. Add it as a repository secret to start.')
  process.exit(0)
}

const path = join(dir, METRICS_FILE)
const to = todayUTC(now)
const { file: saved, lock, opened, locked } = await readMetrics(path, dashboardPassword())
if (!opened) console.log('The stored numbers are locked with another password: collecting every day again.')
// Days after today are dropped on reading: one would stop every later fetch.
const stored = readStored(saved, { until: to })
if (scheduled && stored && locked === Boolean(lock) && !collectDue(stored.updatedAt, now)) {
  console.log(`Nothing to collect: no day has ended since the last collection, at ${stored.updatedAt}.`)
  process.exit(0)
}
const from = stored?.lastDay
  ? [addDays(stored.lastDay, -REFETCH_DAYS), COLLECT_FROM].sort().at(-1)
  : COLLECT_FROM

console.log(`Fetching ${site} from ${from} to ${to}${stored ? ` (stored up to ${stored.lastDay})` : ' (nothing stored yet)'}`)
const hits = await fetchDailyHits({ site, token, from, to })
const days = mergeDays(stored?.days, hitsToDays(hits, from, to))
const file = buildFile(days, { site, updatedAt: now.toISOString() })

await mkdir(dir, { recursive: true })
await writeMetrics(path, file, lock)
const before = addDays(to, -1)
const learners = `${before}: ${readDay(file.days[before] ?? {}).active} active Data Analytics learners.`
// The run's log is as public as the repository: no learner numbers in it once they are locked.
console.log(`${hits.length} paths, ${Object.keys(file.days).length} days stored. ${lock ? 'Locked with the password.' : learners}`)
