// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { APP_URL } from './lib/appUrl'
import { sheetFor } from './lib/cleanSheet'
import { address } from './lib/cleanSheetTables'
import { SCHEDULES } from './lib/schedule'

/*
  Clean Sheet inside the app: the way in from the status card, a whole game, what
  is saved of it, and every way out. What makes a sheet fair, and what each
  mistake's explanation says, is tested beside the tables and the strings.

  Every test starts at noon on Tuesday 22 December 2026, the day of sheet 1.
*/

const langs = Object.keys(translations)
const NOON = new Date(2026, 11, 22, 12)
const da = SCHEDULES.da
const LEARNER = { program: 'da', startDate: '2026-12-15' }

let container
let root

const render = (stored = LEARNER, lang = 'en') => {
  localStorage.setItem('alx-lang', lang)
  for (const [key, value] of Object.entries(stored)) {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))
  }
  act(() => root.render(createElement(LanguageProvider, null, createElement(App))))
}
const click = (el) => act(() => el.click())
const press = (el, key) =>
  act(() => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))
const saved = (key = 'alx-clean-sheet') => JSON.parse(localStorage.getItem(key) ?? 'null')

const dialog = () => container.querySelector('[role="dialog"]')
const game = () => dialog()?.querySelector('table') && dialog()
const button = (text, within = container) =>
  [...within.querySelectorAll('button')].find((b) => b.textContent.trim() === text)
/** The puzzle's row in the status card. */
const row = () => [...container.querySelectorAll('button')].find((b) => b.textContent.startsWith('Clean Sheet'))
const cell = ([r, c]) => game().querySelector(`[data-at="${r},${c}"]`)
const flagButton = () =>
  [...game().querySelectorAll('button')].find((b) => /^Flag [A-F]\d$/.test(b.textContent))
const flag = (at) => {
  click(cell(at))
  click(flagButton())
}

/** The three mistakes of a sheet by a changed cell each, and three cells that are fine. */
const answers = (n) => {
  const { mistakes, grid } = sheetFor(n)
  const taken = mistakes.flatMap((m) => m.cells.map(String))
  const fine = grid
    .flatMap((cells, r) => cells.map((_, c) => [r, c]))
    .filter((at) => !taken.includes(String(at)))
  return { hits: mistakes.map((m) => m.wrong[0]), misses: fine.slice(0, 3) }
}
/** The browser's Back button; jsdom goes back a moment later, as browsers do. */
const back = () =>
  act(async () => {
    const gone = new Promise((done) => window.addEventListener('popstate', done, { once: true }))
    window.history.back()
    await gone
  })

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers({ now: NOON, toFake: ['Date', 'setInterval', 'clearInterval'] })
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  Element.prototype.scrollIntoView = vi.fn()
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})
afterEach(() => {
  act(() => root.unmount())
  container.remove()
  delete Element.prototype.scrollIntoView
  vi.useRealTimers()
})

describe('the way in', () => {
  it.each(langs)('sits in the status card, where the quote of the day was (%s)', (lang) => {
    render(LEARNER, lang)
    const t = translations[lang].cleanSheet
    const card = container.querySelector(`[aria-label="${translations[lang].pacingStatusAria}"]`)
    expect(card.contains(row())).toBe(true)
    expect(row().textContent).toBe(`Clean Sheet${t.invite}${t.play}`)
    expect(game()).toBeFalsy()
  })

  it('says how today’s sheet is going, then how it went', () => {
    const { hits, misses } = answers(1)
    const on = (cells, hit) => cells.map((at) => [...at, hit])
    for (const [flags, text] of [
      [on(hits.slice(0, 1), 1), 'Clean Sheet1 of 3 found so farContinue'],
      [on(hits, 1), 'Clean SheetYou kept a clean sheet todayView'],
      [[...on(hits.slice(0, 2), 1), ...on(misses, 0)], 'Clean Sheet2 of 3 found todayView'],
    ]) {
      localStorage.clear()
      act(() => root.unmount())
      root = createRoot(container)
      render({ ...LEARNER, 'alx-clean-sheet': { 1: flags } })
      expect(row().textContent).toBe(text)
    }
  })

  it('offers a new sheet the next day, whatever happened to the last one', () => {
    render({ ...LEARNER, 'alx-clean-sheet': { 1: [[0, 0, 0]] } })
    expect(row().textContent).toContain('0 of 3 found so far')
    vi.setSystemTime(new Date(2026, 11, 23, 0, 1))
    act(() => vi.advanceTimersByTime(60_000))
    expect(row().textContent).toContain(translations.en.cleanSheet.invite)
  })
})

