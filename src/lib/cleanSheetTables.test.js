import { describe, it, expect } from 'vitest'

import { LEVELS, MISTAKE_KINDS, address, dailySheet, practiceSheet } from './cleanSheetTables'

/*
  Is Clean Sheet fair? Every table is made up on the learner's phone and nobody
  looks at it first, so this looks at four years of them.

  The referee below never sees what was planted. It reads only the text on
  screen, the way a careful analyst would, and lists everything that cannot be
  right. A fair sheet is one where it finds exactly the three planted mistakes,
  and nothing at all in the table before they went in. And whatever a formula is
  said to give, `spreadsheet` works out from the same cells: learners are told
  to try these in a real one.
*/

const isWhole = (s) => /^\d+$/.test(s)
const DAYS = { Jan: 31, Feb: 28, Mar: 31, Apr: 30, May: 31, Jun: 30, Jul: 31, Aug: 31, Sep: 30, Oct: 31, Nov: 30, Dec: 31 }
const NAMES = Object.keys(DAYS)
const TOWNS = ['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret']
/** What each table's number columns can sensibly hold. */
const RANGES = {
  momo: { 3: [100, 5000] },
  market: { 1: [1, 15], 2: [5, 60], 3: [5, 999] },
  rides: { 3: [1000, 15000] },
  weather: { 1: [0, 60], 2: [15, 35], 3: [0, 40] },
  register: { 1: [20, 50], 2: [0, 99], 3: [0, 20] },
  league: { 1: [1, 20], 2: [0, 30], 3: [0, 20], 4: [0, 20], 5: [0, 60] },
}

/** Everything wrong with a table, as [what, cells] merged where they share a cell. */
function referee(theme, grid) {
  const found = []
  const flag = (what, ...cells) => found.push({ what, cells: cells.map(String) })

  grid.forEach((row, r) => {
    const bad = new Set()
    for (const [key, [lo, hi]] of Object.entries(RANGES[theme])) {
      const c = Number(key)
      if (!isWhole(row[c]) || Number(row[c]) < lo || Number(row[c]) > hi) {
        bad.add(c)
        flag(`cannot be ${JSON.stringify(row[c])}`, [r, c])
      }
    }
    const n = (c) => Number(row[c])
    const usable = (...cs) => cs.every((c) => !bad.has(c))

    if (theme === 'momo') {
      if (!TOWNS.includes(row[1])) flag('unknown town', [r, 1])
      const [d, m, y] = row[2].split('/').map(Number)
      if (y !== 26) flag('wrong year', [r, 2])
      else if (d < 1 || d > DAYS[NAMES[m - 1]]) flag('no such date', [r, 2])
    }
    if (theme === 'market' && usable(1, 2, 3) && n(1) * n(2) !== n(3)) {
      flag('total is off', [r, 1], [r, 2], [r, 3])
    }
    if (theme === 'rides') {
      const [left, arrived] = [1, 2].map((c) => {
        const [h, m] = row[c].split(':').map(Number)
        if (h < 24 && m < 60) return h * 60 + m
        flag('no such time', [r, c])
        return null
      })
      if (left !== null && arrived !== null && arrived <= left) flag('arrives first', [r, 1], [r, 2])
    }
    if (theme === 'weather') {
      const [d, m] = row[0].split(' ')
      if (Number(d) > DAYS[m]) flag('no such date', [r, 0])
      if (usable(2, 3) && n(3) >= n(2)) flag('low above high', [r, 2], [r, 3])
    }
    if (theme === 'register' && usable(1, 2, 3) && n(2) + n(3) !== n(1)) {
      flag('does not add up', [r, 1], [r, 2], [r, 3])
    }
    if (theme === 'league') {
      if (usable(1, 2) && n(2) > n(1)) flag('more wins than matches', [r, 1], [r, 2])
      if (usable(1, 2, 3, 4) && n(2) + n(3) + n(4) !== n(1)) {
        flag('matches do not add up', [r, 1], [r, 2], [r, 3], [r, 4])
      }
      if (usable(2, 3, 5) && 3 * n(2) + n(3) !== n(5)) flag('points are off', [r, 2], [r, 3], [r, 5])
    }
  })

  // The first column of every table names its row, so nothing in it repeats.
  const seen = new Map()
  grid.forEach((row, r) => {
    if (seen.has(row[0])) flag('repeated', [seen.get(row[0]), 0], [r, 0])
    else seen.set(row[0], r)
  })

  const merged = []
  for (const { what, cells } of found) {
    const same = merged.find((m) => m.cells.some((k) => cells.includes(k)))
    if (same) {
      same.cells.push(...cells)
      same.what.push(what)
    } else merged.push({ cells: [...cells], what: [what] })
  }
  return merged
}

