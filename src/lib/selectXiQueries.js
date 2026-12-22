/**
 * Select XI's queries: a small squad and the SQL that picks players from it,
 * made from the day's number.
 *
 * Pure and seeded (seeded.js), as Clean Sheet's tables are: every phone gets
 * the same three queries, with no network and no question bank to run out.
 *
 * The squad and the query are English in every language, as SQL is. What is
 * said about them is the learner's language.
 *
 * THE FAIRNESS RULE
 * What a query returns is worked out here (`returned`), and nobody reviews it
 * before learners see it. So selectXiQueries.test.js runs every query, exactly
 * as printed, in a real database, and holds the two to the same players.
 * Databases differ, so nothing may turn on which one it is: no NULL in a column
 * that is sorted, no tie where a LIMIT cuts, no pattern that upper case or
 * lower case would change.
 *
 * And every query has its catch: a player who sits exactly on the number, a
 * NULL, a condition that is read before another. `make` returns null for a
 * squad without it, and another is drawn.
 */
import { random } from './seeded.js'

export const LEVELS = ['easy', 'medium', 'hard']
/** How hard each of the day's three queries is, Monday to Sunday: as Clean Sheet's mistakes. */
const WEEK = [[1, 1, 1], [1, 1, 2], [1, 2, 2], [1, 2, 2], [1, 2, 3], [2, 2, 3], [2, 3, 3]]
const PRACTICE = {
  easy: [[1, 1, 1], [1, 1, 2]],
  medium: [[1, 2, 2], [1, 2, 3]],
  hard: [[2, 2, 3], [2, 3, 3]],
}
const levelOf = (mix) => LEVELS.find((level) => PRACTICE[level].some((m) => m.join() === mix.join()))

/** The lines of the team, from the goalkeeper up. Each has a table of its own. */
export const LINES = ['defenders', 'midfielders', 'forwards']
/** How many players each line needs: with the goalkeeper, eleven. */
const FORMATIONS = [[4, 3, 3], [4, 4, 2], [3, 4, 3], [4, 2, 4]]

const ROWS = 7
const NUMBERS = {
  defenders: { height: [168, 197, 1], tackles: [6, 48, 1] },
  midfielders: { age: [17, 35, 1], passes: [21, 98, 10] },
  forwards: { goals: [2, 21, 1], matches: [22, 38, 1] },
}
const FEET = ['left', 'right', 'both']
const CLUBS = ['Comets', 'Rovers', 'Kites', 'Tides', 'Lynx', 'Embers', 'Drums', 'Sparks']
const COUNTRIES = ['Ghana', 'Kenya', 'Egypt', 'Senegal', 'Nigeria', 'Rwanda', 'Morocco', 'Zambia']
const NAMES = [
  'Abena', 'Adisa', 'Aisha', 'Amara', 'Asha', 'Ayo', 'Baraka', 'Bola', 'Chidi', 'Chipo', 'Dalia', 'Dede',
  'Efua', 'Esi', 'Farai', 'Fatou', 'Gugu', 'Habiba', 'Hassan', 'Imani', 'Jabari', 'Jamila', 'Kamau', 'Karim',
  'Kofi', 'Kojo', 'Kwame', 'Lerato', 'Lindiwe', 'Malik', 'Mariam', 'Mbali', 'Moussa', 'Naledi', 'Ngozi',
  'Nia', 'Nomsa', 'Obi', 'Omar', 'Palesa', 'Rania', 'Salma', 'Samira', 'Selam', 'Sipho', 'Tariq', 'Temba',
  'Thabo', 'Tunde', 'Uche', 'Wanjiru', 'Yaw', 'Yusuf', 'Zainab', 'Zola', 'Zuri',
]

/* ---------- conditions ---------- */

const literal = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v}'`)
const operand = (c) => {
  if (c.op.endsWith('BETWEEN')) return `${literal(c.from)} AND ${literal(c.to)}`
  if (c.op === 'IN' || c.op === 'NOT IN') return `(${c.list.map(literal).join(', ')})`
  return c.op.startsWith('IS') ? '' : literal(c.value)
}
/** A condition as SQL, or, given a row, with that row's value in the column's place. */
const say = (c, row) => `${row ? literal(row[c.col]) : c.col} ${c.op} ${operand(c)}`.trimEnd()

