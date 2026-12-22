import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { buildFile, dayRange, readDay, weeklyDigest } from './model.js'
import { fridayOf, sheetExport, TABS } from './sheets.js'
import { DASHBOARD_URL } from './config.js'

/*
  The Google Sheets export: the tabs built from the stored days (sheets.js),
  the Apps Script that writes them into the sheet (sheets-webhook.gs, run
  here against a stand-in for Google's SpreadsheetApp), and the script that
  sends them once a week (sheets.mjs, run as the workflow runs it, against a
  local server that answers the way Apps Script does: a redirect to the
  script's reply).
*/

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const GS = readFileSync(join(ROOT, 'scripts/metrics/sheets-webhook.gs'), 'utf8')
const TOKEN = 'k7Q2v9Xw4LmN8pR3sT6yZ1bC5dF0gH2j'

// Thursday 1 Oct to Friday 16 Oct 2026, in the app's latest events, with
// Friday so far as the morning run leaves it; and a stranger's path.
const days = {}
dayRange('2026-10-01', '2026-10-16').forEach((d, i) => {
  days[d] = { '/': 20 + i, 'open-browser': 9, 'open-installed': 3, 'week-4-on-track': 8, 'week-5-behind': 4 }
})
days['2026-10-14'] = { ...days['2026-10-14'], 'week-4-ahead': 7, 'gd-week-13.5-on-track': 2 }
days['2026-10-12'] = { ...days['2026-10-12'], '=IMPORTXML("https://example.com","//a")': 1, '007': 1 }

const FRIDAY = '2026-10-16'
const exported = (today = FRIDAY) => sheetExport(days, today, { updatedAt: '2026-10-15T23:03:00Z' })
const tab = (exp, name) => exp.tabs.find((t) => t.name === name)