describe('a game', () => {
  const { hits, misses } = answers(1)

  it('explains each mistake as it is found, and keeps a clean sheet', () => {
    render()
    click(row())
    expect(game().textContent).toContain('Tuesday, December 22 · Sheet 1 · Easy')
    const { theme, mistakes } = sheetFor(1)
    mistakes.forEach(({ kind, say, tip }, i) => {
      flag(hits[i])
      if (i === 2) return
      const live = game().querySelector('[aria-live]')
      expect(live.textContent).toContain(`Good catch: ${address(...hits[i])}`)
      expect(live.textContent).toContain(translations.en.cleanSheet.why[theme][kind](say))
      if (tip.formula) expect(live.textContent).toContain(tip.formula)
      expect(game().textContent).toContain(`${i + 1} found`)
      // The flag button has gone: focus is back on the cell, not lost.
      expect(document.activeElement).toBe(cell(hits[i]))
      expect(cell(hits[i]).getAttribute('aria-label')).toMatch(/mistake found$/)
    })
    expect(document.activeElement.textContent).toBe('You kept a clean sheet!')
    expect(game().textContent).toContain(`Clean Sheet 1 🧤🧤🧤\nKept a clean sheet!\n${APP_URL}#clean-sheet`)
    expect(saved()).toEqual({ 1: hits.map((at) => [...at, 1]) })
    expect(flagButton()).toBeUndefined()
  })

  it('ends at the third miss, and explains what was missed', () => {
    render()
    click(row())
    flag(hits[0])
    flag(misses[0])
    expect(game().textContent).toContain('That’s one miss. Two more and it’s over.')
    flag(misses[1])
    expect(game().textContent).toContain('That’s two misses. One more and it’s over.')
    flag(misses[2])
    expect(document.activeElement.textContent).toBe('It’s over: you found 1 of 3')
    const { theme, mistakes } = sheetFor(1)
    for (const { kind, say } of mistakes) {
      expect(game().textContent).toContain(translations.en.cleanSheet.why[theme][kind](say))
    }
    expect(cell(hits[1]).getAttribute('aria-label')).toMatch(/a mistake you missed$/)
    expect(game().querySelector('a[href^="https://wa.me/"]').href).toContain(
      encodeURIComponent('Clean Sheet 1 🧤⚽⚽⚽\n1 of 3 found, 3 misses'),
    )
  })

  it('never charges twice for one cell, nor for a mistake already found', () => {
    render()
    click(row())
    flag(misses[0])
    click(cell(misses[1]))
    click(cell(misses[0]))
    expect(game().textContent).toContain('You’ve checked this one already.')
    expect(flagButton()).toBeUndefined()
    flag(hits[0])
    click(cell(misses[1]))
    click(cell(hits[0]))
    expect(game().textContent).toContain(`${address(...hits[0])}: already caught`)
    expect(flagButton()).toBeUndefined()
    expect(saved()[1]).toHaveLength(2)
  })

  it('carries on where it was left', () => {
    render({ ...LEARNER, 'alx-clean-sheet': { 1: [[...hits[0], 1], [...misses[0], 0]] } })
    click(row())
    expect(game().textContent).toContain('1 found')
    expect(game().textContent).toContain('1 miss')
    flag(hits[1])
    flag(hits[2])
    expect(document.activeElement.textContent).toBe('All three found, with one miss')
  })

  it('is one stop for Tab, and the arrow keys move about the table', () => {
    render()
    click(row())
    const stops = () => [...game().querySelectorAll('td [tabindex="0"]')]
    expect(stops()).toEqual([cell([0, 0])])
    press(cell([0, 0]), 'ArrowDown')
    press(cell([1, 0]), 'ArrowRight')
    expect(document.activeElement).toBe(cell([1, 1]))
    expect(stops()).toEqual([cell([1, 1])])
    expect(flagButton().textContent).toBe('Flag B3')
    press(cell([1, 1]), 'ArrowUp')
    press(cell([0, 1]), 'ArrowUp')
    expect(document.activeElement).toBe(cell([0, 1]))
  })

  it('adds only finished daily sheets to the record', () => {
    const clean = hits.map((at) => [...at, 1])
    render({ ...LEARNER, 'alx-clean-sheet': { 1: clean, 2: [[0, 0, 0], [0, 1, 1]] } })
    click(row())
    expect([...game().querySelectorAll('dd')].map((dd) => dd.textContent)).toEqual(['1', '1', '3'])
  })
})