const like = (value, pattern) =>
  new RegExp(`^${pattern.replace(/%/g, '.*').replace(/_/g, '.')}$`).test(value)
const COMPARE = {
  '=': (a, b) => a === b,
  '<>': (a, b) => a !== b,
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
  LIKE: like,
}

/** What a condition comes to for a row: true, false, or null where SQL says it can't know. */
function holds(c, row) {
  if (c.and) {
    const all = c.and.map((part) => holds(part, row))
    return all.includes(false) ? false : all.includes(null) ? null : true
  }
  if (c.or) {
    const all = c.or.map((part) => holds(part, row))
    return all.includes(true) ? true : all.includes(null) ? null : false
  }
  if (c.not) {
    const inside = holds(c.not, row)
    return inside === null ? null : !inside
  }
  const v = row[c.col]
  if (c.op === 'IS NULL') return v === null
  if (c.op === 'IS NOT NULL') return v !== null
  if (v === null) return null
  if (c.op === 'BETWEEN') return v >= c.from && v <= c.to
  if (c.op === 'NOT BETWEEN') return v < c.from || v > c.to
  if (c.op === 'IN') return c.list.includes(v)
  if (c.op === 'NOT IN') return !c.list.includes(v)
  return COMPARE[c.op](v, c.value)
}

/** The plain conditions inside one, in the order they are read. */
const parts = (c) => (c.and ?? c.or ?? (c.not && [c.not]))?.flatMap(parts) ?? [c]

/* ---------- the query, as text and as an answer ---------- */

const JOIN_COLUMN = 'clubs.club'

/** The query as lines of SQL. */
export function sqlOf({ from, join, where, order, limit, offset }) {
  const lines = ['SELECT name', `FROM ${from}`]
  if (join) lines.push(`${join} clubs`, `  ON ${JOIN_COLUMN} = ${from}.club`)
  if (where) {
    const [first, ...rest] = written(where, '  ')
    lines.push(`WHERE ${first}`, ...rest)
  }
  if (order) lines.push(`ORDER BY ${order.map(({ col, desc }) => (desc ? `${col} DESC` : col)).join(', ')}`)
  if (limit) lines.push(offset ? `LIMIT ${limit} OFFSET ${offset}` : `LIMIT ${limit}`)
  lines[lines.length - 1] += ';'
  return lines
}

/** A WHERE clause, a condition a line. `indent` goes before each AND and OR. */
function written(c, indent = '') {
  const bracketed = (before, lines) => [`${before}(`, ...lines.map((line) => `  ${line}`), ')']
  if (c.query) return bracketed(`${c.col} ${c.op} `, c.query)
  if (c.not) return bracketed('NOT ', written(c.not))
  const list = c.and ?? c.or
  if (!list) return [say(c)]
  const lines = []
  for (const part of list) {
    // AND is read before OR, so an OR inside an AND needs its brackets.
    const [first, ...rest] = c.and && part.or ? bracketed('', written(part)) : written(part, indent)
    const word = c.and ? 'AND' : 'OR'
    if (!lines.length) lines.push(first)
    else if (lines.at(-1) === ')') lines[lines.length - 1] += ` ${word} ${first}`
    else lines.push(`${indent}${word} ${first}`)
    lines.push(...rest)
  }
  return lines
}

/** Each player with their club's row beside them, when the query joins the two tables. */
function joined({ join }, { rows, clubs }) {
  return rows.map((row) => {
    if (!join) return row
    const match = clubs.find((c) => c.club === row.club)
    return { ...row, matched: Boolean(match), [JOIN_COLUMN]: match?.club ?? null, country: match?.country ?? null }
  })
}

const sorter = (order) => (a, b) => {
  for (const { col, desc } of order) if (a[col] !== b[col]) return (a[col] < b[col]) === Boolean(desc) ? 1 : -1
  return 0
}

