import { beforeAll, describe, expect, it } from 'vitest'
import { KEYWORDS, piecesOf, teamFor } from './selectXi'
import { KINDS, LEVELS, LINES, practiceTeam, returned, roundOf, sqlOf, why } from './selectXiQueries'

/*
  Nobody reads a day's queries before learners do, so a real database does it
  here: SQLite, which comes with Node. It is asked everything the game claims,
  in the words the game shows. The rows go in back to front: an answer that
  leaned on the order they are stored in would give itself away.
*/
const { DatabaseSync } = process.getBuiltinModule('node:sqlite')

const DAYS = 366 * 2
const PRACTICE = 150
const rounds = []
const days = []

beforeAll(() => {
  for (let n = 1; n <= DAYS; n++) {
    const team = teamFor(n)
    days.push(team)
    team.rounds.forEach((round, i) => rounds.push({ ...round, at: `team ${n}, query ${i + 1}` }))
  }
  for (const level of LEVELS) {
    for (let seed = 1; seed <= PRACTICE; seed++) {
      const at = `practice ${level} ${seed}`
      practiceTeam(seed * 7919, level).rounds.forEach((round, i) => rounds.push({ ...round, at: `${at}, query ${i + 1}` }))
    }
  }
})

const quoted = (v) => (v === null ? 'NULL' : typeof v === 'number' ? v : `'${v}'`)
function databaseOf({ line, squad }) {
  const db = new DatabaseSync(':memory:')
  const put = (name, cols, rows) => {
    db.exec(`CREATE TABLE ${name} (${cols.join(', ')})`)
    for (const row of rows.slice().reverse()) {
      db.exec(`INSERT INTO ${name} VALUES (${cols.map((col) => quoted(row[col])).join(', ')})`)
    }
  }
  put(line, squad.cols, squad.rows)
  if (squad.clubs) put('clubs', ['club', 'country'], squad.clubs)
  return db
}
const namesFrom = (db, sql) => db.prepare(sql).all().map(({ name }) => name)

describe('Select XI, held to a real database', () => {
  it('returns the players the query returns, exactly as it is printed', () => {
    const wrong = []
    for (const round of rounds) {
      const db = databaseOf(round)
      const said = round.answer.map((row) => round.squad.rows[row].name).sort()
      const found = namesFrom(db, sqlOf(round.query).join('\n')).sort()
      if (said.join() !== found.join()) wrong.push(`${round.at}: ${said} is not ${found}`)
      db.close()
    }
    expect(wrong).toEqual([])
  })

  it('explains every row as the database would work it out', () => {
    const db = new DatabaseSync(':memory:')
    const verdicts = new Map()
    const verdict = (sql) => {
      if (!verdicts.has(sql)) {
        const { is } = db.prepare(`SELECT (${sql}) AS "is"`).get()
        verdicts.set(sql, is === null ? null : is === 1)
      }
      return verdicts.get(sql)
    }
    const wrong = []
    for (const { at, squad, query, answer, line } of rounds) {
      const unlimited = { ...query, limit: undefined, offset: undefined }
      let order
      squad.rows.forEach((row, i) => {
        const { steps, returned: is } = why(query, squad, i)
        if (is !== answer.includes(i)) wrong.push(`${at}: ${row.name}`)
        for (const step of steps) {
          if (step.sql && verdict(step.sql) !== step.is) wrong.push(`${at}: ${step.sql}`)
          if (step.place) {
            order ??= namesFrom(databaseOf({ line, squad }), sqlOf(unlimited).join('\n'))
            if (order[step.place - 1] !== row.name) wrong.push(`${at}: ${row.name} at ${step.place}`)
          }
        }
      })
    }
    expect(wrong).toEqual([])
    expect(verdicts.size).toBeGreaterThan(1000)
  })
})

