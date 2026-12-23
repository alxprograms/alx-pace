// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { trackAddToCv, trackJobGuide } from './lib/analytics'
import { toISODateString } from './lib/pacing'
import { SCHEDULES } from './lib/schedule'

vi.mock('./lib/analytics', async (original) => ({
  ...(await original()),
  trackAddToCv: vi.fn(),
  trackJobGuide: vi.fn(),
}))

/*
  The way on from a finished module: "Add to your CV" and "How to get a job", on
  a line of their own under the day's games.

  They are for someone with something to show for the course, so a new learner
  never sees them. And they are over the week's lessons: a line added there as
  the last lesson of a module is ticked would push that lesson down under the
  finger. So whether they are there is decided as the page opens, and the medal
  card, which opens on that tick, has the CV button for the moment itself.
*/

const en = translations.en
const da = SCHEDULES.da
const iso = (offsetDays) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return toISODateString(d)
}
const upTo = (week) => da.lessons.filter((l) => l.week <= week).map((l) => l.id)
const inWeek = (week) => da.lessons.filter((l) => l.week === week).map((l) => l.id)
/** So that no medal card opens over the page on arrival. */
const CELEBRATED = ['module:DA-1', 'module:DA-2', 'module:DA-3', 'module:DA-4', 'programme']
const GUIDE = 'https://80000hours.org/career-guide/how-to-get-a-job/'

let container
let root

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  window.localStorage.clear()
  vi.clearAllMocks()
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  leave()
  container.remove()
})

const leave = () => {
  if (root) act(() => root.unmount())
  root = null
}

/** Opens Pace as it was left. */
function arrive() {
  root = createRoot(container)
  act(() => {
    root.render(createElement(LanguageProvider, null, createElement(App)))
  })
}

/** A Data Analytics learner in `week`, with these ticked. */
function open({ week, done, celebrated = CELEBRATED, lang = 'en' }) {
  window.localStorage.setItem('alx-lang', lang)
  window.localStorage.setItem('program', 'da')
  window.localStorage.setItem('startDate', iso(-7 * (week - 1) - 3))
  window.localStorage.setItem('completedLessons', JSON.stringify(done))
  window.localStorage.setItem('alx-celebrated', JSON.stringify(celebrated))
  arrive()
}

const click = (el) => act(() => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })))
/** The links out of Pace under the games, or on the card for the end of the course. */
const links = () => [...container.querySelectorAll('main > section a[target="_blank"]')]
const named = (text) => links().find((a) => a.textContent.startsWith(text))
const game = () => [...container.querySelectorAll('main button')].find((b) => b.textContent.startsWith('Clean Sheet'))
const sentence = (a) => new URLSearchParams(new URL(a.href).hash.slice(1)).get('note')
const focusBoxes = (week) => container.querySelectorAll(`main > section[aria-label="${en.focusAria(en.weekRange(week, week))}"] [role="checkbox"]`)