/** The rows the query keeps, in the order it gives them, before any LIMIT. */
function ranked(query, squad) {
  const rows = joined(query, squad)
  const kept = rows.filter((row) => (query.join !== 'JOIN' || row.matched) && (!query.where || holds(query.where, row) === true))
  if (query.order) kept.sort(sorter(query.order))
  return kept.map((row) => rows.indexOf(row))
}

/** The numbers of the rows the query returns. */
export function returned(query, squad) {
  const { limit, offset = 0 } = query
  const all = ranked(query, squad)
  return (limit ? all.slice(offset, offset + limit) : all).sort((a, b) => a - b)
}

/**
 * Why a row is returned, or isn't: every step of the query that decides it, with
 * the row's own values in place of the columns. `is` is true, false or null, as
 * SQL has it. A step is a condition (`sql`), the club's match in the other table
 * (`club`, `country`) or a place in the order (`place`, by the columns in `by`),
 * with `skipped` for one that OFFSET passes over.
 */
export function why(query, squad, i) {
  const row = joined(query, squad)[i]
  const steps = []
  // LEFT JOIN keeps a player without a match, so there it decides nothing.
  if (query.join) steps.push({ club: row.club, country: row.country, is: query.join === 'JOIN' ? row.matched : undefined })
  if (query.join === 'JOIN' && !row.matched) return { steps, returned: false }
  if (query.where) steps.push(...parts(query.where).map((c) => ({ sql: say(c, row), is: holds(c, row) })))
  const all = ranked(query, squad)
  const place = all.indexOf(i) + 1
  const is = returned(query, squad).includes(i)
  if (query.limit && place) steps.push({ place, by: query.order.map(({ col }) => col), skipped: place <= (query.offset ?? 0), is })
  return { steps, returned: is }
}

/* ---------- making them ---------- */

const range = ([lo, hi, step]) => Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) * step)

/** A squad for a line of the team. `last` is its column of words, `gaps` how many NULLs go in `gapsIn`. */
function squadOf(R, line, { names = R.sample(NAMES, ROWS), last = line === 'defenders' ? 'foot' : 'club', words, gapsIn, gaps = 0 } = {}) {
  const numbers = Object.keys(NUMBERS[line])
  const values = numbers.map((col) => R.sample(range(NUMBERS[line][col]), ROWS))
  const choice = words ?? (last === 'foot' ? FEET : R.sample(CLUBS, 3))
  const rows = names.map((name, i) => ({
    name,
    [numbers[0]]: values[0][i],
    [numbers[1]]: values[1][i],
    [last]: R.pick(choice),
  }))
  for (const row of R.sample(rows, gaps)) row[gapsIn] = null
  return { line, cols: ['name', ...numbers, last], rows, clubs: null, numbers, last, words: choice }
}

const sorted = (rows, col, desc) =>
  rows.map((row) => row[col]).filter((v) => v !== null).sort((a, b) => (desc ? b - a : a - b))
const holder = (rows, col, value) => rows.find((row) => row[col] === value).name
const has = (rows, test, least = 1) => rows.filter(test).length >= least

/** A comparison that a player sits exactly on, letting in anything from one player to six. */
function comparison(R, squad, col = R.pick(squad.numbers)) {
  const desc = R.int(0, 1) === 1
  const strict = R.int(0, 1) === 1
  const value = sorted(squad.rows, col, desc)[R.int(1, ROWS - 2)]
  return { col, op: `${desc ? '>' : '<'}${strict ? '' : '='}`, value }
}
const isWord = (R, squad) => ({ col: squad.last, op: '=', value: R.pick(squad.words) })
/** Two or three conditions on different columns, to be put together with AND and OR. */
function conditions(R, squad, n) {
  return R.sample([...squad.numbers.map((col) => comparison(R, squad, col)), isWord(R, squad)], n)
}

/** A player at the club left out of the country table, never one with no club at all. */
const unlisted = ({ rows, clubs }) => rows.find((row) => row.club && !clubs.some(({ club }) => club === row.club))

