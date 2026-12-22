#!/usr/bin/env node
/**
 * Sends the learner numbers to a Google Sheet: the tabs Weekly, Daily, Raw
 * counts and About (src/metrics/sheets.js), posted to the Apps Script web app
 * in scripts/metrics/sheets-webhook.gs, which rewrites them whole.
 *
 *   SHEETS_WEBHOOK_URL=… node scripts/metrics/sheets.mjs --dir metrics-data
 *   node scripts/metrics/sheets.mjs --dir metrics-data --dry-run   # print, don't send
 *   … --today 2026-10-16                                           # as if run that day
 *   … --now 2026-10-15T23:03:00Z                                   # as if run then
 *   … --force                                                      # send even if sent
 *
 * Sent once a week, like the Slack digest and on the same clock (West
 * Africa's, model.todayWAT): by the first run to start on a Friday there, or
 * the first after it when that one failed or was skipped. The last
 * week sent is kept in <dir>/sheets.json, which the workflow commits beside
 * the numbers.
 *
 * With no webhook, or no data collected yet, it says so and exits 0. The
 * webhook's address holds its token, so it is never printed.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { METRICS_FILE } from '../../src/metrics/config.js'
import { digestDue, readFile as readStored, todayWAT } from '../../src/metrics/model.js'
import { sheetExport } from '../../src/metrics/sheets.js'

const args = process.argv.slice(2)
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback)
const dir = opt('--dir', 'metrics-data')
// --now: as if run at that moment (an ISO time), for checking the schedule.
const today = opt('--today', todayWAT(args.includes('--now') ? new Date(opt('--now')) : new Date()))
const dryRun = args.includes('--dry-run')
const force = args.includes('--force') || process.env.FORCE === 'true'
const webhook = process.env.SHEETS_WEBHOOK_URL
const sentPath = join(dir, 'sheets.json')

const stored = readStored(await readFile(join(dir, METRICS_FILE), 'utf8').then(JSON.parse).catch(() => null))
if (!stored) {
  console.log('No metrics collected yet: nothing to send to Google Sheets.')
  process.exit(0)
}

const sheet = sheetExport(stored.days, today, { updatedAt: stored.updatedAt })
const sent = await readFile(sentPath, 'utf8').then((t) => JSON.parse(t).lastWeek).catch(() => null)
// The same rule as the digest's: a week later than the last one sent, or asked for again.
if (!dryRun && !digestDue(sent, sheet.week, force)) {
  console.log(`The Google Sheets export for the week of ${sheet.week.from} was already sent.`)
  process.exit(0)
}

const summary = sheet.tabs.map((t) => `${t.name} ${t.rows.length} rows`).join(', ')
if (dryRun || !webhook) {
  if (!webhook && !dryRun) console.log('SHEETS_WEBHOOK_URL is not set: printing the export instead of sending it.')
  console.log(`Week of ${sheet.week.from} to ${sheet.week.to}; days to ${sheet.through ?? 'none'}. ${summary}.`)
  for (const t of sheet.tabs) {
    console.log(`\n${t.name}\n${t.columns.map((c) => c.title).join(' | ')}`)
    for (const row of t.name === 'About' ? t.rows : t.rows.slice(-3)) console.log(row.join(' | '))
  }
  process.exit(0)
}

// Apps Script answers a post with a redirect to the script's reply, which
// fetch follows; the reply is JSON from the script, even when it refuses.
let res
let text = ''
try {
  res = await fetch(webhook, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: 1, tabs: sheet.tabs }),
    signal: AbortSignal.timeout(120_000),
  })
  text = await res.text()
} catch (error) {
  console.error(`Could not reach the Google Sheets script: ${error.name}${error.cause?.code ? ` (${error.cause.code})` : ''}`)
  process.exit(1)
}
let answer = null
try {
  answer = JSON.parse(text)
} catch {
  /* a Google sign-in or error page, not the script's reply */
}
if (!res.ok || answer?.ok !== true) {
  const why =
    typeof answer?.error === 'string'
      ? answer.error.slice(0, 300)
      : 'the reply was not the ALX Pace script\'s. Is it deployed as a web app with "Who has access: Anyone"?'
  console.error(`Google Sheets refused the export: ${res.status} ${why}`)
  process.exit(1)
}
const short = sheet.tabs.filter((t) => answer.written?.[t.name] !== t.rows.length).map((t) => t.name)
if (short.length) {
  console.error(`Google Sheets took the export, but did not write every row of: ${short.join(', ')}.`)
  process.exit(1)
}
await writeFile(sentPath, `${JSON.stringify({ lastWeek: sheet.week.from, sentAt: new Date().toISOString() }, null, 2)}\n`)
console.log(`Sent to Google Sheets, the week of ${sheet.week.from}: ${summary}.`)