describe('the Google Sheets export', () => {
  it('has the four tabs, each column typed', () => {
    const exp = exported()
    expect(exp.tabs.map((t) => t.name)).toEqual(TABS)
    for (const t of exp.tabs) {
      expect(t.columns.every((c) => ['date', 'number', 'text'].includes(c.type))).toBe(true)
      expect(t.rows.every((r) => r.length === t.columns.length)).toBe(true)
    }
  })

  it('is sent under the week just ended, Friday to Thursday, with days to that Thursday', () => {
    const exp = exported()
    expect(exp.week).toEqual({ from: '2026-10-09', to: '2026-10-15' })
    expect([exp.asOf, exp.through]).toEqual(['2026-10-15', '2026-10-15'])
    // Friday so far is on record, but not over: no tab has it.
    for (const t of exp.tabs) expect(JSON.stringify(t.rows)).not.toContain('2026-10-16')
  })

  it('finds the Friday of a week, the Thursday included', () => {
    expect(fridayOf('2026-10-09')).toBe('2026-10-09') // Friday
    expect(fridayOf('2026-10-15')).toBe('2026-10-09') // Thursday
    expect(fridayOf('2026-10-12')).toBe('2026-10-09') // Monday
  })

  it('gives one row per Friday-to-Thursday week, saying how many of its days are on record', () => {
    const rows = tab(exported(), 'Weekly').rows
    expect(rows.map((r) => r.slice(0, 3))).toEqual([
      ['2026-09-25', '2026-10-01', 1],
      ['2026-10-02', '2026-10-08', 7],
      ['2026-10-09', '2026-10-15', 7],
    ])
  })

  it('counts the last week exactly as the Slack digest does', () => {
    const [, , , visits, pageViews, learnerDays, atLeast, atMost, behind, onTrack, ahead, home, browser] = tab(exported(), 'Weekly').rows.at(-1)
    const d = weeklyDigest(days, FRIDAY)
    expect([visits, learnerDays, atLeast, atMost]).toEqual([d.visits, d.learnerDays, d.unique.atLeast, d.unique.atMost])
    expect([behind, onTrack, ahead]).toEqual([d.status.behind, d.status['on-track'], d.status.ahead])
    expect([home, browser]).toEqual([d.installed, d.browser])
    expect(pageViews).toBe(dayRange('2026-10-09', '2026-10-15').reduce((a, day) => a + days[day]['/'], 0))
    // Data Analytics' learners: the Graphic Design learner on 14 Oct is in the visits only.
    expect(learnerDays).toBe(7 * 12 + 7)
  })

  it('gives one row per day collected, read as the dashboard reads it', () => {
    const rows = tab(exported(), 'Daily').rows
    expect(rows.map((r) => r[0])).toEqual(dayRange('2026-10-01', '2026-10-15'))
    const r = readDay(days['2026-10-14'])
    expect(rows.find((row) => row[0] === '2026-10-14')).toEqual(['2026-10-14', 'Wednesday', r.visits, r.opens, 19, 4, 8, 7, 3, 9])
  })

  it('gives every count GoatCounter returned, all programs and paths, by day', () => {
    const rows = tab(exported(), 'Raw counts').rows
    const stored = dayRange('2026-10-01', '2026-10-15').reduce((a, d) => a + Object.values(days[d]).reduce((x, y) => x + y, 0), 0)
    expect(rows.reduce((a, r) => a + r[2], 0)).toBe(stored)
    expect(rows).toContainEqual(['2026-10-14', 'gd-week-13.5-on-track', 2])
    expect(rows).toContainEqual(['2026-10-12', '=IMPORTXML("https://example.com","//a")', 1])
    // In date order, then by path.
    expect(rows.slice(0, 5).map((r) => r[1])).toEqual(['/', 'open-browser', 'open-installed', 'week-4-on-track', 'week-5-behind'])
  })

  it('counts, never averages: every number is a whole one', () => {
    for (const t of exported().tabs) {
      t.columns.forEach((c, i) => {
        if (c.type === 'number') for (const r of t.rows) expect(Number.isInteger(r[i])).toBe(true)
      })
    }
  })

  it('never calls learner-days learners, and says what each number is', () => {
    const exp = exported()
    const weekly = tab(exp, 'Weekly').columns.map((c) => c.title)
    expect(weekly.filter((t) => /learner/i.test(t))).toEqual([
      'Learner-days',
      'Unique learners, at least',
      'Unique learners, at most',
      'Behind (learner-days)',
      'On track (learner-days)',
      'Ahead (learner-days)',
    ])
    const about = Object.fromEntries(tab(exp, 'About').rows)
    expect(about['Learner-days']).toContain('Not unique learners')
    expect(about['Unique learners, at least / at most']).toContain('only a range')
    expect(about.Collected).toBe('16 Oct 2026, 00:03 West Africa Time')
    expect(about.Dashboard).toBe(DASHBOARD_URL)
    expect(JSON.stringify(about)).not.toMatch(/average[^,.]*learners|per day on average/i)
  })

  it('holds no week when no full week is on record yet', () => {
    // Run by hand on Thursday 15 Oct, with only the day before collected.
    const exp = sheetExport({ '2026-10-14': { 'week-1': 1 } }, '2026-10-15')
    expect(tab(exp, 'Weekly').rows).toEqual([])
    expect(tab(exp, 'Daily').rows).toHaveLength(1)
    expect(sheetExport({}, FRIDAY).through).toBeNull()
  })
})

/* ---------- the Apps Script, against a stand-in for Google's ---------- */

