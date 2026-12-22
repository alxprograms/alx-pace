/**
 * Select XI, the daily SQL game: which team a day gets, what a learner's calls
 * add up to, and the lines they share. The squads and queries are made in
 * selectXiQueries.js.
 *
 * WHAT IS SAVED
 *   alx-select-xi  { "12": [[picked, wrong], …], … }
 * by team number, each call in order. Both are sets of rows, written as bits (1
 * is the first row, 2 the second, 4 the third): the players picked, and those
 * of them the query doesn't return. The verdict is saved with the call, as in
 * Clean Sheet, so a later change to the queries can never rewrite a record.
 */
import { APP_URL } from './appUrl'
import { dailyFrom } from './daily'
import { dailyTeam } from './selectXiQueries'

/** Each wrong call uses a sub, and the last one ends the match. */
export const SUBS = 3
/** The goalkeeper is already in goal, so ten are called up. */
export const TEAM = 11

/** Team 1 was the day of Clean Sheet 1, so the day's two games share a number. */
const { number, day, weekday } = dailyFrom(Date.UTC(2026, 11, 22))
export const teamNumber = number
export const teamDay = day
/** The three queries of team `n`: easiest on Monday, hardest on Sunday. */
export const teamFor = (n) => dailyTeam(n, weekday(n))

/** A set of rows as bits, and how many are in one. */
export const setOf = (rows) => rows.reduce((set, row) => set | (1 << row), 0)
export const sizeOf = (set) => {
  let size = 0
  for (let left = set; left; left &= left - 1) size += 1
  return size
}

/** The calls saved for team `n`. Anything that is not one is dropped, never thrown on. */
export function callsOf(saved, n) {
  const calls = saved && typeof saved === 'object' ? saved[n] : null
  if (!Array.isArray(calls)) return []
  return calls.filter((call) => Array.isArray(call) && call.length === 2 && call.every(Number.isInteger))
}

/**
 * How a team stands: the players in it, its goalkeeper among them, and the subs
 * used. `over` once it is `full` or the subs have run out. Read from the calls
 * alone, so a record never needs the queries that made it.
 */
export function scoreOf(calls) {
  const called = calls.reduce((sum, [picked, wrong]) => sum + sizeOf(picked & ~wrong), 1)
  const subs = calls.filter(([, wrong]) => wrong).length
  const full = called >= TEAM
  return { called: Math.min(called, TEAM), subs, full, over: full || subs >= SUBS }
}

/**
 * The same score with each query's part in it. `rounds` has how many `places`
 * each fills, the rows `found` and picked `wrong`ly, and the `subs` it cost;
 * `round` is the one being played, 3 once all are done.
 */
export function progressOf(calls, formation) {
  const rounds = formation.map((places) => ({ places, found: 0, wrong: 0, subs: 0 }))
  let round = 0
  for (const [picked, wrong] of calls) {
    const now = rounds[round]
    if (!now) break
    now.found |= picked & ~wrong
    now.wrong |= wrong
    now.subs += wrong ? 1 : 0
    if (sizeOf(now.found) >= now.places) round += 1
  }
  return { ...scoreOf(calls), rounds, round }
}

/** Every finished team added up. One left halfway is not counted for or against. */
export function recordOf(saved) {
  const total = { played: 0, full: 0, called: 0 }
  for (const n of Object.keys(saved && typeof saved === 'object' ? saved : {})) {
    const { called, full, over } = scoreOf(callsOf(saved, n))
    if (!over) continue
    total.played += 1
    total.full += full ? 1 : 0
    total.called += called - 1
  }
  return total
}

/** Opens the app on the day's team, so a friend who taps a shared result can play it. */
export const SELECT_XI_HASH = '#select-xi'

/**
 * The lines a learner shares: the team as it lined up, a shirt for each player
 * called up and a mark for each sub used, which gives the score away and never
 * the answers. `line` is the same score in words, in their language.
 */
export function shareText(n, rounds, line) {
  const rows = rounds.map(({ places, found, subs }) => {
    const size = Math.min(sizeOf(found), places)
    return '👕'.repeat(size) + '⬜'.repeat(places - size) + '🔁'.repeat(subs)
  })
  return [`Select XI ${n}`, '🧤', ...rows, line, `${APP_URL}${SELECT_XI_HASH}`].join('\n')
}

/* ---------- the query on screen ---------- */

/** Every keyword a query can hold, longer ones before the ones they start with. */
export const KEYWORDS = [
  'SELECT', 'FROM', 'LEFT JOIN', 'JOIN', 'ON', 'WHERE', 'NOT BETWEEN', 'BETWEEN', 'NOT IN', 'IN',
  'IS NOT NULL', 'IS NULL', 'LIKE', 'AND', 'ORDER BY', 'OR', 'NOT', 'DESC', 'LIMIT', 'OFFSET', 'GROUP BY',
  'HAVING', 'COUNT(*)', '<>', '>=', '<=', '=', '>', '<',
]
const escaped = KEYWORDS.map((word) => word.replace(/[()*]/g, '\\$&').replace(/^\w.*\w$/, '\\b$&\\b'))
const TOKEN = new RegExp(`('[^']*'|\\b\\d+\\b)|(${escaped.join('|')})|((?:(?!'|\\b\\d|${escaped.join('|')}).)+)`, 'g')

/**
 * A line of SQL in pieces: `word` for a keyword, `value` for a number or a text
 * in quotes. The AND of a BETWEEN is part of it, not the AND that joins two
 * conditions.
 */
export function piecesOf(line) {
  let between = null
  return [...line.matchAll(TOKEN)].map(([text, value, word]) => {
    if (value) return { text, value: true }
    if (!word) return { text }
    if (word.endsWith('BETWEEN')) between = word
    else if (word === 'AND' && between) {
      const whole = between
      between = null
      return { text, word: whole }
    }
    return { text, word }
  })
}
