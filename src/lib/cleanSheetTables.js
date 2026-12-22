/**
 * Clean Sheet's tables: a small spreadsheet with three mistakes planted in it,
 * made from the sheet's number.
 *
 * Pure and seeded, like the rest of the app: the same number gives the same
 * table on every phone, with no network and no question bank to run out.
 *
 * WHAT IS ENGLISH, AND WHY
 * The table itself, headers included, is English in every language, as lesson
 * titles are. It is practice for the course's own spreadsheets, and half the
 * clues are how those lay out a cell: text on the left, numbers on the right.
 * What is said ABOUT it is the learner's language. A mistake carries the
 * values its sentence needs (`say`) and the check that would catch it (`tip`);
 * src/i18n/cleanSheetStrings.js has the sentences.
 *
 * THE FAIRNESS RULE
 * Where a mistake is a contradiction between cells (4 × 12 is not 84), flagging
 * ANY cell in it counts: nobody loses a life for spotting the right problem
 * from the wrong side. `cells` are the ones that count, `wrong` the ones that
 * were changed. cleanSheetTables.test.js holds every sheet to it with a referee
 * that reads only the finished table.
 *
 * CHANGING THIS CHANGES EVERY SHEET FROM THE NEXT DEPLOY ON
 * Results already saved stand (cleanSheet.js keeps hits and misses, not
 * answers), but a learner halfway through the day's sheet would see their
 * marks on another table.
 */

/* ---------- seeded randomness ---------- */

function random(seed) {
  let a = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  const pick = (list) => list[int(0, list.length - 1)]
  const shuffle = (list) => {
    const out = list.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return { int, pick, shuffle, sample: (list, k) => shuffle(list).slice(0, k) }
}

/* ---------- small helpers ---------- */

const ROWS = 6
const LETTERS = 'ABCDEF'
/** The spreadsheet's name for a cell. Row 1 is the header. */
export const address = (r, c) => `${LETTERS[c]}${r + 2}`
const column = (c) => `${LETTERS[c]}2:${LETTERS[c]}${ROWS + 1}`

const WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six',
  'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** April, June, September and November: the months where a 31st is always wrong. */
const SHORT_MONTHS = [3, 5, 8, 10]
const two = (n) => String(n).padStart(2, '0')
const clock = (mins) => `${two(Math.floor(mins / 60))}:${two(mins % 60)}`

/** Where two neighbouring digits of `n` can trade places and leave another whole number. */
function swaps(n) {
  const s = String(n)
  return [...s.slice(1)].flatMap((d, i) => (d !== s[i] && !(i === 0 && d === '0') ? [i] : []))
}
/** `n` with two of them swapped: 84 for 48. */
function swapDigits(R, n) {
  const s = String(n)
  const i = R.pick(swaps(n))
  return Number(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2))
}

/** Swaps two letters inside a word, never its first or last. */
function swapLetters(R, word) {
  const spots = []
  for (let i = 1; i < word.length - 2; i++) if (word[i] !== word[i + 1]) spots.push(i)
  const i = R.pick(spots)
  return word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2)
}

/** Replaces one zero with the capital letter O. */
function zeroToO(R, text) {
  const i = R.pick([...text].flatMap((ch, at) => (ch === '0' ? [at] : [])))
  return `${text.slice(0, i)}O${text.slice(i + 1)}`
}

/* ---------- mistakes any number column can have ---------- */

const emptyCell = (c) => ({
  kind: 'blank', level: 1,
  plant: (R, t) => t.at(R, () => true, (r, row) => ({
    cells: [[r, c]], put: [[r, c, '']],
    say: { at: address(r, c), right: row[c] },
    tip: { id: 'countEmpty', formula: `=COUNTBLANK(${column(c)})`, gives: '1' },
  })),
})

const minus = (c) => ({
  kind: 'minus', level: 1,
  plant: (R, t) => t.at(R, (row) => row[c] > 0, (r, row) => ({
    cells: [[r, c]], put: [[r, c, `-${row[c]}`]],
    say: { value: row[c] },
    tip: { id: 'countNegative', formula: `=COUNTIF(${column(c)},"<0")`, gives: '1' },
  })),
})