/** Google's sheet as far as the script uses it, refusing a range past its edge as Google does. */
function fakeBook(existing = {}) {
  const sheets = new Map()
  const make = (name, cells = [], size = { rows: 1000, columns: 26 }) => {
    const sheet = {
      name,
      cells,
      size,
      formats: [],
      frozen: 0,
      clearContents() {
        this.cells = []
        return this
      },
      getMaxRows: () => sheet.size.rows,
      getMaxColumns: () => sheet.size.columns,
      insertRowsAfter(after, n) {
        sheet.size.rows += n
      },
      insertColumnsAfter(after, n) {
        sheet.size.columns += n
      },
      getRange(row, column, rows, columns) {
        if (row + rows - 1 > sheet.size.rows || column + columns - 1 > sheet.size.columns) {
          throw new Error('The coordinates of the range are outside the dimensions of the sheet.')
        }
        return {
          setValues(values) {
            if (values.length !== rows || values.some((v) => v.length !== columns)) throw new Error('The number of rows or columns does not match the range')
            values.forEach((v, i) => {
              sheet.cells[row - 1 + i] ??= []
              v.forEach((x, j) => (sheet.cells[row - 1 + i][column - 1 + j] = x))
            })
            return this
          },
          setNumberFormat(format) {
            sheet.formats.push({ row, column, rows, columns, format })
            return this
          },
          setFontWeight() {
            return this
          },
        }
      },
      setFrozenRows(n) {
        this.frozen = n
      },
    }
    sheets.set(name, sheet)
    return sheet
  }
  for (const [name, cells] of Object.entries(existing)) make(name, cells)
  return {
    sheets,
    book: {
      getSheetByName: (n) => sheets.get(n) ?? null,
      getNumSheets: () => sheets.size,
      insertSheet: (n, index) => {
        if (index !== sheets.size) throw new Error('expected a new tab at the end')
        return make(n)
      },
    },
  }
}

/** The .gs as Apps Script would run it, with TOKEN set as the owner sets it. */
function appsScript(book, token = TOKEN, { steps = [], flushError = null } = {}) {
  const src = token === null ? GS : GS.replace("const TOKEN = ''", `const TOKEN = ${JSON.stringify(token)}`)
  if (token !== null && src === GS) throw new Error('sheets-webhook.gs no longer starts with const TOKEN = \'\'')
  const ContentService = { MimeType: { JSON: 'json' }, createTextOutput: (text) => ({ text, setMimeType: () => ({ text }) }) }
  const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock: () => steps.push('release') }) }
  const SpreadsheetApp = {
    getActiveSpreadsheet: () => book,
    flush() {
      steps.push('flush')
      if (flushError) throw new Error(flushError)
    },
  }
  const gs = new Function('SpreadsheetApp', 'ContentService', 'LockService', `${src}\nreturn { doGet, doPost }`)(SpreadsheetApp, ContentService, LockService)
  return {
    get: () => JSON.parse(gs.doGet().text),
    post: (body, query = { token }) => JSON.parse(gs.doPost({ parameter: query, postData: { contents: JSON.stringify(body) } }).text),
  }
}

