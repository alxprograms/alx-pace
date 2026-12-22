import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stringifyFile } from '../../scripts/metrics/io.mjs'
import { isLocked, keyFor, lock, newSalt, unlock } from './lock.js'
import { addDays, buildFile, dayRange, todayUTC } from './model.js'

/*
  The password on the numbers, where a mistake would cost most: the nightly
  job itself, run as the workflow runs it, with GoatCounter answered here.
  metrics.json and the job's log can both be read by anyone.
*/

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const PASSWORD = 'plum tractor sixty owls'
const YESTERDAY = addDays(todayUTC(), -1)
const COLLECT_FROM = '2026-07-20'

/** GoatCounter's answer, whatever the days asked for: 41 learners yesterday. */
const HITS = { more: false, hits: [{ path: 'week-4-on-track', event: true, path_id: 1, stats: [{ day: YESTERDAY, daily: 41 }] }] }
const GOATCOUNTER = `data:text/javascript,${encodeURIComponent(`globalThis.fetch = async () => new Response(${JSON.stringify(JSON.stringify(HITS))})`)}`

/** The numbers as they are stored today, in public: 7 learners a day for a month. */
const STORED = buildFile(
  Object.fromEntries(dayRange(addDays(YESTERDAY, -30), YESTERDAY).map((d) => [d, { '/': 9, 'week-4-on-track': 7 }])),
  { site: 'alxpace', updatedAt: `${YESTERDAY}T05:23:00Z` },
)

let dir
let path

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'alx-password-'))
  path = join(dir, 'metrics.json')
  await writeFile(path, stringifyFile(STORED))
})
afterEach(() => rm(dir, { recursive: true, force: true }))

/** Runs one of the job's scripts with the secrets given; never throws. */
const run = (script, password, ...args) =>
  new Promise((resolve) => {
    const env = { PATH: process.env.PATH, GOATCOUNTER_API_KEY: 'key', ...(password != null && { DASHBOARD_PASSWORD: password }) }
    execFile(process.execPath, ['--import', GOATCOUNTER, `scripts/metrics/${script}.mjs`, '--dir', dir, ...args], { cwd: ROOT, env }, (error, stdout, stderr) =>
      resolve({ code: error?.code ?? 0, log: stdout + stderr, stdout }),
    )
  })
const stored = () => readFile(path, 'utf8')
const opened = async (password) => {
  const file = JSON.parse(await stored())
  return JSON.parse(await unlock(file, await keyFor(password, file)))
}

describe('a locked file', () => {
  const salt = { ...newSalt(), iterations: 1000 }

  it('opens with its password, however it was pasted, and with no other', async () => {
    const file = await lock('{"days":{}}', await keyFor(PASSWORD, salt), salt)
    expect(isLocked(file)).toBe(true)
    expect(await unlock(file, await keyFor(`  ${PASSWORD}\n`, file))).toBe('{"days":{}}')
    expect(await unlock(file, await keyFor('plum tractor sixty owl', file))).toBeNull()
    expect(await unlock(file, 'not a key')).toBeNull()
  })
})