const asWord = (c) => ({
  kind: 'word', level: 1,
  plant: (R, t) => t.at(R, (row) => row[c] >= 1 && row[c] <= 12, (r, row) => ({
    cells: [[r, c]], put: [[r, c, WORDS[row[c]], true]],
    say: { wrong: WORDS[row[c]] },
    tip: { id: 'isNumber', formula: `=ISNUMBER(${address(r, c)})`, gives: 'FALSE' },
  })),
})

const letterO = (columns) => ({
  kind: 'letterO', level: 3,
  plant: (R, t) => {
    const hasZero = (row, c) => t.show(row[c], c).includes('0')
    const c = R.pick(columns.filter((k) => t.free().some((r) => hasZero(t.rows[r], k))))
    if (c === undefined) return null
    return t.at(R, (row) => hasZero(row, c), (r, row) => ({
      cells: [[r, c]], put: [[r, c, zeroToO(R, t.show(row[c], c)), true]],
      say: {},
      tip: { id: 'isNumber', formula: `=ISNUMBER(${address(r, c)})`, gives: 'FALSE' },
    }))
  },
})

/** The same name twice in a column where each belongs once. */
const repeated = (level) => ({
  kind: 'duplicate', level,
  plant: (R, t) => t.pair(R, (a, b, rowA) => ({
    cells: [[a, 0], [b, 0]], put: [[b, 0, rowA[0]]],
    say: { value: rowA[0], a: address(a, 0), b: address(b, 0) },
    tip: { id: 'countValue', formula: `=COUNTIF(${column(0)},"${rowA[0]}")`, gives: '2' },
  })),
})

/** Two extra zeros on an amount. */
const twoZeros = (c) => ({
  kind: 'scale', level: 1,
  plant: (R, t) => t.at(R, () => true, (r, row) => ({
    cells: [[r, c]], put: [[r, c, `${row[c]}00`]],
    say: { wrong: `${row[c]}00`, right: row[c] },
    tip: { id: 'biggest', formula: `=MAX(${column(c)})`, gives: `${row[c]}00` },
  })),
})

/* ---------- the six tables ---------- */