const payload = (exp = exported()) => ({ version: 1, tabs: exp.tabs })
const serial = (day) => (Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 86_400_000

describe('the Apps Script that writes the sheet', () => {
  it('writes nothing until its TOKEN is set, or with the wrong token', () => {
    const { book, sheets } = fakeBook()
    expect(appsScript(book, null).post(payload(), { token: '' })).toMatchObject({ ok: false, error: expect.stringContaining('TOKEN is not set') })
    expect(appsScript(book, 'short').post(payload(), { token: 'short' })).toMatchObject({ ok: false })
    expect(appsScript(book).post(payload(), { token: 'guess' })).toMatchObject({ ok: false, error: expect.stringContaining('Wrong token') })
    expect(appsScript(book).post(payload(), {})).toMatchObject({ ok: false })
    expect(sheets.size).toBe(0)
    expect(appsScript(book, null).get()).toEqual({ ok: true, listening: 'ALX Pace export', tokenSet: false })
  })

  it('writes each tab whole: a header, then the rows, dates as the sheet’s own days', () => {
    const { book, sheets } = fakeBook()
    const exp = exported()
    expect(appsScript(book).post(payload(exp))).toEqual({
      ok: true,
      written: Object.fromEntries(exp.tabs.map((t) => [t.name, t.rows.length])),
    })
    expect([...sheets.keys()]).toEqual(TABS)
    const weekly = sheets.get('Weekly')
    expect(weekly.cells[0][0]).toBe("'Week from (Friday)")
    expect(weekly.cells.at(-1).slice(0, 4)).toEqual([serial('2026-10-09'), serial('2026-10-15'), 7, exp.tabs[0].rows.at(-1)[3]])
    expect(serial('2026-10-16')).toBe(46311) // what Sheets itself calls 16 Oct 2026
    expect(weekly.formats).toContainEqual({ row: 2, column: 1, rows: 3, columns: 1, format: 'yyyy-mm-dd' })
    expect(weekly.frozen).toBe(1)
    expect(sheets.get('Daily').cells[1].slice(0, 2)).toEqual([serial('2026-10-01'), "'Thursday"])
  })

  it('writes a path as text, so a stranger’s formula never runs and 007 stays 007', () => {
    const { book, sheets } = fakeBook()
    appsScript(book).post(payload())
    const paths = sheets.get('Raw counts').cells.map((r) => r[1])
    expect(paths).toContain('\'=IMPORTXML("https://example.com","//a")')
    expect(paths).toContain("'007")
    expect(paths.every((p) => p.startsWith("'"))).toBe(true)
  })

  it('replaces what its tabs held, and leaves every other tab alone', () => {
    const old = Array.from({ length: 500 }, () => ['stale', 1])
    const mine = [['my own pivot']]
    const { book, sheets } = fakeBook({ Weekly: old, 'My charts': mine })
    appsScript(book).post(payload())
    expect(sheets.get('Weekly').cells).toHaveLength(4)
    expect(JSON.stringify(sheets.get('Weekly').cells)).not.toContain('stale')
    expect(sheets.get('My charts').cells).toBe(mine)
  })

  it('grows a tab past its 1000 rows, and a narrow one to its columns', () => {
    const many = {}
    dayRange('2026-07-20', '2026-10-15').forEach((d) => {
      many[d] = Object.fromEntries(Array.from({ length: 15 }, (_, i) => [`week-${i + 1}`, 1]))
    })
    const exp = sheetExport(many, FRIDAY)
    expect(tab(exp, 'Raw counts').rows.length).toBeGreaterThan(1000)
    const { book, sheets } = fakeBook({ Weekly: [] })
    sheets.get('Weekly').size = { rows: 2, columns: 3 }
    expect(appsScript(book).post(payload(exp))).toMatchObject({ ok: true })
    expect(sheets.get('Raw counts').cells).toHaveLength(tab(exp, 'Raw counts').rows.length + 1)
    expect(sheets.get('Weekly').cells[0]).toHaveLength(13)
  })

  it('has Google make the writes before it says ok, and says so when Google refuses them', () => {
    const steps = []
    expect(appsScript(fakeBook().book, TOKEN, { steps }).post(payload())).toMatchObject({ ok: true })
    expect(steps).toEqual(['flush', 'release'])
    const refused = appsScript(fakeBook().book, TOKEN, { flushError: 'over the cell limit' }).post(payload())
    expect(refused).toEqual({ ok: false, error: 'over the cell limit' })
  })

  it('writes nothing from a payload it can’t read', () => {
    const { book, sheets } = fakeBook()
    const bad = payload()
    bad.tabs[1] = { ...bad.tabs[1], rows: [...bad.tabs[1].rows, ['2026-10-16']] }
    expect(appsScript(book).post(bad)).toMatchObject({ ok: false })
    expect(appsScript(book).post({ version: 2, tabs: [] })).toMatchObject({ ok: false })
    expect(sheets.size).toBe(0)
  })
})

/* ---------- sheets.mjs, as the workflow runs it ---------- */

describe('sending the export once a week', () => {
  const run = promisify(execFile)
  let server
  let url
  let dir
  let book
  let lastBody

  beforeAll(async () => {
    // Apps Script's way: the post runs the script, then redirects to its reply.
    let reply = ''
    server = createServer((req, res) => {
      if (req.method === 'POST' && req.url.startsWith('/macros/s/')) {
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          lastBody = JSON.parse(body)
          const token = new URL(req.url, 'http://x').searchParams.get('token')
          reply = JSON.stringify(appsScript(book.book).post(lastBody, { token }))
          res.writeHead(302, { Location: '/macros/echo?user_content_key=abc' }).end()
        })
      } else if (req.url.startsWith('/macros/echo')) {
        res.writeHead(200, { 'Content-Type': 'application/json' }).end(reply)
      } else {
        res.writeHead(200, { 'Content-Type': 'text/html' }).end('<html>Sign in</html>')
      }
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    url = `http://127.0.0.1:${server.address().port}/macros/s/abc/exec`
    dir = await mkdtemp(join(tmpdir(), 'alx-sheets-'))
    await writeFile(join(dir, 'metrics.json'), JSON.stringify(buildFile(days, { site: 'alxpace', updatedAt: '2026-10-15T23:03:00Z' })))
  })

  afterAll(async () => {
    server?.close()
    if (dir) await rm(dir, { recursive: true, force: true })
  })

  const send = (today, env = {}) =>
    run(process.execPath, ['scripts/metrics/sheets.mjs', '--dir', dir, '--today', today], { cwd: ROOT, env: { ...process.env, ...env } }).then(
      (r) => ({ code: 0, out: r.stdout + r.stderr }),
      (e) => ({ code: e.code, out: e.stdout + e.stderr }),
    )
  const sentWeek = () => readFile(join(dir, 'sheets.json'), 'utf8').then((t) => JSON.parse(t).lastWeek, () => null)

  it('prints instead of sending without the secret, and records nothing', async () => {
    const r = await send(FRIDAY, { SHEETS_WEBHOOK_URL: '' })
    expect(r.code).toBe(0)
    expect(r.out).toContain('SHEETS_WEBHOOK_URL is not set')
    expect(await sentWeek()).toBeNull()
  })

  it('fails, records nothing and never prints the address when the script refuses', async () => {
    book = fakeBook()
    const wrong = await send(FRIDAY, { SHEETS_WEBHOOK_URL: `${url}?token=guess` })
    expect(wrong.code).toBe(1)
    expect(wrong.out).toContain('Wrong token')
    const page = await send(FRIDAY, { SHEETS_WEBHOOK_URL: url.replace('/macros/s/abc/exec', '/signin') })
    expect(page.code).toBe(1)
    expect(page.out).toContain('Who has access: Anyone')
    for (const out of [wrong.out, page.out]) expect(out).not.toMatch(/127\.0\.0\.1|macros|guess/)
    expect(await sentWeek()).toBeNull()
  })

  it('sends on the Friday, once, and again when asked', async () => {
    book = fakeBook()
    const env = { SHEETS_WEBHOOK_URL: `${url}?token=${TOKEN}` }
    const first = await send(FRIDAY, env)
    expect(first.code).toBe(0)
    expect(first.out).toContain('Sent to Google Sheets, the week of 2026-10-09')
    expect(first.out).not.toContain(TOKEN)
    expect(await sentWeek()).toBe('2026-10-09')
    expect(book.sheets.get('Weekly').cells).toHaveLength(4)
    expect(lastBody.tabs.map((t) => t.name)).toEqual(TABS)
    // The morning run, and Saturday's: already sent.
    lastBody = null
    expect((await send('2026-10-17', env)).out).toContain('already sent')
    expect(lastBody).toBeNull()
    // Ticked in "Run workflow": sent again.
    expect((await send('2026-10-17', { ...env, FORCE: 'true' })).code).toBe(0)
    expect(lastBody).not.toBeNull()
  })
})