/** The country table for a squad's clubs, one of the clubs left out of it. */
function withClubs(R, line, gaps) {
  const words = R.sample(CLUBS, 5)
  const squad = squadOf(R, line, { last: 'club', words: words.slice(0, 4), gapsIn: 'club', gaps })
  const [home, away] = R.sample(COUNTRIES, 2)
  const listed = [...words.slice(0, 3), words[4]]
  const clubs = listed.map((club, i) => ({ club, country: i === 0 ? home : i === 1 ? away : R.pick([home, away]) }))
  return { squad: { ...squad, clubs: R.shuffle(clubs) }, home }
}

/*
  Every kind of query. `make(R, line, k)` draws a squad and a query and returns
  them if the query has its catch, or null to draw again; `roundOf` then holds it
  to returning exactly k. `say` is what its explanation needs. `misread` is the
  condition as a learner in a hurry reads it: its answer has to be different.
*/
export const KINDS = [
  {
    id: 'orEqual', level: 1,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const desc = R.int(0, 1) === 1
      const value = sorted(squad.rows, col, desc)[k - 1]
      const op = desc ? '>=' : '<='
      return { squad, query: { where: { col, op, value } }, say: { op, value, name: holder(squad.rows, col, value) } }
    },
  },
  {
    id: 'strict', level: 1,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const desc = R.int(0, 1) === 1
      const value = sorted(squad.rows, col, desc)[k]
      const op = desc ? '>' : '<'
      return { squad, query: { where: { col, op, value } }, say: { op, value, name: holder(squad.rows, col, value) } }
    },
  },
  {
    id: 'equals', level: 1,
    make(R, line) {
      const squad = squadOf(R, line)
      const where = isWord(R, squad)
      return { squad, query: { where }, say: { value: where.value } }
    },
  },
  {
    id: 'notEqual', level: 1,
    make(R, line) {
      const squad = squadOf(R, line)
      const where = { ...isWord(R, squad), op: '<>' }
      return { squad, query: { where }, say: { value: where.value } }
    },
  },
  {
    id: 'between', level: 1,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const values = sorted(squad.rows, col)
      const at = R.int(1, ROWS - k - 1)
      const [from, to] = [values[at], values[at + k - 1]]
      return { squad, query: { where: { col, op: 'BETWEEN', from, to } }, say: { from, to } }
    },
  },
  {
    id: 'inList', level: 1,
    make(R, line) {
      const squad = squadOf(R, line, line === 'defenders' ? {} : { words: R.sample(CLUBS, 4) })
      const list = R.sample(squad.words, 2)
      if (!list.every((word) => has(squad.rows, (row) => row[squad.last] === word))) return null
      return { squad, query: { where: { col: squad.last, op: 'IN', list } }, say: { a: list[0], b: list[1] } }
    },
  },
  {
    id: 'startsWith', level: 1,
    make(R, line, k) {
      const letter = R.pick([...'AKMNSTZ'])
      const starts = NAMES.filter((name) => name[0] === letter)
      if (starts.length < k) return null
      const names = R.shuffle([...R.sample(starts, k), ...R.sample(NAMES.filter((name) => name[0] !== letter), ROWS - k)])
      // The letter further in, or the pattern would be no different from "has a K".
      if (!has(names, (name) => name.slice(1).includes(letter.toLowerCase()) && name[0] !== letter)) return null
      return { squad: squadOf(R, line, { names }), query: { where: { col: 'name', op: 'LIKE', value: `${letter}%` } }, say: { letter } }
    },
  },
  {
    id: 'largest', level: 1,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      return { squad, query: { order: [{ col, desc: true }], limit: k }, say: { col, k } }
    },
  },
  {
    id: 'smallest', level: 1,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      return { squad, query: { order: [{ col }], limit: k }, say: { col, k } }
    },
  },

  {
    id: 'and', level: 2,
    make(R, line) {
      const squad = squadOf(R, line)
      const [a, b] = conditions(R, squad, 2)
      const only = (x, y) => has(squad.rows, (row) => holds(x, row) && !holds(y, row))
      return only(a, b) && only(b, a) ? { squad, query: { where: { and: [a, b] } }, say: {} } : null
    },
  },
  {
    id: 'or', level: 2,
    make(R, line) {
      const squad = squadOf(R, line)
      const [a, b] = conditions(R, squad, 2)
      const only = (x, y) => has(squad.rows, (row) => holds(x, row) && !holds(y, row))
      return only(a, b) && only(b, a) ? { squad, query: { where: { or: [a, b] } }, say: {} } : null
    },
  },
  {
    id: 'isNull', level: 2,
    make(R, line, k) {
      const op = k < 4 ? 'IS NULL' : 'IS NOT NULL'
      const col = R.pick([Object.keys(NUMBERS[line])[1], line === 'defenders' ? 'height' : 'club'])
      const squad = squadOf(R, line, { gapsIn: col, gaps: k < 4 ? k : ROWS - k })
      return { squad, query: { where: { col, op } }, say: { op } }
    },
  },
  {
    id: 'nullNotEqual', level: 2,
    make(R, line) {
      const col = line === 'defenders' ? 'foot' : 'club'
      const squad = squadOf(R, line, { gapsIn: col, gaps: R.int(1, 2) })
      const where = { ...isWord(R, squad), op: '<>' }
      const blank = squad.rows.find((row) => row[col] === null)
      return { squad, query: { where }, say: { name: blank.name, col, value: where.value } }
    },
  },
  {
    id: 'nullCompare', level: 2,
    make(R, line, k) {
      const col = R.pick(Object.keys(NUMBERS[line]))
      const squad = squadOf(R, line, { gapsIn: col, gaps: R.int(1, 2) })
      const desc = R.int(0, 1) === 1
      const value = sorted(squad.rows, col, desc)[k - 1]
      const blank = squad.rows.find((row) => row[col] === null)
      const op = desc ? '>=' : '<='
      return value === undefined ? null : { squad, query: { where: { col, op, value } }, say: { name: blank.name, col } }
    },
  },
  {
    id: 'notIn', level: 2,
    make(R, line) {
      const col = 'club'
      const squad = squadOf(R, line, { last: col, words: R.sample(CLUBS, 4), gapsIn: col, gaps: 1 })
      const list = R.sample(squad.words, 2)
      if (!list.every((word) => has(squad.rows, (row) => row[col] === word))) return null
      return { squad, query: { where: { col, op: 'NOT IN', list } }, say: { name: squad.rows.find((row) => row[col] === null).name, col } }
    },
  },
  {
    id: 'pattern', level: 2,
    make(R, line) {
      const squad = squadOf(R, line)
      const letter = R.pick([...'aieo'])
      const [shape, value] = R.pick([['ends', `%${letter}`], ['second', `_${letter}%`], ['has', `%${R.pick([...'amis'])}%`]])
      // A capital would count in some databases and not in others.
      const letters = value.replace(/[%_]/g, '')
      if (squad.rows.some(({ name }) => name[0].toLowerCase() === letters)) return null
      if (!has(squad.rows, ({ name }) => name.includes(letters) && !like(name, value)) && shape !== 'has') return null
      return { squad, query: { where: { col: 'name', op: 'LIKE', value } }, say: { shape, letter: letters } }
    },
  },
  {
    id: 'filterFirst', level: 2,
    make(R, line, k) {
      const squad = squadOf(R, line, { words: line === 'defenders' ? FEET.slice(0, 2) : R.sample(CLUBS, 2) })
      const where = isWord(R, squad)
      const col = R.pick(squad.numbers)
      const top = sorted(squad.rows, col, true).slice(0, k)
      const inside = squad.rows.filter((row) => holds(where, row))
      // More pass than are kept, and one who doesn't would have made it on the number alone.
      if (inside.length <= k || !has(squad.rows, (row) => !holds(where, row) && top.includes(row[col]))) return null
      return { squad, query: { where, order: [{ col, desc: true }], limit: k }, say: { col, k } }
    },
  },
  {
    id: 'notBetween', level: 2,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const values = sorted(squad.rows, col)
      const at = R.int(1, k - 1)
      const [from, to] = [values[at], values[at + ROWS - k - 1]]
      return { squad, query: { where: { col, op: 'NOT BETWEEN', from, to } }, say: { from, to } }
    },
  },

  {
    id: 'andFirst', level: 3,
    make(R, line) {
      const squad = squadOf(R, line)
      const [a, b, c] = conditions(R, squad, 3)
      return { squad, query: { where: { or: [a, { and: [b, c] }] } }, misread: { and: [{ or: [a, b] }, c] }, say: {} }
    },
  },
  {
    id: 'brackets', level: 3,
    make(R, line) {
      const squad = squadOf(R, line)
      const [a, b, c] = conditions(R, squad, 3)
      return { squad, query: { where: { and: [{ or: [a, b] }, c] } }, misread: { or: [a, { and: [b, c] }] }, say: {} }
    },
  },
  {
    id: 'notEither', level: 3,
    make(R, line) {
      const squad = squadOf(R, line)
      const [a, b] = conditions(R, squad, 2)
      return { squad, query: { where: { not: { or: [a, b] } } }, misread: { or: [{ not: a }, b] }, say: {} }
    },
  },
  {
    id: 'join', level: 3,
    make(R, line) {
      const { squad, home } = withClubs(R, line, R.int(0, 1))
      const missing = unlisted(squad)
      return missing
        ? { squad, query: { join: 'JOIN', where: { col: 'country', op: '=', value: home } }, say: { name: missing.name } }
        : null
    },
  },
  {
    id: 'noMatch', level: 3,
    make(R, line) {
      const { squad } = withClubs(R, line, 1)
      return unlisted(squad) ? { squad, query: { join: 'LEFT JOIN', where: { col: JOIN_COLUMN, op: 'IS NULL' } }, say: {} } : null
    },
  },
  {
    id: 'thanPlayer', level: 3,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const desc = R.int(0, 1) === 1
      const value = sorted(squad.rows, col, desc)[k]
      const name = holder(squad.rows, col, value)
      const query = [`SELECT ${col}`, `FROM ${line}`, `WHERE name = '${name}'`]
      const op = desc ? '>' : '<'
      return { squad, query: { where: { col, op, value, query } }, say: { name, col, value, op } }
    },
  },
  {
    id: 'inQuery', level: 3,
    make(R, line) {
      const { squad, home } = withClubs(R, line, R.int(0, 1))
      const list = squad.clubs.filter((c) => c.country === home).map((c) => c.club)
      if (list.length < 2) return null
      const query = ['SELECT club', 'FROM clubs', `WHERE country = '${home}'`]
      return { squad, query: { where: { col: 'club', op: 'IN', list, query } }, say: { country: home, list } }
    },
  },
  {
    id: 'having', level: 3,
    make(R, line) {
      const words = R.sample(CLUBS, 5)
      const squad = squadOf(R, line, { last: 'club', words, gapsIn: 'club', gaps: R.int(0, 1) })
      const least = R.int(2, 3)
      const list = words.filter((club) => has(squad.rows, (row) => row.club === club, least))
      const query = ['SELECT club', `FROM ${line}`, 'GROUP BY club', `HAVING COUNT(*) >= ${least}`]
      if (!list.length) return null
      return { squad, query: { where: { col: 'club', op: 'IN', list, query } }, say: { least, list } }
    },
  },
  {
    id: 'offset', level: 3,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const col = R.pick(squad.numbers)
      const offset = R.int(1, 2)
      return { squad, query: { order: [{ col, desc: R.int(0, 1) === 1 }], limit: k, offset }, say: { offset, k } }
    },
  },
  {
    id: 'tieBreak', level: 3,
    make(R, line, k) {
      const squad = squadOf(R, line)
      const [first, second] = R.shuffle(squad.numbers)
      const order = [{ col: first, desc: true }, { col: second }]
      // The last one in and the first one out are level on the first column.
      const values = sorted(squad.rows, first, true)
      const [inside, outside] = [values[k - 1], values[k]].map((v) => squad.rows.find((row) => row[first] === v))
      outside[first] = inside[first]
      const [a, b] = [inside, outside].sort((x, y) => x[second] - y[second])
      return { squad, query: { order, limit: k }, say: { a: a.name, b: b.name, first, second } }
    },
  },
]