describe('the anonymous count', () => {
  const { hits, misses } = answers(1)
  let sent

  beforeEach(() => {
    sent = []
    vi.stubEnv('PROD', true)
    vi.stubGlobal('fetch', (url) => {
      const path = new URL(url).searchParams.get('p')
      if (path.startsWith('clean-sheet')) sent.push(path)
      return Promise.resolve()
    })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('is sent once, by the flag that finishes the day’s sheet', () => {
    render()
    click(row())
    flag(misses[0])
    flag(hits[0])
    flag(hits[1])
    expect(sent).toEqual([])
    flag(hits[2])
    expect(sent).toEqual(['clean-sheet-found-3'])
    // Looked at again, now and after a reload, it is the same finished sheet.
    click(button('', game()))
    click(row())
    act(() => root.unmount())
    root = createRoot(container)
    render()
    click(row())
    click(cell(hits[0]))
    expect(sent).toHaveLength(1)
  })

  it('says how many were found when the third miss ends it, on a sheet begun earlier', () => {
    render({ ...LEARNER, 'alx-clean-sheet': { 1: [[...hits[0], 1], [...misses[0], 0], [...misses[1], 0]] } })
    click(row())
    flag(misses[2])
    expect(sent).toEqual(['clean-sheet-found-1'])
  })

  it('leaves out practice tables', () => {
    render()
    click(row())
    click(button('Hard', game()))
    for (const at of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0]]) {
      click(cell(at))
      if (flagButton()) click(flagButton())
    }
    expect(button('Another one', game())).toBeTruthy()
    expect(sent).toEqual([])
  })
})

describe('practice tables', () => {
  it('play the same, and are never saved', () => {
    render()
    click(row())
    click(button('Hard', game()))
    expect(game().textContent).toContain('Practice · Hard')
    for (const at of [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [3, 1], [4, 0]]) {
      click(cell(at))
      if (flagButton()) click(flagButton())
      if (button('Another one', game())) break
    }
    expect(button('Another one', game())).toBeTruthy()
    expect(game().querySelector('a[href^="https://wa.me/"]')).toBeNull()
    expect(saved()).toBeNull()

    click(button('Today’s sheet', game()))
    expect(game().textContent).toContain('Sheet 1 · Easy')
    expect(document.activeElement.textContent).toBe('Clean Sheet')
  })
})

describe('at midnight', () => {
  const strike = () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 1))
    act(() => vi.advanceTimersByTime(60_000))
  }

  it('brings the new sheet to one nobody has touched', () => {
    render()
    click(row())
    strike()
    expect(game().textContent).toContain('Sheet 2')
    expect(button('Today’s sheet', game())).toBeUndefined()
  })

  it('leaves a sheet under way, or its result, on screen beside a way to the new one', () => {
    const { hits } = answers(1)
    render()
    click(row())
    flag(hits[0])
    strike()
    flag(hits[1])
    flag(hits[2])
    expect(game().textContent).toContain('Sheet 1')
    expect(game().textContent).toContain('You kept a clean sheet!')
    expect(game().textContent).not.toContain(translations.en.cleanSheet.tomorrow)
    expect(saved()).toEqual({ 1: hits.map((at) => [...at, 1]) })
    click(button('Today’s sheet', game()))
    expect(game().textContent).toContain('Sheet 2')
  })
})

