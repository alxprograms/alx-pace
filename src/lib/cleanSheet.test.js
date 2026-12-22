import { describe, it, expect } from 'vitest'

import {
  CLEAN_SHEET_HASH,
  flagsOf,
  recordOf,
  scoreOf,
  shareText,
  sheetDay,
  sheetFor,
  sheetNumber,
} from './cleanSheet'
import { APP_URL } from './appUrl'

const hit = [0, 0, 1]
const miss = [1, 1, 0]

describe('the day’s sheet', () => {
  it('is numbered by the phone’s own calendar, from 22 December 2026', () => {
    expect(sheetNumber(new Date(2026, 11, 22, 0, 5))).toBe(1)
    expect(sheetNumber(new Date(2026, 11, 22, 23, 55))).toBe(1)
    expect(sheetNumber(new Date(2026, 11, 23, 0, 5))).toBe(2)
    expect(sheetNumber(new Date(2027, 11, 22, 12))).toBe(366)
  })

  it('is the first one on a phone whose clock is wrong, never sheet 0 or less', () => {
    expect(sheetNumber(new Date(2020, 0, 1))).toBe(1)
  })

  it('goes back from its number to its day', () => {
    expect(sheetDay(1).toISOString().slice(0, 10)).toBe('2026-12-22')
    expect(sheetDay(366).toISOString().slice(0, 10)).toBe('2027-12-22')
  })

  it('is easy on a Monday and hard on a Sunday', () => {
    const on = (y, m, d) => sheetFor(sheetNumber(new Date(y, m, d))).level
    expect([on(2027, 0, 4), on(2027, 0, 6), on(2027, 0, 10)]).toEqual(['easy', 'medium', 'hard'])
  })
})

describe('the score', () => {
  it('ends at three found or three missed, and is clean only without a miss', () => {
    expect(scoreOf([])).toEqual({ found: 0, missed: 0, over: false, clean: false })
    expect(scoreOf([hit, hit, miss])).toEqual({ found: 2, missed: 1, over: false, clean: false })
    expect(scoreOf([hit, hit, hit])).toEqual({ found: 3, missed: 0, over: true, clean: true })
    expect(scoreOf([hit, miss, hit, hit])).toMatchObject({ over: true, clean: false })
    expect(scoreOf([miss, miss, hit, miss])).toEqual({ found: 1, missed: 3, over: true, clean: false })
  })

  it('adds up finished sheets only: one left halfway counts neither way', () => {
    const saved = { 1: [hit, hit, hit], 2: [miss, hit, miss, miss], 3: [hit, miss], 4: [hit, hit, miss, hit] }
    expect(recordOf(saved)).toEqual({ played: 3, clean: 1, found: 7 })
  })

  it.each([null, undefined, 'x', 7, [], { 1: 'x', 2: [null, 4, [1]] }])(
    'reads a corrupt record as an empty one: %j',
    (bad) => {
      expect(recordOf(bad)).toEqual({ played: 0, clean: 0, found: 0 })
      expect(flagsOf(bad, 1)).toEqual([])
      expect(flagsOf(bad, 2)).toEqual([])
    },
  )
})

describe('the shared result', () => {
  it('gives the score away, never the answers, and links to the sheet itself', () => {
    expect(shareText(12, [hit, miss, hit, hit], '3 of 3 found, 1 miss')).toBe(
      `Clean Sheet 12 🧤⚽🧤🧤\n3 of 3 found, 1 miss\n${APP_URL}#clean-sheet`,
    )
    expect(CLEAN_SHEET_HASH).toBe('#clean-sheet')
  })
})