/** The query's WHERE clause with each of its conditions left out in turn. */
function without(c) {
  if (c.not) return without(c.not).map((inner) => ({ not: inner }))
  const word = c.and ? 'and' : 'or'
  const list = c[word]
  if (!list) return []
  return list.flatMap((part, i) => {
    const rest = list.filter((_, j) => j !== i)
    return [rest.length > 1 ? { [word]: rest } : rest[0], ...without(part).map((p) => ({ [word]: list.map((x, j) => (j === i ? p : x)) }))]
  })
}

/** A squad and a query of one kind that returns exactly `k` of its players. */
export function roundOf(kind, line, k, seed) {
  const R = random(seed)
  for (let attempt = 0; attempt < 20000; attempt++) {
    const made = kind.make(R, line, k)
    if (!made) continue
    const { line: from, cols, rows, clubs } = made.squad
    const squad = { cols, rows, clubs }
    const query = { from, ...made.query }
    const answer = returned(query, squad)
    if (answer.length !== k) continue
    // Not simply the top of the table, or the foot of it.
    if (answer[k - 1] === k - 1 || answer[0] === ROWS - k) continue
    // Every condition counts, and so does reading them in the right order.
    const others = [...(query.where ? without(query.where) : []), ...(made.misread ? [made.misread] : [])]
    if (others.some((where) => returned({ ...query, where }, squad).join() === answer.join())) continue
    return { kind: kind.id, line, squad, query, answer, say: made.say }
  }
  throw new Error(`No ${kind.id} query for ${k} ${line} from ${seed}`)
}