describe('the nightly job, given a password', () => {
  it('locks the numbers already stored, with the new ones, and logs none of them', async () => {
    const { code, log } = await run('collect', PASSWORD)
    expect(code).toBe(0)
    const text = await stored()
    expect(Object.keys(JSON.parse(text)).sort()).toEqual(['data', 'iterations', 'iv', 'locked', 'salt'])
    // How the workflow knows a locked file: its first bytes.
    expect(text).toMatch(/^\{"locked":1,/)
    expect(log).toContain('Locked with the password.')
    expect(log).not.toMatch(/41|active/)
    const { days, firstDay } = await opened(PASSWORD)
    expect(firstDay).toBe(STORED.firstDay)
    expect(days[STORED.firstDay]).toEqual(STORED.days[STORED.firstDay])
    expect(days[YESTERDAY]).toEqual({ 'week-4-on-track': 41 })
  })

  it('opens them again the next day with the same key, so a remembered device still can', async () => {
    await run('collect', PASSWORD)
    const first = JSON.parse(await stored())
    const key = await keyFor(PASSWORD, first)
    expect((await run('collect', PASSWORD)).log).toContain(`stored up to ${todayUTC()}`)
    const second = JSON.parse(await stored())
    expect(second.iv).not.toBe(first.iv)
    expect(JSON.parse(await unlock(second, key)).firstDay).toBe(STORED.firstDay)
  })

  it('locks them from the next scheduled run, whatever the hour, and leaves them be until a day ends', async () => {
    // Collected in public a minute before the password was added: no day has ended since.
    const day = todayUTC()
    const at = (time) => ['--scheduled', '--now', `${day}T${time}Z`]
    await run('collect', undefined, ...at('09:00:00'))
    const { log } = await run('collect', PASSWORD, ...at('09:01:00'))
    expect(log).toContain('Locked with the password.')
    const before = await stored()
    expect(isLocked(JSON.parse(before))).toBe(true)
    expect((await run('collect', PASSWORD, ...at('12:00:00'))).log).toContain('Nothing to collect')
    expect(await stored()).toBe(before)
  })

  it('collects every day again under a changed password, and the old one stops working', async () => {
    await run('collect', PASSWORD)
    const { code, log } = await run('collect', 'another four word password')
    expect(code).toBe(0)
    expect(log).toContain(`from ${COLLECT_FROM} to`)
    expect((await opened('another four word password')).firstDay).toBe(COLLECT_FROM)
    const file = JSON.parse(await stored())
    expect(await unlock(file, await keyFor(PASSWORD, file))).toBeNull()
  })

  it('stops, and changes nothing, when the password goes missing: never back to public', async () => {
    await run('collect', PASSWORD)
    const before = await stored()
    // GitHub passes a secret that isn't there as an empty string.
    for (const missing of [undefined, '']) {
      const { code, log } = await run('collect', missing)
      expect(code).toBe(1)
      expect(log).toContain('DASHBOARD_PASSWORD is not set')
      expect(await stored()).toBe(before)
    }
  })

  it('refuses a password short enough to guess, and changes nothing', async () => {
    const before = await stored()
    const { code, log } = await run('collect', 'alx-2026')
    expect(code).toBe(1)
    expect(log).toContain('at least 12 characters')
    expect(log).not.toContain('alx-2026')
    expect(await stored()).toBe(before)
  })

  it('stays as it was with none: the numbers public, one day a line', async () => {
    const { code, log } = await run('collect')
    expect(code).toBe(0)
    expect(log).toContain('41 active Data Analytics learners')
    expect(await stored()).toContain(`\n    "${YESTERDAY}": {"week-4-on-track":41}`)
  })
})

describe('the Friday Slack digest', () => {
  it('is the same message whether the numbers are locked or not', async () => {
    const open = await run('digest', undefined, '--dry-run')
    const salt = newSalt()
    await writeFile(path, JSON.stringify(await lock(stringifyFile(STORED), await keyFor(PASSWORD, salt), salt)))
    const locked = await run('digest', PASSWORD, '--dry-run')
    expect(open.code).toBe(0)
    expect(JSON.parse(open.stdout).text).toContain('learner-days')
    expect(locked.stdout).toBe(open.stdout)
  })

  it('is not printed in the log when there is no webhook to post it to', async () => {
    await run('collect', PASSWORD)
    const { code, log } = await run('digest', PASSWORD)
    expect(code).toBe(0)
    expect(log.trim()).toBe('SLACK_WEBHOOK_URL is not set: no digest posted.')
  })

  it('fails out loud rather than skip a week when the password can’t open the numbers', async () => {
    await run('collect', PASSWORD)
    const { code, log } = await run('digest', 'another four word password')
    expect(code).toBe(1)
    expect(log).toContain('does not open metrics.json')
  })
})
