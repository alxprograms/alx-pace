// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { toISODateString } from './lib/pacing'
import { SCHEDULES } from './lib/schedule'

/*
  Each tick is saved with its date (src/lib/tickDates.js), from the checkboxes
  a learner taps to localStorage. Nothing on the page shows it, so a mistake
  here would go unnoticed until the dates are wanted, and by then it could not
  be put right.
*/

const en = translations.en
const da = SCHEDULES.da
const week = (n) => da.lessons.filter((l) => l.week === n).map((l) => l.id)
/** Local noon on a day in January 2027, the month these learners are in. */
const jan = (day) => new Date(2027, 0, day, 12)
const saved = () => JSON.parse(window.localStorage.getItem('alx-tick-dates') ?? '{}')
const ticked = () => JSON.parse(window.localStorage.getItem('completedLessons') ?? '[]')

let container
let root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers({ now: jan(4) })
  window.localStorage.clear()
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  if (root) act(() => root.unmount())
  root = null
  container.remove()
  vi.useRealTimers()
})

function visit(storage = {}) {
  if (root) act(() => root.unmount())
  for (const [key, value] of Object.entries(storage)) window.localStorage.setItem(key, value)
  root = createRoot(container)
  act(() => {
    root.render(createElement(LanguageProvider, null, createElement(App)))
  })
}

const click = (el) => act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true })))
const button = (text) =>
  [...container.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(text))
/** The checkbox of a lesson in this week's checklist. */
const box = (id) => {
  const { title } = da.lessons.find((l) => l.id === id)
  return [...container.querySelectorAll('[role="checkbox"]')].find(
    (b) => document.getElementById(b.getAttribute('aria-labelledby')).textContent === title,
  )
}
/** A Data Analytics learner whose Week 1 starts on 4 January. */
const learner = { program: 'da', startDate: toISODateString(jan(4)) }

describe('the date of each tick', () => {
  it('is saved with the tick, as the learner’s own day', () => {
    visit(learner)
    const [first, second] = week(1)
    click(box(first))
    vi.setSystemTime(new Date(2027, 0, 6, 23, 59))
    click(box(second))
    expect(ticked()).toEqual([first, second])
    expect(saved()).toEqual({ [first]: '2027-01-04', [second]: '2027-01-06' })
  })

  it('goes with an untick, and survives a tick put straight back', () => {
    visit(learner)
    const [first] = week(1)
    click(box(first))
    vi.setSystemTime(jan(7))
    click(box(first))
    expect(saved()).toEqual({})
    click(box(first))
    expect(saved()).toEqual({ [first]: '2027-01-04' })
  })

  it('leaves ticks made before dates were saved undated', () => {
    const [first, second] = week(1)
    visit({ ...learner, completedLessons: JSON.stringify([first]) })
    click(box(second))
    expect(saved()).toEqual({ [second]: '2027-01-04' })
  })

  it('is not made up for weeks finished before the learner found Pace', () => {
    vi.setSystemTime(jan(20))
    visit(learner)
    click(button('Yes, tick'))
    expect(ticked()).toEqual([...week(1), ...week(2)])
    expect(saved()).toEqual({})
  })

  it('keeps a lesson’s own date when its whole week is marked complete', () => {
    visit(learner)
    const [first, ...rest] = week(1)
    click(box(first))
    vi.setSystemTime(jan(6))
    click(button(en.markWeekComplete))
    expect(saved()).toEqual({
      [first]: '2027-01-04',
      ...Object.fromEntries(rest.map((id) => [id, '2027-01-06'])),
    })
  })

  it('leaves another program’s dates alone, and is cleared by a reset', () => {
    visit({ ...learner, 'alx-tick-dates': JSON.stringify({ 'cc-x': '2026-12-01' }) })
    const [first] = week(1)
    click(box(first))
    expect(saved()).toEqual({ 'cc-x': '2026-12-01', [first]: '2027-01-04' })

    click(button(en.resetButton))
    click(button(en.resetYes))
    expect(saved()).toEqual({})
  })
})