const THEMES = [
  {
    // Mobile money, Kenya
    id: 'momo',
    cols: ['Ref', 'Town', 'Date', 'KSh sent'],
    types: ['text', 'text', 'date', 'num'],
    show: (v) => String(v),
    make(R) {
      const m = R.pick(SHORT_MONTHS)
      const towns = R.sample(['Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Eldoret'], R.int(2, 3))
      const town = R.shuffle(Array.from({ length: ROWS }, (_, i) => towns[i % towns.length]))
      const days = R.sample(Array.from({ length: 26 }, (_, i) => i + 2), ROWS).sort((a, b) => a - b)
      const refs = new Set()
      while (refs.size < ROWS) refs.add(`MT${R.int(1, 9)}${R.int(1, 9)}${R.int(1, 9)}`)
      const ref = [...refs]
      return days.map((d, i) => [ref[i], town[i], `${two(d)}/${two(m + 1)}/26`, R.int(4, 98) * 50])
    },
    slips: [
      emptyCell(3),
      minus(3),
      twoZeros(3),
      {
        kind: 'spelling', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const wrong = swapLetters(R, row[1])
          return {
            cells: [[r, 1]], put: [[r, 1, wrong]],
            say: { wrong, right: row[1] },
            tip: { id: 'countSpelling', formula: `=COUNTIF(${column(1)},"${wrong}")`, gives: '1' },
          }
        }),
      },
      repeated(2),
      {
        kind: 'year', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 2]], put: [[r, 2, `${row[2].slice(0, 6)}62`]],
          say: {},
          tip: { id: 'sortDates' },
        })),
      },
      {
        kind: 'date', level: 3,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 2]], put: [[r, 2, `31${row[2].slice(2)}`, true]],
          say: { month: MONTHS[Number(row[2].slice(3, 5)) - 1] },
          tip: { id: 'onlyDates' },
          // Last, where the 31st would come in dates that run in order.
        }), ROWS - 1),
      },
      letterO([3]),
    ],
  },
  {
    // Market day, Kumasi: Total = kg × price
    id: 'market',
    cols: ['Item', 'Kg', 'Price', 'Total'],
    types: ['text', 'num', 'num', 'num'],
    show: (v) => String(v),
    make(R) {
      const items = R.sample(
        ['Tomatoes', 'Onions', 'Rice', 'Yam', 'Beans', 'Pepper', 'Plantain', 'Maize', 'Okra', 'Ginger'],
        ROWS,
      )
      const price = R.sample([12, 14, 15, 16, 18, 20, 24, 25, 28, 30, 32, 35, 40, 45, 48], ROWS)
      return items.map((item, i) => {
        const kg = R.int(2, 9)
        return [item, kg, price[i], kg * price[i]]
      })
    },
    slips: [
      emptyCell(1),
      minus(1),
      asWord(1),
      {
        kind: 'unit', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 1]], put: [[r, 1, `${row[1]} kg`, true]],
          say: { wrong: `${row[1]} kg` },
          tip: { id: 'isNumber', formula: `=ISNUMBER(${address(r, 1)})`, gives: 'FALSE' },
        })),
      },
      {
        kind: 'duplicate', level: 2,
        plant: (R, t) => t.pair(R, (a, b, rowA) => ({
          cells: [0, 1, 2, 3].flatMap((c) => [[a, c], [b, c]]),
          put: rowA.map((v, c) => [b, c, String(v)]),
          say: { a: a + 2, b: b + 2, value: rowA[0] },
          tip: { id: 'countValue', formula: `=COUNTIF(${column(0)},"${rowA[0]}")`, gives: '2' },
        })),
      },
      {
        kind: 'sum', level: 3,
        plant: (R, t) => t.at(R, (row) => swaps(row[3]).length > 0, (r, row) => {
          const wrong = swapDigits(R, row[3])
          return {
            cells: [[r, 1], [r, 2], [r, 3]], put: [[r, 3, String(wrong)]],
            say: { kg: row[1], price: row[2], right: row[3], wrong },
            tip: {
              id: 'totalAgain',
              formula: `=${address(r, 1)}*${address(r, 2)}`,
              gives: String(row[3]),
            },
          }
        }),
      },
      letterO([2, 3]),
    ],
  },
  {
    // Boda rides, Kampala: all on one day
    id: 'rides',
    cols: ['Rider', 'Left', 'Arrived', 'Fare'],
    types: ['text', 'time', 'time', 'num'],
    show: (v, c) => (c === 1 || c === 2 ? clock(v) : String(v)),
    make(R) {
      const riders = R.sample(
        ['Okello', 'Achan', 'Kato', 'Nambi', 'Mugisha', 'Apio', 'Ssali', 'Akello', 'Opio'],
        ROWS,
      )
      return riders.map((rider) => {
        const left = R.int(13 * 60, 18 * 60 + 40)
        return [rider, left, left + R.int(11, 34), R.int(6, 18) * 500]
      })
    },
    slips: [
      emptyCell(2),
      minus(3),
      twoZeros(3),
      {
        kind: 'time', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const c = R.pick([1, 2])
          const wrong = `${two(Math.floor(row[c] / 60))}:${R.int(61, 95)}`
          return { cells: [[r, c]], put: [[r, c, wrong]], say: { wrong }, tip: { id: 'onlyTimes' } }
        }),
      },
      {
        kind: 'morning', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const wrong = clock(row[2] - 600)
          return {
            cells: [[r, 1], [r, 2]], put: [[r, 2, wrong]],
            say: { left: clock(row[1]), wrong, right: clock(row[2]) },
            tip: {
              id: 'arrivesFirst',
              formula: `=${address(r, 2)}<${address(r, 1)}`,
              gives: 'TRUE',
            },
          }
        }),
      },
      {
        kind: 'order', level: 3,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 1], [r, 2]], put: [[r, 1, clock(row[2])], [r, 2, clock(row[1])]],
          say: { minutes: row[2] - row[1] },
          tip: {
            id: 'arrivesFirst',
            formula: `=${address(r, 2)}<${address(r, 1)}`,
            gives: 'TRUE',
          },
        })),
      },
      letterO([3]),
    ],
  },
  {
    // Weather log, Addis Ababa: one row for each day
    id: 'weather',
    cols: ['Day', 'Rain mm', 'High °C', 'Low °C'],
    types: ['date', 'num', 'num', 'num'],
    show: (v) => String(v),
    make(R, kinds) {
      const m = R.pick(SHORT_MONTHS)
      // The month-end mistake needs a table that runs past the 30th.
      const start = kinds.includes('date') ? 26 : R.int(3, 20)
      const day = (i) =>
        start + i > 30 ? `${start + i - 30} ${MONTHS[m + 1]}` : `${start + i} ${MONTHS[m]}`
      const rain = R.sample([2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20], ROWS)
      return Array.from({ length: ROWS }, (_, i) => [day(i), rain[i], R.int(21, 27), R.int(8, 13)])
    },
    slips: [
      emptyCell(1),
      minus(1),
      {
        kind: 'scale', level: 1,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 2]], put: [[r, 2, `${row[2]}0`]],
          say: { wrong: `${row[2]}0`, right: row[2] },
          tip: { id: 'biggest', formula: `=MAX(${column(2)})`, gives: `${row[2]}0` },
        })),
      },
      {
        // Never beside `scale`: both tips ask for the column's biggest value.
        kind: 'fahrenheit', level: 2, notWith: 'scale',
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const wrong = Math.round((row[2] * 9) / 5 + 32)
          return {
            cells: [[r, 2]], put: [[r, 2, String(wrong)]],
            say: { wrong, right: row[2] },
            tip: { id: 'biggest', formula: `=MAX(${column(2)})`, gives: String(wrong) },
          }
        }),
      },
      {
        kind: 'swapped', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => ({
          cells: [[r, 2], [r, 3]], put: [[r, 2, String(row[3])], [r, 3, String(row[2])]],
          say: { low: row[2], high: row[3] },
          tip: {
            id: 'lowAboveHigh',
            formula: `=${address(r, 3)}>${address(r, 2)}`,
            gives: 'TRUE',
          },
        })),
      },
      {
        kind: 'duplicate', level: 2,
        // The day before, again: the days run in order, so its own is missing.
        plant: (R, t) => {
          const spots = t.free().filter((r) => r > 0 && r < ROWS - 1 && t.free().includes(r - 1))
          if (!spots.length) return null
          const r = R.pick(spots)
          t.take(r, r - 1)
          const value = t.rows[r - 1][0]
          return {
            cells: [[r - 1, 0], [r, 0]], put: [[r, 0, value]],
            say: { value, right: t.rows[r][0] },
            tip: {
              id: 'countValue',
              formula: `=COUNTIF(${column(0)},${address(r, 0)})`,
              gives: '2',
            },
          }
        },
      },
      {
        kind: 'date', level: 3,
        plant: (R, t) => t.at(R, (row) => row[0].startsWith('1 '), (r, row) => {
          const month = MONTHS[MONTHS.indexOf(row[0].slice(2)) - 1]
          return {
            cells: [[r, 0]], put: [[r, 0, `31 ${month}`, true]],
            say: { month, right: row[0] },
            tip: { id: 'onlyDates' },
          }
        }),
      },
      letterO([1, 3]),
    ],
  },
  {
    // School register, Dakar: Enrolled = present + absent
    id: 'register',
    cols: ['Class', 'Enrolled', 'Present', 'Absent'],
    types: ['text', 'num', 'num', 'num'],
    show: (v) => String(v),
    make(R, kinds) {
      const names = R.sample(['3A', '3B', '4A', '4B', '5A', '5B', '6A', '6B'], ROWS).sort()
      const rows = names.map((name) => {
        const enrolled = R.int(27, 46)
        const absent = R.int(1, 6)
        return [name, enrolled, enrolled - absent, absent]
      })
      // The letter-O mistake needs a zero to replace.
      if (kinds.includes('letterO')) {
        const r = R.int(0, ROWS - 1)
        rows[r] = [rows[r][0], 40, 40 - rows[r][3], rows[r][3]]
      }
      return rows
    },
    slips: [
      emptyCell(2),
      minus(3),
      asWord(3),
      {
        kind: 'over', level: 2,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const wrong = row[1] + R.int(3, 12)
          return {
            cells: [[r, 1], [r, 2], [r, 3]], put: [[r, 2, String(wrong)]],
            say: { wrong, enrolled: row[1] },
            tip: {
              id: 'moreThanEnrolled',
              formula: `=${address(r, 2)}>${address(r, 1)}`,
              gives: 'TRUE',
            },
          }
        }),
      },
      repeated(2),
      {
        kind: 'sum', level: 3,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const present = row[2] - R.int(1, 3)
          const sum = present + row[3]
          return {
            cells: [[r, 1], [r, 2], [r, 3]], put: [[r, 2, String(present)]],
            say: { present, absent: row[3], sum, enrolled: row[1] },
            tip: {
              id: 'matchEnrolled',
              formula: `=${address(r, 2)}+${address(r, 3)}`,
              gives: String(sum),
            },
          }
        }),
      },
      letterO([1, 2]),
    ],
  },
  {
    // Five-a-side table, Lagos: a win is 3 points, a draw is 1
    id: 'league',
    cols: ['Team', 'P', 'W', 'D', 'L', 'Pts'],
    types: ['text', 'num', 'num', 'num', 'num', 'num'],
    show: (v) => String(v),
    make(R) {
      const teams = R.sample(
        ['Eagles', 'Lions', 'Comets', 'Rovers', 'Stars', 'Sharks', 'Kings', 'Hawks'],
        ROWS,
      )
      const played = R.int(9, 12)
      return teams
        .map((team) => {
          const won = R.int(1, played - 4)
          const drawn = R.int(1, Math.min(4, played - won - 1))
          return [team, played, won, drawn, played - won - drawn, 3 * won + drawn]
        })
        .sort((a, b) => b[5] - a[5] || b[2] - a[2])
    },
    slips: [
      emptyCell(4),
      minus(4),
      asWord(2),
      {
        kind: 'over', level: 2,
        // Impossible wins also break the match count and the points, so any
        // number in the row counts.
        plant: (R, t) => t.at(R, (row) => row[2] < 10 && row[2] + 10 > row[1], (r, row) => ({
          cells: [1, 2, 3, 4, 5].map((c) => [r, c]), put: [[r, 2, `${row[2] + 10}`]],
          say: { wrong: row[2] + 10, played: row[1], right: row[2] },
          tip: {
            id: 'moreThanPlayed',
            formula: `=${address(r, 2)}>${address(r, 1)}`,
            gives: 'TRUE',
          },
        })),
      },
      repeated(2),
      {
        kind: 'points', level: 3,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const wrong = row[5] + R.pick([-2, -1, 1, 2])
          return {
            cells: [[r, 2], [r, 3], [r, 5]], put: [[r, 5, String(wrong)]],
            say: { won: row[2], drawn: row[3], right: row[5], wrong },
            tip: {
              id: 'pointsAgain',
              formula: `=3*${address(r, 2)}+${address(r, 3)}`,
              gives: String(row[5]),
            },
          }
        }),
      },
      {
        kind: 'sum', level: 3,
        plant: (R, t) => t.at(R, () => true, (r, row) => {
          const lost = row[4] + 1
          const sum = row[2] + row[3] + lost
          return {
            cells: [[r, 1], [r, 2], [r, 3], [r, 4]], put: [[r, 4, String(lost)]],
            say: { won: row[2], drawn: row[3], lost, sum, played: row[1] },
            tip: {
              id: 'matchPlayed',
              formula: `=SUM(${address(r, 2)}:${address(r, 4)})`,
              gives: String(sum),
            },
          }
        }),
      },
    ],
  },
]