/** Works out the handful of formulas the tips use, as a spreadsheet would on this table. */
function spreadsheet(formula, grid) {
  const cell = (at) => grid[Number(at.slice(1)) - 2]['ABCDEF'.indexOf(at[0])]
  // What the sheet stores: numbers and times as numbers, everything else as the text it is.
  const value = (at) => {
    const { text, left } = cell(at)
    if (left || text === '') return text
    const time = text.match(/^(\d+):(\d+)$/)
    return time ? Number(time[1]) * 60 + Number(time[2]) : /^-?\d+$/.test(text) ? Number(text) : text
  }
  const range = (from, to) => {
    const out = []
    for (let c = from.charCodeAt(0); c <= to.charCodeAt(0); c++) {
      for (let r = Number(from.slice(1)); r <= Number(to.slice(1)); r++) {
        out.push(value(String.fromCharCode(c) + r))
      }
    }
    return out
  }
  const numbers = (list) => list.filter((v) => typeof v === 'number')
  const rules = [
    [/^=COUNTBLANK\((\w\d):(\w\d)\)$/, (a, b) => range(a, b).filter((v) => v === '').length],
    [/^=COUNTIF\((\w\d):(\w\d),"<0"\)$/, (a, b) => numbers(range(a, b)).filter((v) => v < 0).length],
    [/^=COUNTIF\((\w\d):(\w\d),"([^"<]+)"\)$/, (a, b, text) => range(a, b).filter((v) => v === text).length],
    [/^=COUNTIF\((\w\d):(\w\d),(\w\d)\)$/, (a, b, at) => range(a, b).filter((v) => v === value(at)).length],
    [/^=ISNUMBER\((\w\d)\)$/, (at) => typeof value(at) === 'number'],
    [/^=MAX\((\w\d):(\w\d)\)$/, (a, b) => Math.max(...numbers(range(a, b)))],
    [/^=SUM\((\w\d):(\w\d)\)$/, (a, b) => numbers(range(a, b)).reduce((x, y) => x + y, 0)],
    [/^=(\w\d)\*(\w\d)$/, (a, b) => value(a) * value(b)],
    [/^=(\w\d)\+(\w\d)$/, (a, b) => value(a) + value(b)],
    [/^=3\*(\w\d)\+(\w\d)$/, (a, b) => 3 * value(a) + value(b)],
    [/^=(\w\d)<(\w\d)$/, (a, b) => value(a) < value(b)],
    [/^=(\w\d)>(\w\d)$/, (a, b) => value(a) > value(b)],
  ]
  for (const [shape, work] of rules) {
    const m = formula.match(shape)
    if (m) return String(work(...m.slice(1))).toUpperCase()
  }
  return `not a formula this test knows: ${formula}`
}

const daily = Array.from({ length: 365 * 4 }, (_, i) => ({
  name: `day ${i + 1}`,
  ...dailySheet(i + 1, i % 7),
}))
const practice = LEVELS.flatMap((asked) =>
  Array.from({ length: 1000 }, (_, i) => ({
    name: `practice ${asked} ${1000 + i * 37}`,
    asked,
    ...practiceSheet(1000 + i * 37, asked),
  })),
)
const all = [...daily, ...practice]
const text = (p) => p.grid.map((row) => row.map((cell) => cell.text))
const picture = (p) =>
  `${p.name}, ${p.theme}\n${text(p).map((row) => row.join(' | ')).join('\n')}\n${JSON.stringify(p.mistakes)}`
