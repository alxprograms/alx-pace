// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Dashboard from './Dashboard.jsx'

/*
  The daily games finished, on the page: a number for each, left out of the
  visits, and none at all for the days before it was counted. Learners could
  play then, so a 0 there would be untrue.
*/

const learners = (n) => ({ '/': 10, 'open-browser': 10, 'week-4-on-track': n })
const DAYS = {
  '2026-12-20': learners(5),
  '2026-12-21': learners(5),
  '2026-12-22': learners(5),
  '2026-12-23': { ...learners(5), 'clean-sheet-found-3': 1, 'clean-sheet-found-0': 1 },
  '2026-12-24': { ...learners(5), 'clean-sheet-found-3': 2, 'select-xi-11-of-11': 2 },
  '2026-12-25': { ...learners(5), 'clean-sheet-found-3': 3, 'clean-sheet-found-2': 1, 'select-xi-11-of-11': 1, 'select-xi-6-of-11': 1 },
  '2026-12-26': { ...learners(5), 'clean-sheet-found-1': 2, 'select-xi-11-of-11': 3 },
}

let container
let root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  }
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600)
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

const open = async (search, days = DAYS) => {
  const file = { version: 1, site: 'alxpace', updatedAt: '2026-12-27T05:23:00Z', days }
  vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => file }))
  window.history.replaceState(null, '', `/${search}`)
  await act(async () => root.render(<Dashboard />))
}
const card = (label) => container.querySelector(`section[aria-label="${label}"]`)
/** A card's big number, then its smaller ones. */
const figures = (label) => [card(label).querySelector('.text-6xl'), ...card(label).querySelectorAll('dd')].map((el) => el.textContent)

describe('the daily games on the dashboard', () => {
  it('have numbers of their own, left out of the visits', async () => {
    await open('?range=all')
    expect(figures('Clean Sheets finished')).toEqual(['10', '6 60%', '22'])
    expect(card('Clean Sheets finished').textContent).toContain('Since the first was counted, on 23 Dec 2026')
    // Six teams of ten called up, and one of five.
    expect(figures('Select XI teams finished')).toEqual(['7', '6 86%', '65'])
    expect(card('Select XI teams finished').textContent).toContain('Since the first was counted, on 24 Dec 2026')
    // 25 visits on each of the 7 days; GoatCounter's own page would say 192.
    expect(figures('Visits')).toEqual(['175', '70', '70', '35'])
    expect(card('Visits').textContent).toContain('its page less the 10 Clean Sheets and 7 Select XI teams finished. “N out of M')
  })

  it('show no number for days before they were counted', async () => {
    await open('?from=2026-12-20&to=2026-12-22')
    expect(figures('Clean Sheets finished')).toEqual(['–'])
    expect(card('Clean Sheets finished').textContent).toContain('The first was counted later, on 23 Dec 2026.')
    expect(figures('Select XI teams finished')).toEqual(['–'])
    expect(card('Select XI teams finished').textContent).toContain('The first was counted later, on 24 Dec 2026.')
    expect(card('Visits').textContent).toContain('the total at the top of its page. “N out of M')
    // A day with one of them counted and not the other.
    await act(async () => root.unmount())
    root = createRoot(container)
    await open('?from=2026-12-23&to=2026-12-23')
    expect(figures('Clean Sheets finished')).toEqual(['2', '1 50%', '3'])
    expect(figures('Select XI teams finished')).toEqual(['–'])
    expect(card('Visits').textContent).toContain('its page less the 2 Clean Sheets finished. “N out of M')
  })

  it('show none counted until the first one is', async () => {
    await open('?range=all', { '2026-12-20': learners(5), '2026-12-21': learners(5) })
    expect(figures('Clean Sheets finished')).toEqual(['–'])
    expect(card('Clean Sheets finished').textContent).toContain('None counted yet.')
    expect(figures('Select XI teams finished')).toEqual(['–'])
    expect(card('Select XI teams finished').textContent).toContain('None counted yet.')
  })

  it('are compared only with days on which they were counted too', async () => {
    await open('?from=2026-12-25&to=2026-12-26')
    expect(card('Clean Sheets finished').textContent).toContain('6↑ 50%Finished over these 2 days')
    // Counted from the 24th, so the two days before aren't all on record.
    expect(card('Select XI teams finished').textContent).toContain('5Finished over these 2 days')
    await act(async () => root.unmount())
    root = createRoot(container)
    await open('?from=2026-12-24&to=2026-12-25')
    expect(card('Clean Sheets finished').textContent).toContain('6Finished over these 2 days')
    // The visits have been counted all along, so theirs is still there.
    expect(card('Visits').textContent).toContain('50level')
  })
})
