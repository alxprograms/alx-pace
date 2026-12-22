import { describe, it, expect } from 'vitest'

import { cleanSheetStrings } from './cleanSheetStrings'
import { gameStrings } from './gameStrings'
import { selectXiStrings } from './selectXiStrings'
import { KEYWORDS, teamFor } from '../lib/selectXi'
import { KINDS, LEVELS, practiceTeam, why } from '../lib/selectXiQueries'

/*
  Select XI's lessons are put together from the values of a query nobody has
  seen, in three languages, and they are what a learner learns from. So this
  reads every one that four years of daily teams and three thousand practice
  matches produce. That they are true is tested beside the queries.
*/

const langs = Object.keys(selectXiStrings)
const { en, fr, ar } = selectXiStrings
const rounds = [
  ...Array.from({ length: 365 * 4 }, (_, i) => teamFor(i + 1)),
  ...LEVELS.flatMap((level) => Array.from({ length: 1000 }, (_, i) => practiceTeam(i * 53, level))),
].flatMap((team) => team.rounds)
/** As it is read: without the marks around SQL, or those that only set direction. */
const plain = (text) => text.replace(/[`\u2066\u2069]/g, '')
/** Whole, with nothing missing from it, and its SQL marks in pairs. */
const whole = (text) => !/undefined|null|NaN|\[object/.test(text) && text.split('`').length % 2 === 1

/** Every leaf of a language's strings, as [path, type]. */
const shape = (node, path = '') =>
  Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' ? shape(value, `${path}${key}.`) : [`${path}${key}: ${typeof value}`],
  )
/** Every way a row's checks can be put into words. */
const checksIn = (t) => {
  const said = new Set()
  for (const { query, squad } of rounds.slice(0, 4000)) {
    squad.rows.forEach((_, row) => {
      for (const { place, by, skipped, club, country, sql, is } of why(query, squad, row).steps) {
        if (sql) said.add(t.truth[is])
        else if (place) {
          const at = t.place(place, by)
          said.add(skipped ? t.skipped(at) : is ? at : t.pastLimit(at))
        } else said.add(country ? t.inClubs(`'${club}'`, country) : t.notInClubs(club ? `'${club}'` : 'NULL'))
      }
    })
  }
  return [...said]
}

describe('Select XI, in every language', () => {
  it.each(langs)('has the same strings in %s, and shares the same ones with Clean Sheet', (lang) => {
    expect(shape(selectXiStrings[lang])).toEqual(shape(en))
    expect(shape(gameStrings[lang])).toEqual(shape(gameStrings.en))
  })

  // The two games share the status card's foot side by side (GameRow). A line that
  // wraps makes the card taller, and pushes the week's lessons down the screen.
  it.each(langs)('keeps to half a phone what both games say on the status card (%s)', (lang) => {
    const sheet = cleanSheetStrings[lang]
    const team = selectXiStrings[lang]
    const lines = [
      ...[sheet.invite, sheet.doneClean, ...[0, 1, 2, 3].flatMap((n) => [sheet.soFar(n), sheet.done(n)])],
      ...[team.invite, team.doneFull, ...[1, 5, 9].flatMap((n) => [team.soFar(n), team.done(n)])],
    ].map(plain)
    expect(lines.filter((line) => line.length > 18)).toEqual([])
  })

  it.each(langs)('says what every keyword does, and what every kind of query teaches, in %s', (lang) => {
    const { words, lessons } = selectXiStrings[lang]
    expect(Object.keys(words).sort()).toEqual(KEYWORDS.slice().sort())
    expect(Object.keys(lessons).sort()).toEqual(KINDS.map(({ id }) => id).sort())
    // Every one opens with the keyword asked about, so it is plain which word it is on.
    for (const [word, text] of Object.entries(words)) {
      expect(text.startsWith(`\`${word}\``), text).toBe(true)
      expect(whole(text) && text.endsWith('.'), text).toBe(true)
    }
  })

  it.each(langs)('teaches every query in full, and briefly enough for the smallest phone, in %s', (lang) => {
    const wrong = new Set()
    for (const { kind, say } of rounds) {
      const text = selectXiStrings[lang].lessons[kind](say)
      if (!whole(text) || !text.endsWith('.')) wrong.add(`${kind}: ${text}`)
      if (plain(text).length > 160) wrong.add(`${plain(text).length} characters, ${kind}: ${text}`)
    }
    expect([...wrong].slice(0, 10)).toEqual([])
  })

  it.each(langs)('puts every check of a row into whole words in %s', (lang) => {
    const said = checksIn(selectXiStrings[lang])
    expect(said.length).toBeGreaterThan(20)
    for (const text of said) expect(whole(text), text).toBe(true)
  })

  it('counts as each language does', () => {
    expect([1, 2, 3].map(en.pick)).toEqual(['Pick 1 player', 'Pick 2 players', 'Pick 3 players'])
    expect([1, 2, 3, 4].map((n) => en.place(n, ['goals']))).toEqual([
      '1st by `goals`',
      '2nd by `goals`',
      '3rd by `goals`',
      '4th by `goals`',
    ])
    expect([1, 2].map(fr.more)).toEqual(['Encore 1 joueur', 'Encore 2 joueurs'])
    expect([1, 3].map(fr.subsLeft)).toEqual(['1 changement', '3 changements'])
    expect([1, 2].map((n) => fr.place(n, ['goals', 'age']))).toEqual([
      '1re place selon `goals`, puis `age`',
      '2e place selon `goals`, puis `age`',
    ])
    expect([1, 2, 3].map(ar.subsLeft)).toEqual(['بقي تبديل واحد', 'بقي تبديلان', 'بقيت 3 تبديلات'])
    expect([1, 2, 3].map(ar.more)).toEqual(['اختر لاعبًا آخر', 'اختر لاعبَين آخرَين', 'اختر 3 لاعبين آخرين'])
  })

  it('writes Arabic in Western digits, with every Latin run and sign held left to right', () => {
    // SQL is set as code, which holds itself; what else is Latin needs isolates.
    const outside = (text) => text.replace(/`[^`]*`/g, '').replace(/\u2066[^\u2069]*\u2069/g, '')
    const lessons = rounds.map(({ kind, say }) => ar.lessons[kind](say))
    for (const text of new Set([...lessons, ...Object.values(ar.words), ...checksIn(ar), ar.invite])) {
      expect(text).not.toMatch(/[٠-٩]/)
      expect((text.match(/\u2066/g) ?? []).length, text).toBe((text.match(/\u2069/g) ?? []).length)
      expect(outside(text), text).not.toMatch(/[-=×°<>%_]|[A-Za-z]/)
    }
  })
})