describe("Select XI's queries", () => {
  it('fill each line with players from anywhere in the table', () => {
    const rows = Array(7).fill(0)
    for (const { answer, squad, query } of rounds) {
      expect(answer).toEqual(returned(query, squad))
      expect(answer.at(-1), 'the first rows').not.toBe(answer.length - 1)
      expect(answer[0], 'the last rows').not.toBe(7 - answer.length)
      for (const row of answer) rows[row] += 1
    }
    for (const count of rows) expect(count / rounds.length).toBeCloseTo(rows[0] / rounds.length, 1)
    for (const { formation, rounds: three } of days) {
      expect(three.map(({ answer }) => answer.length)).toEqual(formation)
      expect(three.map(({ line }) => line)).toEqual(LINES)
      expect(formation.reduce((a, b) => a + b)).toBe(10)
    }
  })

  it('can be made in every kind, for every line and number of places', () => {
    for (const kind of KINDS) {
      for (const line of LINES) {
        for (const places of [2, 3, 4]) {
          for (let seed = 1; seed <= 5; seed++) {
            expect(roundOf(kind, line, places, seed * 104_729).answer).toHaveLength(places)
          }
        }
      }
    }
  })

  it('never repeat a kind within a day or from one day to the next', () => {
    const kinds = days.map(({ rounds: three }) => three.map(({ kind }) => kind))
    kinds.forEach((today, i) => {
      expect(new Set(today).size, `day ${i + 1}`).toBe(3)
      if (i) expect(today.filter((kind) => kinds[i - 1].includes(kind)), `day ${i + 1}`).toEqual([])
    })
    expect(new Set(kinds.flat()).size).toBe(KINDS.length)
  })

  it('get harder from Monday to Sunday', () => {
    // Team 7 is Monday 28 December 2026.
    expect([7, 8, 9, 10, 11, 12, 13].map((n) => teamFor(n).level)).toEqual([
      'easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard',
    ])
  })

  it('are the same on every phone, and stay as they are', () => {
    // A change here is a change to a puzzle people may be halfway through.
    const { rounds: three } = teamFor(1)
    expect(three.map(({ query }) => sqlOf(query))).toMatchInlineSnapshot(`
      [
        [
          "SELECT name",
          "FROM defenders",
          "WHERE tackles >= 31;",
        ],
        [
          "SELECT name",
          "FROM midfielders",
          "ORDER BY passes DESC",
          "LIMIT 4;",
        ],
        [
          "SELECT name",
          "FROM forwards",
          "WHERE name LIKE '%s%';",
        ],
      ]
    `)
    expect(three.map(({ answer, squad }) => answer.map((row) => squad.rows[row].name))).toMatchInlineSnapshot(`
      [
        [
          "Yusuf",
          "Bola",
          "Efua",
        ],
        [
          "Habiba",
          "Palesa",
          "Salma",
          "Wanjiru",
        ],
        [
          "Nomsa",
          "Esi",
          "Hassan",
        ],
      ]
    `)
  })
})

describe('What Select XI says of its queries', () => {
  it('is true of the players, clubs and numbers it names', () => {
    const withoutClub = ({ name }, { row, squad }) => row(name).club && !squad.clubs.some(({ club }) => club === row(name).club)
    /** The facts in a lesson, beside the rule it teaches. */
    const facts = {
      orEqual: ({ name, value }, { row, where, isIn }) => row(name)[where.col] === value && isIn(name),
      strict: ({ name, value }, { row, where, isIn }) => row(name)[where.col] === value && !isIn(name),
      nullNotEqual: ({ name, col }, { row, isIn }) => row(name)[col] === null && !isIn(name),
      nullCompare: ({ name, col }, { row, isIn }) => row(name)[col] === null && !isIn(name),
      notIn: ({ name, col }, { row, isIn }) => row(name)[col] === null && !isIn(name),
      join: (say, on) => withoutClub(say, on) && !on.isIn(say.name),
      thanPlayer: ({ name, col, value }, { row, isIn }) => row(name)[col] === value && !isIn(name),
      inQuery: ({ country, list }, { squad }) =>
        squad.clubs.filter((c) => c.country === country).map(({ club }) => club).join() === list.join(),
      having: ({ least, list }, { squad }) => {
        const clubs = [...new Set(squad.rows.map(({ club }) => club))].filter(Boolean)
        const big = clubs.filter((club) => squad.rows.filter((row) => row.club === club).length >= least)
        return big.sort().join() === list.slice().sort().join()
      },
      tieBreak: ({ a, b, first, second }, { row, isIn }) =>
        row(a)[first] === row(b)[first] && row(a)[second] < row(b)[second] && isIn(a) && !isIn(b),
      largest: ({ k }, { query }) => query.limit === k,
      smallest: ({ k }, { query }) => query.limit === k,
      filterFirst: ({ k }, { query }) => query.limit === k,
      offset: ({ k, offset }, { query }) => query.limit === k && query.offset === offset,
    }
    const wrong = []
    const checked = new Set()
    for (const { kind, say, squad, query, answer, at } of rounds) {
      if (!facts[kind]) continue
      checked.add(kind)
      const row = (name) => squad.rows.find((r) => r.name === name)
      const isIn = (name) => answer.includes(squad.rows.indexOf(row(name)))
      if (!facts[kind](say, { squad, query, where: query.where, row, isIn })) wrong.push(`${at}, ${kind}: ${JSON.stringify(say)}`)
    }
    expect(wrong).toEqual([])
    expect([...checked].sort()).toEqual(Object.keys(facts).sort())
  })

  it('marks every keyword on screen, and nothing else, as one to ask about', () => {
    const seen = new Set()
    for (const { query, at } of rounds) {
      for (const line of sqlOf(query)) {
        const pieces = piecesOf(line)
        expect(pieces.map(({ text }) => text).join(''), at).toBe(line)
        for (const { text, word, value } of pieces) {
          if (word) seen.add(word)
          else if (!value) expect(text, line).not.toMatch(/[A-Z<>=]/)
        }
      }
    }
    expect([...seen].sort()).toEqual(KEYWORDS.slice().sort())
  })
})