/** The sheets that break a rule, shown as they'd look: [] when none does. */
const broken = (rule) => all.filter((p) => !rule(p)).slice(0, 3).map(picture)

describe('every sheet is fair', () => {
  it('is spotless before the mistakes go in', () => {
    expect(broken((p) => referee(p.theme, p.clean).length === 0)).toEqual([])
  })

  it('has exactly the three mistakes a careful reader would find', () => {
    expect(
      broken((p) => {
        const reports = referee(p.theme, text(p))
        return (
          reports.length === 3 &&
          p.mistakes.length === 3 &&
          p.mistakes.every((m) => {
            const cells = m.cells.map(String)
            return reports.filter((f) => f.cells.some((k) => cells.includes(k))).length === 1
          })
        )
      }),
    ).toEqual([])
  })

  it('accepts every cell of a contradiction, whichever side it is spotted from', () => {
    expect(
      broken((p) => {
        const accepted = new Set(p.mistakes.flatMap((m) => m.cells.map(String)))
        return referee(p.theme, text(p)).every((f) => f.cells.every((k) => accepted.has(k)))
      }),
    ).toEqual([])
  })

  it('never puts two mistakes in one cell, and counts each changed cell as an answer', () => {
    expect(
      broken((p) => {
        const cells = p.mistakes.flatMap((m) => m.cells.map(String))
        return (
          new Set(cells).size === cells.length &&
          p.mistakes.every((m) => m.wrong.every((at) => m.cells.map(String).includes(String(at))))
        )
      }),
    ).toEqual([])
  })

  it('gives a formula that works out to what it says', () => {
    expect(
      broken((p) =>
        p.mistakes.every(
          ({ tip }) => !tip.formula || spreadsheet(tip.formula, p.grid) === tip.gives,
        ),
      ),
    ).toEqual([])
  })

  it('puts text on the left and numbers on the right, as a spreadsheet does', () => {
    expect(
      broken((p) =>
        p.grid.every((row) =>
          row.every(({ text: t, left }, c) => p.types[c] !== 'num' || t === '' || left === !/^-?\d+$/.test(t)),
        ),
      ),
    ).toEqual([])
  })

  it('keeps every cell short enough for a phone', () => {
    expect(broken((p) => p.grid.every((row) => row.every((cell) => cell.text.length <= 9)))).toEqual([])
  })
})

describe('which sheet comes when', () => {
  it('is the same on every phone', () => {
    for (const n of [1, 2, 17, 365, 900]) expect(dailySheet(n, 3)).toEqual(dailySheet(n, 3))
    expect(practiceSheet(42, 'hard')).toEqual(practiceSheet(42, 'hard'))
  })

  it('uses all six tables in every run of six days, and none two days running', () => {
    for (let i = 1; i < daily.length; i++) {
      expect(daily[i].theme, daily[i].name).not.toBe(daily[i - 1].theme)
    }
    for (let i = 0; i + 6 <= daily.length; i += 6) {
      expect(new Set(daily.slice(i, i + 6).map((p) => p.theme)).size).toBe(6)
    }
  })

  it('runs from easy on Monday to hard on Sunday, and practice is as hard as asked', () => {
    const levels = [0, 1, 2, 3, 4, 5, 6].map((d) => [
      ...new Set(daily.filter((_, i) => i % 7 === d).map((p) => p.level)),
    ])
    expect(levels).toEqual([['easy'], ['easy'], ['medium'], ['medium'], ['medium'], ['hard'], ['hard']])
    expect(practice.filter((p) => p.level !== p.asked)).toEqual([])
  })

  it('brings every kind of mistake within the first year', () => {
    const seen = new Set(daily.slice(0, 365).flatMap((p) => p.mistakes.map((m) => `${p.theme} ${m.kind}`)))
    const kinds = Object.entries(MISTAKE_KINDS).flatMap(([theme, list]) => list.map((k) => `${theme} ${k}`))
    expect(kinds.filter((k) => !seen.has(k))).toEqual([])
  })
})

it('names a cell as a spreadsheet does, the header being row 1', () => {
  expect([address(0, 0), address(5, 3), address(2, 5)]).toEqual(['A2', 'D7', 'F4'])
})