/** Every table, and the kinds of mistake it can have: the sentences each language needs. */
export const MISTAKE_KINDS = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme.slips.map((slip) => slip.kind)]),
)

/* ---------- putting a sheet together ---------- */

export const LEVELS = ['easy', 'medium', 'hard']
/** How hard each of the day's three mistakes is, Monday to Sunday. */
const WEEK = [[1, 1, 1], [1, 1, 2], [1, 2, 2], [1, 2, 2], [1, 2, 3], [2, 2, 3], [2, 3, 3]]
const PRACTICE = {
  easy: [[1, 1, 1], [1, 1, 2]],
  medium: [[1, 2, 2], [1, 2, 3]],
  hard: [[2, 2, 3], [2, 3, 3]],
}
const levelOf = (mix) => LEVELS.find((level) => PRACTICE[level].some((m) => m.join() === mix.join()))

/** The table being filled: hands out unused rows, so two mistakes never share one. */
function board(theme, rows) {
  let left = rows.map((_, i) => i)
  const take = (...rows) => {
    left = left.filter((r) => !rows.includes(r))
  }
  return {
    rows,
    show: theme.show,
    take,
    free: () => left,
    at(R, fits, build, prefer) {
      const spots = left.filter((r) => fits(rows[r]))
      if (!spots.length) return null
      const r = spots.includes(prefer) ? prefer : R.pick(spots)
      take(r)
      return build(r, rows[r])
    },
    pair(R, build) {
      if (left.length < 2) return null
      const [a, b] = R.sample(left, 2).sort((x, y) => x - y)
      take(a, b)
      return build(a, b, rows[a])
    },
  }
}