describe('the links towards a job', () => {
  it('are not there before a module is finished', () => {
    open({ week: 2, done: upTo(1) })
    expect(game()).toBeTruthy()
    expect(links()).toEqual([])
  })

  it('share the foot of the status card with the games, once one is', () => {
    open({ week: 6, done: upTo(5) })
    expect(links().map((a) => a.textContent)).toEqual([
      'Add to your CVModule 2(opens another app)',
      'How to get a jobby 80,000 Hours(opens another site)',
    ])
    const card = game().closest('section')
    expect(links().every((a) => card.contains(a) && a.rel === 'noopener noreferrer')).toBe(true)
    expect(sentence(links()[0])).toBe('I finished Data Analytics with Spreadsheets at ALX.')
    expect(links()[1].href).toBe(GUIDE)
  })

  it('are drawn for a screen reader as one name each, with the pictures left out', () => {
    open({ week: 6, done: upTo(5) })
    for (const a of links()) {
      expect([...a.querySelectorAll('svg')].every((s) => s.getAttribute('aria-hidden') === 'true')).toBe(true)
    }
  })

  /*
    Week 5 is the last of the second module, and this learner has all of it but
    one lesson. The first module is not finished, so nothing was on arrival.
  */
  it('do not push down the lesson that is being ticked: they come with the next visit', () => {
    const [first] = inWeek(1)
    open({ week: 5, done: upTo(5).filter((id) => id !== first && id !== inWeek(5)[0]), celebrated: [] })
    expect(links()).toEqual([])
    // The list opens with the lesson still open from Week 1.
    expect(focusBoxes(5)[0].closest('li').textContent).toContain('Week 1')
    click(focusBoxes(5)[1])
    // The medal card has the moment, and its button.
    const medal = container.querySelector('[role="dialog"] a')
    expect(medal.textContent).toBe('Add to your CV')
    expect(links()).toEqual([])

    leave()
    arrive()
    expect(links().map((a) => a.textContent.split('(')[0])).toEqual(['Add to your CVModule 2', 'How to get a jobby 80,000 Hours'])
  })

  it('offer the module finished last, and stay for the visit whatever is unticked', () => {
    open({ week: 5, done: upTo(5).filter((id) => id !== inWeek(5)[0]) })
    expect(named('Add to your CV').textContent).toContain('Module 1')
    click(focusBoxes(5)[0])
    expect(named('Add to your CV').textContent).toContain('Module 2')
    expect(sentence(named('Add to your CV'))).toBe('I finished Data Analytics with Spreadsheets at ALX.')
    click(focusBoxes(5)[0])
    expect(named('Add to your CV').textContent).toContain('Module 1')
    expect(links()).toHaveLength(2)
  })

  it('stay when the only finished module is unticked', () => {
    open({ week: 2, done: upTo(2) })
    expect(named('Add to your CV').textContent).toContain('Module 1')
    click(focusBoxes(2)[0])
    expect(links()).toHaveLength(2)
    expect(named('Add to your CV').textContent).toContain('Module 1')
  })

  it.each([
    ['fr', 'anglais'],
    ['ar', 'بالإنجليزية'],
  ])('are the guide alone in %s, which says it is in English', (lang, english) => {
    open({ week: 6, done: upTo(5), lang })
    expect(links().map((a) => a.href)).toEqual([GUIDE])
    expect(links()[0].textContent).toContain(translations[lang].jobGuide)
    expect(translations[lang].jobGuideBy).toContain(english)
    expect(links()[0].textContent).toContain('80,000 Hours')
    expect(container.textContent).not.toContain('Add to your CV')
  })

  it('are each counted as they are tapped, and leave Pace as it was', () => {
    open({ week: 6, done: upTo(5) })
    const before = container.innerHTML
    links().forEach((a) => a.addEventListener('click', (e) => e.preventDefault()))
    click(links()[0])
    expect(trackAddToCv.mock.calls.map(([m, from]) => [m.code, m.program, from])).toEqual([['DA-2', 'da', 'row']])
    expect(trackJobGuide).not.toHaveBeenCalled()
    click(links()[1])
    expect(trackJobGuide).toHaveBeenCalledTimes(1)
    expect(container.innerHTML).toBe(before)
  })
})

describe('the card for the end of the course', () => {
  it('has both, for the whole program once all of it is finished', () => {
    open({ week: 30, done: upTo(14) })
    expect(links().map((a) => a.textContent.split('(')[0])).toEqual(['Add to your CVData Analytics', 'How to get a jobby 80,000 Hours'])
    expect(sentence(links()[0])).toBe('I finished the 14-week ALX Data Analytics programme.')
    expect(links()[0].closest('section').textContent).toContain(en.completedTitle)
  })

  it('has the guide for someone who finished no module: it is about what comes next', () => {
    open({ week: 30, done: [] })
    expect(links().map((a) => a.href)).toEqual([GUIDE])
  })
})

/* Neither app names the other. The address of the link does, and nothing else. */
describe('the name of the CV app', () => {
  it.each(Object.keys(translations))('is nowhere on the page in %s, nor read out', (lang) => {
    const NAME = /career[\s-]?pulse/i
    open({ week: 5, done: upTo(5).filter((id) => id !== inWeek(5)[0]), celebrated: ['module:DA-1'], lang })
    const read = () =>
      [container.textContent, ...[...container.querySelectorAll('*')].flatMap((el) => ['aria-label', 'title', 'alt', 'placeholder'].map((a) => el.getAttribute(a) ?? ''))].join('\n')
    expect(read()).not.toMatch(NAME)
    // The medal card too.
    click(container.querySelectorAll('main > section [role="checkbox"][aria-checked="false"]')[0])
    expect(container.querySelector('[role="dialog"]')).not.toBeNull()
    expect(read()).not.toMatch(NAME)
  })
})
