// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { CLEAN_SHEET_HASH } from './lib/cleanSheet'
import { toISODateString } from './lib/pacing'
import { PROGRAMS, PROGRAM_IDS, VISIBLE_CREATIVE_TECH_TRACKS } from './lib/programs'
import { SCHEDULES } from './lib/schedule'
import { SELECT_XI_HASH } from './lib/selectXi'

/*
  A program that is switched off (`hidden` in programs.js) is named on no
  screen, in any language: read as text, as a label or as a title. Its words stay
  in translations.js for the day it is switched on. The link previews, the README
  and the rest of what a visitor can read are held to it in sharePages.test.js.
*/

const langs = Object.keys(translations)
const iso = (offsetDays) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return toISODateString(d)
}
const { lessons, modules } = SCHEDULES.da
const before = (week) => lessons.filter((l) => l.week < week).map((l) => l.id)
const celebrated = [...modules.map((m) => `module:${m.code}`), 'programme']
const learner = (day, ticked = [], more = {}) => ({
  program: 'da',
  startDate: iso(-day),
  completedLessons: ticked,
  'alx-celebrated': celebrated,
  ...more,
})

/** The names a program goes by in `lang`, and in English, for every one switched off. */
const namesIn = (lang) => {
  const off = PROGRAM_IDS.filter((id) => PROGRAMS[id].hidden)
  const words = [translations[lang], translations.en]
  return [
    ...off.flatMap((id) => words.map((t) => t.programs[id])),
    ...(VISIBLE_CREATIVE_TECH_TRACKS.length ? [] : words.map((t) => t.creativeTech)),
  ]
}

const SCREENS = {
  'a first visit': {},
  'a program chosen, no start date': { program: 'da' },
  'a course still to begin': learner(-9),
  'the first week': learner(2),
  'joined in week 9, nothing ticked': learner(58),
  'behind in week 9': learner(58, before(5)),
  'on track, two modules done': learner(38, before(6)),
  'the last week over, items left': learner(200, before(9)),
  'the last week over, all done': learner(200, before(99)),
  'a module just finished': learner(20, before(3), { 'alx-celebrated': [] }),
}

let container
let root

const render = (stored, lang, hash = '') => {
  localStorage.setItem('alx-lang', lang)
  for (const [key, value] of Object.entries(stored)) {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
  }
  window.history.replaceState(null, '', `/${hash}`)
  act(() => root.render(createElement(LanguageProvider, null, createElement(App))))
}
/** Every name of a switched-off program on the page: its text, its labels, its tab's title. */
const named = (lang) => {
  const page = `${document.title} ${container.innerHTML}`
  return namesIn(lang).filter((name) => page.includes(name))
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  Element.prototype.scrollIntoView = vi.fn()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  delete Element.prototype.scrollIntoView
  window.history.replaceState(null, '', '/')
})

describe.each(langs)('a program that is switched off, in %s', (lang) => {
  it.each(Object.entries(SCREENS))('is not named: %s', (_, stored) => {
    render(stored, lang)
    expect(named(lang)).toEqual([])
  })

  it.each([CLEAN_SHEET_HASH, SELECT_XI_HASH])('is not named in %s', (hash) => {
    render(learner(20, before(3)), lang, hash)
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(named(lang)).toEqual([])
  })

  it('is not offered when a learner goes to change program', () => {
    render(learner(20, before(3)), lang)
    const change = [...container.querySelectorAll('button')].find((b) => b.textContent.includes(translations[lang].change))
    act(() => change.click())
    expect(container.querySelector('#program-picker-title')).not.toBeNull()
    expect(named(lang)).toEqual([])
  })
})

it('would be found if it were there', () => {
  // The only way to it is its key in storage, which main.jsx changes before the app starts.
  const off = PROGRAM_IDS.find((id) => PROGRAMS[id].hidden)
  if (!off) return
  render({ program: off, startDate: iso(-20) }, 'fr')
  expect(named('fr')).toContain(translations.fr.programs[off])
})
