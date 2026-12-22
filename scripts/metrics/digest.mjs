#!/usr/bin/env node
/**
 * Posts the weekly digest to Slack: last Friday to Thursday's visits,
 * learners, pace mix and busiest weeks, compared with the week before.
 *
 *   SLACK_WEBHOOK_URL=… node scripts/metrics/digest.mjs --dir metrics-data
 *   node scripts/metrics/digest.mjs --dir metrics-data --dry-run   # print, don't post
 *   … --today 2026-10-16                                           # as if run that day
 *   … --now 2026-10-15T23:03:00Z                                   # as if run then
 *   … --force                                                      # post even if posted
 *
 * Its day is West Africa's (model.todayWAT), so the run at 00:03 there on a
 * Friday (23:03 UTC on the Thursday) posts the week that has just ended. Run
 * again every morning after the collector, it posts each week once: on the
 * Friday, or on the first run after it when that one failed, was skipped or
 * ran late. The last week posted is kept in <dir>/digest.json, which the
 * workflow commits beside the numbers.
 *
 * With no webhook, or no data collected yet, it says so and exits 0.
 *
 * With a password on the numbers (DASHBOARD_PASSWORD, see io.mjs) it posts the
 * same message to Slack, and keeps the numbers out of its log, which is as
 * public as the repository.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { METRICS_FILE } from '../../src/metrics/config.js'
import { digestDue, readFile as readStored, todayWAT, weeklyDigest } from '../../src/metrics/model.js'
import { digestMessage } from '../../src/metrics/slack.js'
import { dashboardPassword, readMetrics } from './io.mjs'

const args = process.argv.slice(2)
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const dir = opt('--dir', 'metrics-data')
// --now: as if run at that moment (an ISO time), for checking the schedule.
const today = opt('--today', todayWAT(args.includes('--now') ? new Date(opt('--now')) : new Date()))
const dryRun = args.includes('--dry-run')
const force = args.includes('--force') || process.env.FORCE === 'true'
const webhook = process.env.SLACK_WEBHOOK_URL
const postedPath = join(dir, 'digest.json')

const { file, lock, opened } = await readMetrics(join(dir, METRICS_FILE), dashboardPassword())
if (!opened) throw new Error('DASHBOARD_PASSWORD does not open metrics.json: run collect.mjs first, which locks it with the new password.')
const stored = readStored(file)
if (!stored) {
  console.log('No metrics collected yet: no digest to send.')
  process.exit(0)
}

const digest = weeklyDigest(stored.days, today)
const posted = await readFile(postedPath, 'utf8').then((t) => JSON.parse(t).lastWeek).catch(() => null)
if (!dryRun && !digestDue(posted, digest, force)) {
  console.log(`Nothing to post: the last week posted began ${posted}, and the last full week, from ${digest.from}, is no later.`)
  process.exit(0)
}

const message = digestMessage(digest)
if (dryRun || !webhook) {
  if (!webhook && !dryRun) console.log(`SLACK_WEBHOOK_URL is not set: ${lock ? 'no digest posted.' : 'printing the digest instead of posting it.'}`)
  if (dryRun || !lock) console.log(JSON.stringify(message, null, 2))
  process.exit(0)
}

const res = await fetch(webhook, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(message),
})
if (!res.ok) {
  // Slack answers in plain text ("invalid_payload", "no_service"); the URL,
  // which is the secret, is never printed.
  console.error(`Slack refused the digest: ${res.status} ${(await res.text()).slice(0, 200)}`)
  process.exit(1)
}
await writeFile(postedPath, `${JSON.stringify({ lastWeek: digest.from, postedAt: new Date().toISOString() }, null, 2)}\n`)
console.log(lock ? `Posted the week from ${digest.from}.` : `Posted: ${message.text}`)
