import { describe, it, expect } from 'vitest'

import { cleanSheetStrings } from './cleanSheetStrings'
import { MISTAKE_KINDS, address, dailySheet, practiceSheet, LEVELS } from '../lib/cleanSheetTables'

/*
  Clean Sheet's explanations are put together from the values of a mistake
  nobody has seen, in three languages, and they are the part a learner learns
  from. So this reads every one that four years of daily sheets and three
  thousand practice tables produce.
*/

const langs = Object.keys(cleanSheetStrings)
const { en } = cleanSheetStrings
const sheets = [
  ...Array.from({ length: 365 * 4 }, (_, i) => dailySheet(i + 1, i % 7)),
  ...LEVELS.flatMap((level) => Array.from({ length: 1000 }, (_, i) => practiceSheet(i * 53, level))),
]
const mistakes = sheets.flatMap((s) => s.mistakes.map((m) => ({ ...m, theme: s.theme })))
/** Without the marks that only set direction. */
const plain = (text) => text.replace(/[\u2066\u2069]/g, '')

/** Every leaf of a language's strings, as [path, type]. */
const shape = (node, path = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? shape(value, `${path}${key}.`) : [`${path}${key}: ${typeof value}`],
  )

describe('Clean Sheet, in every language', () => {
  it.each(langs)('has the same strings in %s', (lang) => {
    expect(shape(cleanSheetStrings[lang])).toEqual(shape(en))
  })

  it.each(langs)('has a sentence for every mistake in every table, and no more, in %s', (lang) => {
    const { why, tables } = cleanSheetStrings[lang]
    expect(Object.fromEntries(Object.entries(why).map(([t, kinds]) => [t, Object.keys(kinds).sort()]))).toEqual(
      Object.fromEntries(Object.entries(MISTAKE_KINDS).map(([t, kinds]) => [t, [...kinds].sort()])),
    )
    expect(Object.keys(tables)).toEqual(Object.keys(MISTAKE_KINDS))
  })

  it.each(langs)('explains every mistake in full, and briefly, in %s', (lang) => {
    const t = cleanSheetStrings[lang]
    const wrong = new Set()
    for (const m of mistakes) {
      const why = t.why[m.theme][m.kind](m.say)
      const tip = t.tips[m.tip.id]
      const at = `${m.theme} ${m.kind}: ${why}`
      if (/undefined|null|NaN|\[object/.test(why) || !/[.]$/.test(why)) wrong.add(at)
      if (plain(why).length > 160) wrong.add(`${plain(why).length} characters, ${at}`)
      if (!tip) wrong.add(`no tip ${m.tip.id}`)
      // It may name only cells of the mistake itself. (Classes are 3A, never A3.)
      const accepted = m.cells.map(([r, c]) => address(r, c))
      for (const named of plain(why).match(/\b[A-F][2-7]\b/g) ?? []) {
        if (!accepted.includes(named)) wrong.add(`names ${named}, ${at}`)
      }
    }
    expect([...wrong].slice(0, 10)).toEqual([])
  })

  it.each(langs)('says the three tips without a formula as whole sentences in %s', (lang) => {
    const { tips } = cleanSheetStrings[lang]
    const bare = new Set(mistakes.filter((m) => !m.tip.formula).map((m) => m.tip.id))
    expect([...bare].sort()).toEqual(['onlyDates', 'onlyTimes', 'sortDates'])
    for (const [id, tip] of Object.entries(tips)) expect(tip.endsWith('.'), tip).toBe(bare.has(id))
  })

  it.each(langs)('keeps a table’s rule to two lines on a phone in %s', (lang) => {
    for (const { note } of Object.values(cleanSheetStrings[lang].tables)) {
      expect(plain(note).length, note).toBeLessThanOrEqual(60)
    }
  })

  it('counts as each language does', () => {
    const { fr, ar } = cleanSheetStrings
    expect([0, 1, 2].map(en.missed)).toEqual(['0 misses', '1 miss', '2 misses'])
    expect([0, 1, 2].map(fr.found)).toEqual(['0 trouvée', '1 trouvée', '2 trouvées'])
    expect([0, 1, 2].map(fr.missed)).toEqual(['0 raté', '1 raté', '2 ratés'])
    expect([1, 2, 3].map((n) => en.shareScore(3, n))).toEqual([
      '3 of 3 found, 1 miss',
      '3 of 3 found, 2 misses',
      '3 of 3 found, 3 misses',
    ])
    expect([1, 2, 3].map((n) => ar.shareScore(2, n))).toEqual([
      'وجدت 2 من 3، مع محاولة خاطئة واحدة',
      'وجدت 2 من 3، مع محاولتين خاطئتين',
      'وجدت 2 من 3، مع 3 محاولات خاطئة',
    ])
  })

  it('writes Arabic in Western digits, with every sign and formula held left to right', () => {
    const { ar } = cleanSheetStrings
    for (const m of mistakes) {
      const why = ar.why[m.theme][m.kind](m.say)
      expect(why).not.toMatch(/[٠-٩]/)
      expect((why.match(/\u2066/g) ?? []).length, why).toBe((why.match(/\u2069/g) ?? []).length)
      // Outside the isolates: no signs, operators or Latin words to be moved about.
      const outside = why.replace(/\u2066[^\u2069]*\u2069/g, '')
      expect(outside, why).not.toMatch(/[-=×°<>]|[A-Za-z]{2,}/)
    }
  })
})