describe('ways in and out', () => {
  it('opens over a page nothing can reach, and hands focus back to its row', () => {
    render()
    row().focus()
    click(row())
    expect(document.activeElement.textContent).toBe('Clean Sheet')
    for (const el of game().parentElement.children) expect(el.hasAttribute('inert')).toBe(el !== game())
    press(document.activeElement, 'Escape')
    expect(game()).toBeFalsy()
    expect(container.querySelector('[inert]')).toBeNull()
    expect(document.activeElement).toBe(row())
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('closes on the phone’s Back button, which stays in the app', async () => {
    render()
    click(row())
    expect(window.location.hash).toBe('#clean-sheet')
    await back()
    expect(game()).toBeFalsy()
    expect(window.location.hash).toBe('')
    expect(row()).toBeTruthy()
  })

  it('steps back to where the page was when closed, leaving nothing for Back to undo', async () => {
    window.history.replaceState({ page: 'before' }, '', '/')
    render()
    click(row())
    await act(async () => {
      const gone = new Promise((done) => window.addEventListener('popstate', done, { once: true }))
      button('', game()).click()
      await gone
    })
    expect(game()).toBeFalsy()
    expect(window.location.hash).toBe('')
    expect(window.history.state).toEqual({ page: 'before' })
  })

  it('opens from a shared link, before a newcomer has chosen anything, and closes on the app', () => {
    window.history.replaceState(null, '', '/#clean-sheet')
    render({})
    expect(game().textContent).toContain('Sheet 1')
    expect(button(translations.en.resetButton)).toBeUndefined()
    flag(answers(1).hits[0])
    click(button('', game()))
    expect(game()).toBeFalsy()
    expect(window.location.href).not.toContain('#')
    // The program picker, as on any first visit, and now something to reset.
    expect(container.textContent).toContain(translations.en.pickerTitle)
    expect(button(translations.en.resetButton)).toBeTruthy()
  })

  it('holds a celebration back until it is closed', () => {
    window.history.replaceState(null, '', '/#clean-sheet')
    const firstModule = da.modules[0].weeks.flatMap((w) => w.lessons)
    render({ ...LEARNER, completedLessons: firstModule.map((l) => l.id) })
    expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(game()).toBeTruthy()
    click(button('', game()))
    expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(game()).toBeFalsy()
    expect(dialog().contains(document.activeElement)).toBe(true)
  })
})

describe('Reset', () => {
  it('clears the puzzle’s record and the tick dates with everything else', () => {
    const { hits } = answers(1)
    render({
      ...LEARNER,
      completedLessons: [da.lessons[0].id],
      'alx-tick-dates': { [da.lessons[0].id]: '2026-12-20' },
      'alx-clean-sheet': { 1: hits.map((at) => [...at, 1]) },
    })
    click(button(translations.en.resetButton))
    expect(container.textContent).toContain('your Clean Sheet record')
    click(button(translations.en.resetYes))
    expect(saved()).toEqual({})
    expect(saved('alx-tick-dates')).toEqual({})
    expect(button(translations.en.resetButton)).toBeUndefined()
  })
})

it.each([['"x"'], ['[1,2]'], ['{"1":"x"}'], ['{"1":[null,3]}'], ['not json']])(
  'starts afresh from a corrupt record: %s',
  (stored) => {
    render({ ...LEARNER, 'alx-clean-sheet': stored })
    expect(row().textContent).toContain(translations.en.cleanSheet.invite)
    click(row())
    flag(answers(1).hits[0])
    expect(saved()[1]).toEqual([[...answers(1).hits[0], 1]])
  },
)
