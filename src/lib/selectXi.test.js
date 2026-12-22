import { describe, it, expect } from 'vitest'

import {
  SELECT_XI_HASH,
  callsOf,
  progressOf,
  recordOf,
  scoreOf,
  setOf,
  shareText,
  sizeOf,
  teamDay,
  teamFor,
  teamNumber,
} from './selectXi'
import { APP_URL } from './appUrl'
import { sheetNumber } from './cleanSheet'

/** Every place of a 3-4-3 filled at the first go. */
const FULL = [[0b0010101, 0], [0b0101011, 0], [0b1000110, 0]]
/** Three players picked, one of them wrong. */
const TWO_RIGHT = [0b0000111, 0b0000100]
/** One player picked, and wrong. */
const WRONG = [0b0001000, 0b0001000]

describe('the day’s team', () => {
  it('shares its number with the day’s Clean Sheet, from 22 December 2026', () => {
    expect(teamNumber(new Date(2026, 11, 22, 0, 5))).toBe(1)
    expect(teamNumber(new Date(2026, 11, 23, 0, 5))).toBe(2)
    for (const day of [new Date(2026, 11, 22, 23, 55), new Date(2027, 1, 28, 12), new Date(2020, 0, 1)]) {
      expect(teamNumber(day)).toBe(sheetNumber(day))
    }
    expect(teamDay(1).toISOString().slice(0, 10)).toBe('2026-12-22')
  })
})

describe('the score', () => {
  it('starts with the goalkeeper, and ends at eleven or at the third wrong call', () => {
    expect(scoreOf([])).toEqual({ called: 1, subs: 0, full: false, over: false })
    expect(scoreOf([TWO_RIGHT])).toEqual({ called: 3, subs: 1, full: false, over: false })
    expect(scoreOf(FULL)).toEqual({ called: 11, subs: 0, full: true, over: true })
    expect(scoreOf([WRONG, TWO_RIGHT, WRONG])).toEqual({ called: 3, subs: 3, full: false, over: true })
  })

  it('gives each query its own part: a line fills before the next begins', () => {
    const calls = [TWO_RIGHT, [0b0100000, 0], WRONG, [0b0101011, 0]]
    const { rounds, round, called, subs, over } = progressOf(calls, [3, 4, 3])
    expect(rounds).toEqual([
      { places: 3, found: 0b0100011, wrong: 0b0000100, subs: 1 },
      { places: 4, found: 0b0101011, wrong: 0b0001000, subs: 1 },
      { places: 3, found: 0, wrong: 0, subs: 0 },
    ])
    expect({ round, called, subs, over }).toEqual({ round: 2, called: 8, subs: 2, over: false })
    expect(progressOf(FULL, [3, 4, 3]).round).toBe(3)
  })

  it('adds up finished teams only, and only the players called up', () => {
    const saved = { 1: FULL, 2: [WRONG, TWO_RIGHT, WRONG], 3: [TWO_RIGHT], 4: [WRONG, ...FULL] }
    expect(recordOf(saved)).toEqual({ played: 3, full: 2, called: 22 })
  })

  it('keeps a set of rows as bits', () => {
    expect(setOf([0, 2, 6])).toBe(0b1000101)
    expect([0, 0b1000101, 0b1111111].map(sizeOf)).toEqual([0, 3, 7])
  })

  it.each([null, undefined, 'x', 7, [], { 1: 'x', 2: [null, 4, [1], [1, 'a'], [1, 2, 3]] }])(
    'reads a corrupt record as an empty one: %j',
    (bad) => {
      expect(recordOf(bad)).toEqual({ played: 0, full: 0, called: 0 })
      expect(callsOf(bad, 1)).toEqual([])
      expect(callsOf(bad, 2)).toEqual([])
    },
  )
})

describe('the shared result', () => {
  it('gives the score away, never the answers, and links to the team itself', () => {
    const { rounds } = progressOf([TWO_RIGHT, [0b0100000, 0], WRONG, WRONG], [3, 4, 3])
    expect(shareText(12, rounds, '4 of 11 in the team')).toBe(
      `Select XI 12\n🧤\n👕👕👕🔁\n⬜⬜⬜⬜🔁🔁\n⬜⬜⬜\n4 of 11 in the team\n${APP_URL}#select-xi`,
    )
    expect(SELECT_XI_HASH).toBe('#select-xi')
  })

  it('can be written from calls that no longer fit the team’s formation', () => {
    const { rounds } = progressOf([[0b1111111, 0], [0b1111111, 0]], teamFor(1).formation)
    expect(shareText(1, rounds, '')).toContain('🧤\n👕👕👕\n')
  })
})
