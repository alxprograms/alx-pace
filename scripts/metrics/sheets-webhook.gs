/**
 * ALX Pace → this Google Sheet.
 *
 * The weekly metrics job (.github/workflows/metrics.yml in the ALX Pace
 * repository) posts the learner numbers here once a week, on Friday, and this
 * script rewrites the tabs Weekly, Daily, Raw counts and About with them.
 * Every other tab is left alone: build your own from these.
 *
 * Setting it up (once; README.md in the repository has the same steps):
 *   1. In the sheet: Extensions → Apps Script. Replace everything in Code.gs
 *      with this file.
 *   2. Set TOKEN below to a long random string: 32 letters and digits or
 *      more, from a password generator. Save.
 *   3. Deploy → New deployment → Select type: Web app.
 *      Execute as: Me. Who has access: Anyone. Deploy → Authorize access.
 *      Google may say it hasn't verified this app: it is this script, which
 *      you just pasted. Advanced → Go to … (unsafe) → Allow.
 *   4. Copy the web app URL (it ends in /exec). In the GitHub repository:
 *      Settings → Secrets and variables → Actions → New repository secret,
 *      named SHEETS_WEBHOOK_URL, holding that URL followed by ?token= and
 *      the TOKEN:  https://script.google.com/macros/s/…/exec?token=…
 *   5. To fill the sheet now rather than on Friday: Actions → Learner
 *      metrics → Run workflow, with "Send the Google Sheets export" ticked.
 *
 * After changing this script, Deploy → Manage deployments → Edit (the pencil)
 * → Version: New version → Deploy. The URL stays the same, but until then it
 * keeps running the old code.
 */
const TOKEN = ''

/** Opened in a browser: says the deployment works, and nothing else. */
function doGet() {
  return reply_({ ok: true, listening: 'ALX Pace export', tokenSet: TOKEN.length >= 32 })
}

/** The weekly export: { version: 1, tabs: [{ name, columns: [{ title, type }], rows }] }. */
function doPost(e) {
  try {
    if (TOKEN.length < 32) return reply_({ ok: false, error: 'TOKEN is not set: set it at the top of the script (32 characters or more), then deploy a new version.' })
    if (!e || !e.parameter || e.parameter.token !== TOKEN) return reply_({ ok: false, error: 'Wrong token: the ?token= in SHEETS_WEBHOOK_URL must be the TOKEN in the script.' })
    const body = JSON.parse((e.postData && e.postData.contents) || 'null')
    if (!body || body.version !== 1 || !Array.isArray(body.tabs) || !body.tabs.every(isTab_)) {
      return reply_({ ok: false, error: 'Not an ALX Pace export this script can write.' })
    }
    const book = SpreadsheetApp.getActiveSpreadsheet()
    if (!book) return reply_({ ok: false, error: 'No sheet: open the sheet, then Extensions → Apps Script, so the script belongs to it.' })
    const lock = LockService.getScriptLock()
    lock.waitLock(30000)
    try {
      const written = {}
      body.tabs.forEach(function (tab) {
        written[tab.name] = writeTab_(book, tab)
      })
      // Google holds writes back until it must make them. Made here, one it
      // refuses is an error below, not an "ok" for a sheet never written.
      SpreadsheetApp.flush()
      return reply_({ ok: true, written: written })
    } finally {
      lock.releaseLock()
    }
  } catch (err) {
    return reply_({ ok: false, error: String((err && err.message) || err) })
  }
}

const TYPES_ = ['date', 'number', 'text']

function isTab_(tab) {
  if (!tab || typeof tab.name !== 'string' || !tab.name || tab.name.length > 100) return false
  if (!Array.isArray(tab.columns) || !tab.columns.length) return false
  if (!tab.columns.every(function (c) { return c && typeof c.title === 'string' && TYPES_.indexOf(c.type) >= 0 })) return false
  const width = tab.columns.length
  return Array.isArray(tab.rows) && tab.rows.every(function (row) { return Array.isArray(row) && row.length === width })
}

/** Rewrites one tab whole: a header row, then the rows. Returns how many rows. */
function writeTab_(book, tab) {
  const width = tab.columns.length
  const sheet = book.getSheetByName(tab.name) || book.insertSheet(tab.name, book.getNumSheets())
  sheet.clearContents()
  const values = [tab.columns.map(function (c) { return asText_(c.title) })].concat(
    tab.rows.map(function (row) {
      return row.map(function (value, i) { return cell_(value, tab.columns[i].type) })
    }),
  )
  // A range past the sheet's edge is refused, and a new tab has 1000 rows:
  // Raw counts outgrows that in weeks.
  if (sheet.getMaxRows() < values.length) sheet.insertRowsAfter(sheet.getMaxRows(), values.length - sheet.getMaxRows())
  if (sheet.getMaxColumns() < width) sheet.insertColumnsAfter(sheet.getMaxColumns(), width - sheet.getMaxColumns())
  sheet.getRange(1, 1, values.length, width).setValues(values)
  tab.columns.forEach(function (c, i) {
    if (c.type === 'date' && tab.rows.length) sheet.getRange(2, i + 1, tab.rows.length, 1).setNumberFormat('yyyy-mm-dd')
  })
  sheet.getRange(1, 1, 1, width).setFontWeight('bold')
  sheet.setFrozenRows(1)
  return tab.rows.length
}

/**
 * One cell, as its column says. A date ('2026-10-16') becomes the sheet's own
 * day number, so no time zone or locale can move it. Text starts with an
 * apostrophe, which the sheet hides: a GoatCounter path can be anything a
 * stranger sends, and without it "=IMPORTXML(…)" would run as a formula and
 * "007" would turn into 7.
 */
function cell_(value, type) {
  if (value === null || value === undefined || value === '') return ''
  if (type === 'number') return typeof value === 'number' && isFinite(value) ? value : ''
  if (type === 'date') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value))
    return m ? (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 86400000 : asText_(value)
  }
  return asText_(value)
}

function asText_(value) {
  return "'" + String(value)
}

function reply_(answer) {
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON)
}
