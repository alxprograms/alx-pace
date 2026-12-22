// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { BURSTS } from './lib/confetti'
import { toISODateString } from './lib/pacing'
import { SCHEDULES } from './lib/schedule'

/*
  A lesson ticked, a week finished, a module finished: each is marked as it
  happens, and only then.

  Every finished lesson is drawn ticked on every visit, and the same lesson is
  in the checklist and in the roadmap. A mark that went with being ticked, and
  not with the tick, would set off the whole page each time Pace opened.

  jsdom plays no animation and draws no canvas. These look for the classes that
  start the one, and count the calls that make the other.
*/

const en = translations.en
const da = SCHEDULES.da
const iso = (offsetDays) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return toISODateString(d)
}
const upTo = (week) => da.lessons.filter((l) => l.week <= week).map((l) => l.id)
const MARKS =
  '.pop-box, .pop-tick, .pop-week, .pop-count, .pop-line, .sweep, .sweep-bar, .flare, .burst'

let container
let root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  window.localStorage.clear()
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  if (root) act(() => root.unmount())
  root = null
  container.remove()
  vi.useRealTimers()
  vi.restoreAllMocks()
  delete window.matchMedia
})

/** A Data Analytics learner in Week 4, which has two lessons, with these ticked. */
function render(done) {
  window.localStorage.setItem('program', 'da')
  window.localStorage.setItem('startDate', iso(-24))
  window.localStorage.setItem('completedLessons', JSON.stringify(done))
  window.localStorage.setItem('alx-celebrated', '["module:DA-1"]')
  root = createRoot(container)
  act(() => {
    root.render(createElement(LanguageProvider, null, createElement(App)))
  })
}

const region = (name) => container.querySelector(`main > section[aria-label="${name}"]`)
const focus = () => region(en.focusAria(en.weekRange(4, 4)))
const roadmap = () => region(en.fullCurriculumAria)
const marks = (within = container) => [...within.querySelectorAll(MARKS)]
const box = (within, n) => within.querySelectorAll('[role="checkbox"]')[n]
const click = (el) => act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true })))
const [first] = da.lessons.filter((l) => l.week === 4).map((l) => l.id)
const week5 = da.lessons.filter((l) => l.week === 5).map((l) => l.id)

describe('what is marked as it happens', () => {
  it('is nothing as the page opens, however much is done', () => {
    render(upTo(4))
    expect(container.querySelectorAll('[aria-checked="true"]').length).toBeGreaterThan(0)
    expect(marks()).toEqual([])
  })

  it('is a tick, on its own row and the count, until it is taken back', () => {
    render(upTo(3))
    click(box(focus(), 0))
    expect(box(focus(), 0).className).toContain('pop-box')
    expect(box(focus(), 0).closest('li').className).toContain('sweep')
    expect(box(focus(), 1).className).not.toContain('pop-box')
    expect(focus().querySelector('.pop-count').textContent).toBe('1/2')
    // The week is not finished, so nothing says it is.
    expect(container.querySelector('.pop-week, .flare')).toBeNull()

    click(box(focus(), 0))
    expect(marks()).toEqual([])
  })

  it('is a finished week, on the checklist and on its number in the roadmap', () => {
    render([...upTo(3), first])
    click(box(focus(), 1))
    expect(focus().className).toContain('flare')
    expect(focus().querySelector('.pop-line').textContent).toContain(en.weekAllDone)
    const row = roadmap().querySelector('button[aria-controls="week-panel-4"]')
    expect(row.querySelector('.pop-week').className).toContain('bg-alxgreen')
    expect(row.querySelector('.sweep-bar')).not.toBeNull()
    // Week 3 was finished before: its number stays as it was.
    expect(marks(roadmap().querySelector('button[aria-controls="week-panel-3"]'))).toEqual([])
  })

  it('is a finished module, whose medal wears its code and is not read out', () => {
    render([...upTo(3), first, ...week5])
    expect(container.querySelector('.medal')).toBeNull()
    click(box(focus(), 1))
    const medal = document.querySelector('[role="dialog"] .medal')
    expect(medal.querySelector('text').textContent).toBe('DA-2')
    expect(medal.getAttribute('aria-hidden')).toBe('true')
  })
})

describe('the confetti', () => {
  let drawn
  /** A learner who ticks a lesson, and `ms` of what follows. */
  function tick({ from = [{ top: 100 }], reduced = false, ms = 3000, done = upTo(3), n = 0 } = {}) {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
    })
    drawn = []
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context() {
      const sheet = this
      const piece = () => drawn.push(sheet)
      return { setTransform() {}, clearRect() {}, beginPath() {}, arc() {}, fill: piece, fillRect: piece }
    })
    vi.spyOn(HTMLSpanElement.prototype, 'getClientRects').mockReturnValue(from)
    window.matchMedia = (query) => ({ matches: reduced && query.includes('reduce'), addEventListener() {}, removeEventListener() {} })
    render(done)
    click(box(focus(), n))
    act(() => vi.advanceTimersByTime(ms))
  }

  it('waits for its moment, is drawn, and leaves no canvas full or in the way', () => {
    tick({ ms: BURSTS.tick.delay * 1000 - 20 })
    expect(drawn).toEqual([])
    act(() => vi.advanceTimersByTime(200))
    expect(drawn[0].style.display).toBe('block')
    act(() => vi.advanceTimersByTime(3000))
    expect(drawn.length).toBeGreaterThan(BURSTS.tick.pieces.length)
    for (const sheet of new Set(drawn)) {
      expect(sheet.width).toBe(0)
      expect(sheet.style.display).toBe('')
    }
    const all = drawn.length
    act(() => vi.advanceTimersByTime(3000))
    expect(drawn).toHaveLength(all)
  })

  it('is not drawn out of sight, where the same lesson is in the roadmap', () => {
    tick({ from: [{ top: 5000 }] })
    expect(drawn).toEqual([])
  })

  it('is not drawn in a folded week, which has no place on the page', () => {
    tick({ from: [] })
    expect(drawn).toEqual([])
  })

  it('is only the medal’s once its card is over the page', () => {
    tick({ done: [...upTo(3), first, ...week5], n: 1 })
    expect(new Set(drawn).size).toBe(1)
    expect(drawn[0].closest('[role="dialog"]')).not.toBeNull()
  })

  it('is not thrown at all with reduced motion', () => {
    tick({ reduced: true })
    expect(focus().querySelector('.pop-box')).not.toBeNull()
    expect(drawn).toEqual([])
  })
})