/*
  Which kinds come up. Each level goes round all of its own before repeating
  one: in two halves, each shuffled anew every time round, so that the last few
  of one round and the first few of the next are never the same.
*/
const POOLS = [1, 2, 3].map((level) => {
  const all = random(4000 + level).shuffle(KINDS.filter((kind) => kind.level === level))
  const half = Math.floor(all.length / 2)
  return [all.slice(0, half), all.slice(half)]
})
const perWeek = (level) => WEEK.flat().filter((l) => l === level).length

/** The kind for the `i`th query of a level since the game began. */
function kindAt(level, i) {
  const halves = POOLS[level - 1]
  const size = halves[0].length + halves[1].length
  const R = random(level * 100_000 + Math.floor(i / size))
  return halves.flatMap((half) => R.shuffle(half))[i % size]
}

function build(kinds, mix, seed) {
  const R = random(seed)
  const formation = R.pick(FORMATIONS)
  return {
    level: levelOf(mix),
    formation,
    rounds: kinds.map((kind, i) => roundOf(kind, LINES[i], formation[i], seed * 10 + i + 1)),
  }
}

/** The team everyone picks on day `n`. `weekday` is 0 on Monday, the easiest day. */
export function dailyTeam(n, weekday) {
  const mix = WEEK[weekday]
  // Whole weeks before this one, counted from a Monday, then the days since.
  const weeks = Math.floor((n - 1 + 7 - weekday) / 7)
  const before = (level, slot) =>
    weeks * perWeek(level) + [...WEEK.slice(0, weekday).flat(), ...mix.slice(0, slot)].filter((l) => l === level).length
  return build(mix.map((level, slot) => kindAt(level, before(level, slot))), mix, n * 131)
}

/** One more team, to practise on at a chosen level. */
export function practiceTeam(seed, level) {
  const R = random(seed ^ 0x7e11)
  const mix = R.pick(PRACTICE[level])
  const used = []
  const kinds = mix.map((l) => {
    const kind = R.pick(KINDS.filter((k) => k.level === l && !used.includes(k)))
    used.push(kind)
    return kind
  })
  return build(kinds, mix, seed)
}
