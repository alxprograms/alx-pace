/**
 * Clean Sheet, the daily puzzle: which sheet a day gets, what a learner's flags
 * add up to, and the lines they share. The tables themselves are made in
 * cleanSheetTables.js.
 *
 * WHAT IS SAVED
 *   alx-clean-sheet  { "12": [[row, column, hit], …], … }
 * by sheet number, each flag in order, `hit` 1 for a mistake found and 0 for a
 * miss. The verdict is saved with the flag, not worked out again from the
 * table, so a later change to the tables can never rewrite a learner's record.
 */
import { APP_URL } from './appUrl'
import { dailySheet } from './cleanSheetTables'

/** Three mistakes to find, and three misses end it. */
export const TO_FIND = 3

const DAY_MS = 86_400_000
/** Sheet 1's day. Every phone counts from it by its own calendar date. */
const FIRST_DAY = Date.UTC(2026, 11, 22)

/** The number of the sheet for a local date. Never below 1, whatever a phone's clock says. */
export function sheetNumber(date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.max(1, Math.round((day - FIRST_DAY) / DAY_MS) + 1)
}

/** The calendar day of sheet `n`, at midnight UTC: format it in that zone. */
export const sheetDay = (n) => new Date(FIRST_DAY + (n - 1) * DAY_MS)

/** The table for sheet `n`: easiest on Monday, hardest on Sunday. */
export const sheetFor = (n) => dailySheet(n, (sheetDay(n).getUTCDay() + 6) % 7)

/** The flags saved for sheet `n`. Anything that is not one is dropped, never thrown on. */
export function flagsOf(saved, n) {
  const flags = saved && typeof saved === 'object' ? saved[n] : null
  return Array.isArray(flags) ? flags.filter((f) => Array.isArray(f) && f.length === 3) : []
}

/** What flags add up to: `over` ends the game, `clean` is all three with no miss. */
export function scoreOf(flags) {
  const found = flags.filter(([, , hit]) => hit === 1).length
  const missed = flags.length - found
  return {
    found,
    missed,
    over: found >= TO_FIND || missed >= TO_FIND,
    clean: found >= TO_FIND && missed === 0,
  }
}

/** Every finished sheet added up. A sheet left halfway is not counted for or against. */
export function recordOf(saved) {
  const total = { played: 0, clean: 0, found: 0 }
  for (const n of Object.keys(saved && typeof saved === 'object' ? saved : {})) {
    const score = scoreOf(flagsOf(saved, n))
    if (!score.over) continue
    total.played += 1
    total.clean += score.clean ? 1 : 0
    total.found += score.found
  }
  return total
}

/** Opens the app on the day's sheet, so a friend who taps a shared result can play it. */
export const CLEAN_SHEET_HASH = '#clean-sheet'

/**
 * The lines a learner shares: a glove for each mistake found and a ball for
 * each miss, in order, which gives the score away and never the answers.
 * `line` is the same score in words, in their language.
 */
export function shareText(n, flags, line) {
  const marks = flags.map(([, , hit]) => (hit === 1 ? '🧤' : '⚽')).join('')
  return `Clean Sheet ${n} ${marks}\n${line}\n${APP_URL}${CLEAN_SHEET_HASH}`
}
