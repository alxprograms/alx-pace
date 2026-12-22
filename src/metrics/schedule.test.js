import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { execFile } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { stringifyFile } from '../../scripts/metrics/io.mjs'
import { buildFile, dayRange, todayWAT } from './model.js'

/*
  The numbers job's schedule, end to end. GitHub starts scheduled runs hours
  late, and drops some, so nothing may count on a run coming at its time. The
  runs, read from metrics.yml, are close together, and whichever comes first
  after a day ends collects it and, on a Friday, posts the week just ended,
  once. The model's tests cover the dates; this holds the wiring between the
  crons and the scripts' own day (todayWAT, not UTC's, which would post the
  week before at 23:23 UTC).
*/

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const WORKFLOW = readFileSync(join(ROOT, '.github/workflows/metrics.yml'), 'utf8')
const CRONS = [...WORKFLOW.matchAll(/cron:\s*'([^']+)'/g)].map((m) => m[1].split(/\s+/))
const HOUR = 3_600_000
const two = (n) => n.padStart(2, '0')

/** Every time the job is set to run in the week of Monday 12 Oct 2026, in order. */
const SET_FOR = CRONS.flatMap(([minute, hours, , , weekday]) =>
  dayRange('2026-10-12', '2026-10-18')
    .filter((day) => weekday === '*' || new Date(`${day}T00:00:00Z`).getUTCDay() === Number(weekday))
    .flatMap((day) => hours.split(',').map((hour) => Date.parse(`${day}T${two(hour)}:${two(minute)}:00Z`))),
).sort((a, b) => a - b)

/** GoatCounter, with 7 visits a day on each path, and Slack, each saying so when asked. */
const NETWORK = `data:text/javascript,${encodeURIComponent(`globalThis.fetch = async (url) => {
  if (String(url).includes('slack')) return console.log('[Slack]'), new Response('ok')
  console.log('[GoatCounter]')
  const { searchParams: q } = new URL(url)
  const stats = []
  for (let t = Date.parse(q.get('start').slice(0, 10)); t <= Date.parse(q.get('end').slice(0, 10)); t += 864e5) stats.push({ day: new Date(t).toISOString().slice(0, 10), daily: 7 })
  return new Response(JSON.stringify({ more: false, hits: [{ path: '/', event: false, path_id: 1, stats }, { path: 'week-4-on-track', event: true, path_id: 2, stats }] }))
}`)}`

describe('the numbers job’s schedule', () => {
  const run = promisify(execFile)
  let dir

  // Thursday 15 Oct: collected that morning, with the week before already in Slack.
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'alx-schedule-'))
    const days = Object.fromEntries(dayRange('2026-10-02', '2026-10-15').map((d) => [d, { '/': 3, 'week-4-on-track': 1 }]))
    await writeFile(join(dir, 'metrics.json'), stringifyFile(buildFile(days, { site: 'alxpace', updatedAt: '2026-10-15T05:23:00Z' })))
    await writeFile(join(dir, 'digest.json'), JSON.stringify({ lastWeek: '2026-10-02' }))
  })
  afterEach(() => rm(dir, { recursive: true, force: true }))

  /** Runs the job's two scripts at `now`, as the workflow does; what it asked, in order. */
  const job = async (now, { byHand = false } = {}) => {
    const env = { PATH: process.env.PATH, GOATCOUNTER_API_KEY: 'key', SLACK_WEBHOOK_URL: 'https://hooks.slack.com/x', SCHEDULED: String(!byHand) }
    let log = ''
    for (const script of ['collect', 'digest']) {
      const { stdout } = await run(process.execPath, ['--import', NETWORK, `scripts/metrics/${script}.mjs`, '--dir', dir, '--now', now], { cwd: ROOT, env })
      log += stdout
    }
    return { asked: log.match(/(?<=\[)(Slack|GoatCounter)(?=\])/g) ?? [], log }
  }

  it('is set to run at least every three hours, and just after midnight on a Friday in West Africa', () => {
    SET_FOR.slice(1).forEach((t, i) => expect(t - SET_FOR[i]).toBeLessThanOrEqual(3 * HOUR))
    const friday = SET_FOR.find((t) => todayWAT(new Date(t)) === '2026-10-16')
    expect(friday - Date.parse('2026-10-16T00:00:00+01:00')).toBeLessThan(HOUR)
  })

  it('tells the collector which runs are scheduled: those are the ones that may stop early', () => {
    expect(WORKFLOW).toMatch(/^ +SCHEDULED: \$\{\{ github\.event_name == 'schedule' \}\}$/m)
  })

  it('posts the week from the first run on the Friday, and does each day’s work once', async () => {
    expect((await job('2026-10-15T20:23:00Z')).asked).toEqual([])
    const friday = await job('2026-10-15T23:23:00Z')
    expect(friday.asked).toEqual(['GoatCounter', 'Slack'])
    expect(friday.log).toContain('week of 9 Oct – 15 Oct 2026:')
    // GoatCounter's Thursday ends an hour later: one more collection, for that hour.
    expect((await job('2026-10-16T02:23:00Z')).asked).toEqual(['GoatCounter'])
    expect((await job('2026-10-16T05:23:00Z')).asked).toEqual([])
  })

  it('does all of it in one run when GitHub starts none until the morning', async () => {
    const late = await job('2026-10-16T09:10:00Z')
    expect(late.asked).toEqual(['GoatCounter', 'Slack'])
    expect(late.log).toContain('week of 9 Oct – 15 Oct 2026:')
    expect((await job('2026-10-16T09:40:00Z')).asked).toEqual([])
  })

  it('collects whenever it is run by hand', async () => {
    expect((await job('2026-10-15T20:23:00Z', { byHand: true })).asked).toEqual(['GoatCounter'])
  })
})