function build(theme, mix, seed) {
  // A mix that cannot be planted (no row left that suits one) is drawn again.
  for (let attempt = 0; attempt < 200; attempt++) {
    const R = random(seed + attempt * 7919)
    const chosen = []
    for (const level of R.shuffle(mix)) {
      const options = theme.slips.filter(
        (s) =>
          s.level === level &&
          !chosen.some((o) => o === s || o.notWith === s.kind || s.notWith === o.kind),
      )
      if (options.length) chosen.push(R.pick(options))
    }
    if (chosen.length < 3) continue

    const rows = theme.make(R, chosen.map((s) => s.kind))
    const t = board(theme, rows)
    // A mistake with special needs (a month end, a pair of rows) picks its rows first.
    const need = (s) => (s.kind === 'date' ? 0 : s.kind === 'duplicate' ? 1 : 2)
    const planted = chosen
      .slice()
      .sort((a, b) => need(a) - need(b))
      .map((slip) => ({ slip, done: slip.plant(R, t) }))
    if (planted.some((p) => !p.done)) continue

    const clean = rows.map((row) => row.map((v, c) => theme.show(v, c)))
    // `left`: set as text, which a spreadsheet puts on the left of its cell.
    const grid = clean.map((row) => row.map((text, c) => ({ text, left: theme.types[c] === 'text' })))
    const mistakes = planted
      .map(({ slip, done }) => {
        for (const [r, c, text, isText] of done.put) {
          grid[r][c] = { text, left: grid[r][c].left || Boolean(isText) }
        }
        return {
          kind: slip.kind,
          cells: done.cells,
          wrong: done.put.map(([r, c]) => [r, c]),
          say: done.say,
          tip: done.tip,
        }
      })
      .sort((a, b) => a.wrong[0][0] - b.wrong[0][0] || a.wrong[0][1] - b.wrong[0][1])
    return { theme: theme.id, level: levelOf(mix), cols: theme.cols, types: theme.types, grid, clean, mistakes }
  }
  throw new Error(`No sheet for ${theme.id} ${mix} ${seed}`)
}

/** Each run of six days uses all six tables once, and never the same one two days running. */
function themeFor(n) {
  const run = Math.floor((n - 1) / THEMES.length)
  const order = (b) => random(9000 + b).shuffle(THEMES)
  const now = order(run)
  if (run > 0 && order(run - 1).at(-1) === now[0]) [now[0], now[1]] = [now[1], now[0]]
  return now[(n - 1) % THEMES.length]
}

/** The sheet everyone gets on day `n`. `weekday` is 0 on Monday, the easiest day. */
export function dailySheet(n, weekday) {
  return build(themeFor(n), WEEK[weekday], n * 101)
}

/** One more table, to practise on at a chosen level. */
export function practiceSheet(seed, level) {
  const R = random(seed ^ 0x51ed)
  return build(R.pick(THEMES), R.pick(PRACTICE[level]), seed)
}
