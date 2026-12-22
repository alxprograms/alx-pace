// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'

import App from './App'
import { LanguageProvider } from './i18n/LanguageContext'
import { translations } from './i18n/translations'
import { APP_URL } from './lib/appUrl'
import { SCHEDULES } from './lib/schedule'
import { setOf, teamFor } from './lib/selectXi'
import { LINES, practiceTeam } from './lib/selectXiQueries'

/*
  Select XI inside the app: the way in from the status card, a whole match, what
  is saved of it, and every way out. What makes a query fair, and what each
  lesson says of it, is tested beside the queries and the strings.

  Every test starts at noon on Tuesday 22 December 2026, the day of team 1.
*/

const langs = Object.keys(translations)
const en = translations.en
const t = en.selectXi
const NOON = new Date(2026, 11, 22, 12)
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
/** The app closed and opened again, with only what it saved. */
const reopen = () => {
  act(() => root.unmount())
  root = createRoot(container)
}
const click = (el) => act(() => el.click())
const press = (el, key) =>
  act(() => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })))
const saved = (key = 'alx-select-xi') => JSON.parse(localStorage.getItem(key) ?? 'null')

const dialog = () => container.querySelector('[role="dialog"]')
const game = () => dialog()?.querySelector('#select-xi-title') && dialog()
const button = (text, within = container) =>
  [...within.querySelectorAll('button')].find((b) => b.textContent.trim() === text)
/** The game's row in the status card. */
const row = () => [...container.querySelectorAll('button')].find((b) => b.textContent.startsWith('Select XI'))
const box = (i) => game().querySelector(`#select-xi-row-${i}`)
/** The button at the foot of the screen, and what is said above it. */
const bar = () => game().querySelector('.sticky button')
const said = () => game().querySelector('.sticky [role="status"]').textContent
const callUp = (...rows) => {
  for (const i of rows) click(box(i))
  click(bar())
}
/** On to the next query or the result, once there has been time to read what the last call came to. */
const moveOn = () => {
  act(() => vi.advanceTimersByTime(1000))
  click(bar())
}
const plain = (text) => text.replace(/`/g, '')

/** Team 1's queries, by the rows each returns and the rows it doesn't. */
const { rounds } = teamFor(1)
const right = rounds.map(({ answer }) => answer)
const wrong = right.map((answer) => [0, 1, 2, 3, 4, 5, 6].filter((i) => !answer.includes(i)))
const PLAYED = right.map((rows) => [setOf(rows), 0])
/** A call for the first query with one player too good to be true, which leaves one place to fill. */
const oneWrong = [...right[0].slice(1), wrong[0][0]]

/** The browser's Back button; jsdom goes back a moment later, as browsers do. */
const back = () =>
  act(async () => {
    const gone = new Promise((done) => window.addEventListener('popstate', done, { once: true }))
    window.history.back()
    await gone
  })

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers({ now: NOON, toFake: ['Date', 'performance', 'setInterval', 'clearInterval'] })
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
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('the way in', () => {
  it.each(langs)('sits beside Clean Sheet in the status card (%s)', (lang) => {
    render(LEARNER, lang)
    const { selectXi, pacingStatusAria } = translations[lang]
    const card = container.querySelector(`[aria-label="${pacingStatusAria}"]`)
    expect(card.contains(row())).toBe(true)
    expect(row().previousElementSibling.textContent).toMatch(/^Clean Sheet/)
    expect(row().textContent).toBe(`Select XI${selectXi.invite}`)
    expect(game()).toBeFalsy()
  })

  it.each(['cc', 'gd'])('is not offered where no SQL is taught (%s)', (program) => {
    render({ ...LEARNER, program })
    expect(container.textContent).toContain('Clean Sheet')
    expect(row()).toBeUndefined()
  })

  it('says how today’s match is going, then how it went', () => {
    const miss = [setOf(wrong[0].slice(0, 1)), setOf(wrong[0].slice(0, 1))]
    for (const [calls, text] of [
      [PLAYED.slice(0, 1), 'Select XI4 of 11 so far'],
      [PLAYED, 'Select XIA full XI!'],
      [[PLAYED[0], miss, miss, miss], 'Select XI4 of 11 today'],
    ]) {
      localStorage.clear()
      reopen()
      render({ ...LEARNER, 'alx-select-xi': { 1: calls } })
      expect(row().textContent).toBe(text)
    }
  })
})

describe('a match', () => {
  it('teaches what each query did as its line fills, and ends with a full XI', () => {
    render()
    click(row())
    expect(game().textContent).toContain('Tuesday, December 22 · Team 1 · Easy')
    rounds.forEach(({ line, kind, say, answer }, i) => {
      expect(game().querySelector('h3').textContent).toBe(t.lines[line])
      expect(bar().textContent).toBe(t.pick(answer.length))
      callUp(...answer)
      expect(said()).toBe(t.set[line] + plain(t.lessons[kind](say)))
      expect(bar().textContent).toBe(i < 2 ? t.next[LINES[i + 1]] : t.seeTeam)
      moveOn()
      // On to the next query, or the result, with focus on its heading.
      expect(document.activeElement.textContent).toBe(i < 2 ? t.lines[LINES[i + 1]] : t.endClean)
    })
    expect(game().textContent).toContain(
      `Select XI 1\n🧤\n👕👕👕\n👕👕👕👕\n👕👕👕\nA full XI and no subs used!\n${APP_URL}#select-xi`,
    )
    expect(saved()).toEqual({ 1: PLAYED })
  })

  it('keeps the players a wrong call got right, and shows why another isn’t returned', () => {
    render()
    click(row())
    callUp(...oneWrong)
    expect(said()).toBe('Not quite. The query returns 2 of those 3. That used a sub.')
    expect(game().textContent).toContain('2 subs left')
    for (const i of right[0].slice(1)) expect([box(i).checked, box(i).disabled]).toEqual([true, true])
    const out = box(wrong[0][0])
    expect([out.checked, out.disabled]).toEqual([false, true])
    expect(out.closest('tr').querySelector('th').textContent).toMatch(/, not returned$/)
    // Team 1 opens with `tackles >= 31`, which this player is short of.
    expect(out.closest('tr').nextElementSibling.textContent).toMatch(/^\d+ >= 31 false$/)
    expect(bar().textContent).toBe('Pick 1 more')
    callUp(right[0][0])
    expect(said()).toContain(t.set.defenders)
    expect(saved()[1]).toEqual([
      [setOf(oneWrong), setOf(wrong[0].slice(0, 1))],
      [setOf(right[0].slice(0, 1)), 0],
    ])
  })

  it('ends at the third wrong call, and teaches what was missed', () => {
    render()
    click(row())
    callUp(...oneWrong)
    callUp(wrong[0][1])
    expect(said()).toBe('Not quite. The query doesn’t return that one. That used a sub.')
    expect(game().textContent).toContain('1 sub left')
    callUp(wrong[0][2])
    expect(said()).toMatch(/^You’re out of subs/)
    expect(box(right[0][0]).closest('tr').querySelector('th').textContent).toMatch(/, returned, but not called up$/)
    moveOn()
    expect(document.activeElement.textContent).toBe('Full time: 3 of 11 in the team')
    for (const { kind, say } of rounds) expect(game().textContent).toContain(plain(t.lessons[kind](say)))
    expect(game().querySelector('a[href^="https://wa.me/"]').href).toContain(
      encodeURIComponent('🧤\n👕👕⬜🔁🔁🔁\n⬜⬜⬜⬜\n⬜⬜⬜\n3 of 11 in the team'),
    )
  })

  it('keeps what a call came to on screen when its button is tapped twice', () => {
    render()
    click(row())
    callUp(...right[0])
    click(bar())
    expect(said()).toContain(t.set.defenders)
    moveOn()
    expect(game().querySelector('h3').textContent).toBe('Midfielders')
  })

  it('takes a call only once the right number of players is ticked', () => {
    render()
    click(row())
    click(bar())
    for (const i of [0, 1, 2, 3]) click(box(i))
    expect(bar().textContent).toBe('Untick 1')
    expect(bar().getAttribute('aria-disabled')).toBe('true')
    click(bar())
    expect(saved()).toBeNull()
    click(box(3))
    expect(bar().textContent).toBe('Call up these 3')
    expect(bar().getAttribute('aria-disabled')).toBe('false')
  })

  it('carries on where it was left', () => {
    render({ ...LEARNER, 'alx-select-xi': { 1: PLAYED.slice(0, 1) } })
    click(row())
    expect(game().querySelector('h3').textContent).toBe('Midfielders')
    callUp(...right[1])
    expect(saved()[1]).toEqual(PLAYED.slice(0, 2))
  })

  it('explains a keyword when it is tapped, and how every row was checked when asked', () => {
    render()
    click(row())
    const help = () => game().querySelector('pre + [role="status"]').textContent
    expect(help()).toBe(t.hint)
    click(button('WHERE', game()))
    expect(help()).toBe(plain(t.words.WHERE))
    click(button('WHERE', game()))
    expect(help()).toBe(t.hint)
    expect(button(t.showChecks, game())).toBeUndefined()
    callUp(...right[0])
    click(button(t.showChecks, game()))
    expect(game().querySelectorAll('tbody li')).toHaveLength(7)
    expect(button(t.hideChecks, game())).toBeTruthy()
  })

  it('can be looked back on, query by query, once it is over', () => {
    render({ ...LEARNER, 'alx-select-xi': { 1: PLAYED } })
    click(row())
    const midfield = [...game().querySelectorAll('button')].find((b) => b.textContent === `${t.seeQuery}, Midfielders`)
    click(midfield)
    expect(document.activeElement.textContent).toBe('Midfielders')
    expect(bar().textContent).toBe(t.seeTeam)
    click(bar())
    expect(document.activeElement.textContent).toBe(t.endClean)
    expect(saved()).toEqual({ 1: PLAYED })
  })

  it('adds only finished daily teams to the record', () => {
    render({ ...LEARNER, 'alx-select-xi': { 1: PLAYED, 2: PLAYED.slice(0, 2) } })
    click(row())
    expect([...game().querySelectorAll('dd')].map((dd) => dd.textContent)).toEqual(['1', '1', '10'])
  })
})

/** Starts the practice match that seed 500,000,000 makes at a level, and gives its answers. */
const practise = (level) => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  click(button(en.games.levels[level], game()))
  return practiceTeam(500_000_000, level).rounds.map(({ answer }) => answer)
}

describe('the anonymous count', () => {
  let sent

  beforeEach(() => {
    sent = []
    vi.stubEnv('PROD', true)
    vi.stubGlobal('fetch', (url) => {
      const path = new URL(url).searchParams.get('p')
      if (path.startsWith('select-xi')) sent.push(path)
      return Promise.resolve()
    })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('is sent once, by the call that ends the day’s match', () => {
    render()
    click(row())
    callUp(...right[0])
    moveOn()
    callUp(...right[1])
    moveOn()
    expect(sent).toEqual([])
    callUp(...right[2])
    expect(sent).toEqual(['select-xi-11-of-11'])
    // Looked at again, now and after a reload, it is the same finished match.
    moveOn()
    press(document.activeElement, 'Escape')
    click(row())
    reopen()
    render()
    click(row())
    expect(sent).toHaveLength(1)
  })

  it('says how many were in the team when the subs run out, on a match begun earlier', () => {
    render({ ...LEARNER, 'alx-select-xi': { 1: [[setOf(oneWrong), setOf(wrong[0].slice(0, 1))]] } })
    click(row())
    callUp(wrong[0][1])
    expect(sent).toEqual([])
    callUp(wrong[0][2])
    expect(sent).toEqual(['select-xi-3-of-11'])
  })

  it('leaves out practice matches', () => {
    render()
    click(row())
    for (const rows of practise('hard')) {
      callUp(...rows)
      moveOn()
    }
    expect(button(t.another, game())).toBeTruthy()
    expect(sent).toEqual([])
  })
})

describe('practice matches', () => {
  it('play the same, and are never saved', () => {
    render()
    click(row())
    const answers = practise('hard')
    expect(game().textContent).toContain('Practice · Hard')
    for (const rows of answers) {
      callUp(...rows)
      moveOn()
    }
    expect(document.activeElement.textContent).toBe(t.endClean)
    expect(game().querySelector('a[href^="https://wa.me/"]')).toBeNull()
    expect(saved()).toBeNull()

    click(button(t.another, game()))
    expect(game().textContent).toContain('Practice · Hard')
    expect(game().querySelector('h3').textContent).toBe('Defenders')
    click(button(t.today, game()))
    expect(game().textContent).toContain('Team 1 · Easy')
    expect(document.activeElement.textContent).toBe('Select XI')
  })
})

describe('at midnight', () => {
  const strike = () => {
    vi.setSystemTime(new Date(2026, 11, 23, 0, 1))
    act(() => vi.advanceTimersByTime(60_000))
  }

  it('brings the new team to one nobody has touched', () => {
    render()
    expect(row().textContent).toContain(t.invite)
    click(row())
    strike()
    expect(game().textContent).toContain('Team 2')
    expect(button(t.today, game())).toBeUndefined()
  })

  it('leaves a match under way, or its result, on screen beside a way to the new one', () => {
    render({ ...LEARNER, 'alx-select-xi': { 1: PLAYED.slice(0, 2) } })
    click(row())
    strike()
    callUp(...right[2])
    moveOn()
    expect(game().textContent).toContain('Team 1')
    expect(game().textContent).toContain(t.endClean)
    expect(game().textContent).not.toContain(t.tomorrow)
    expect(saved()).toEqual({ 1: PLAYED })
    click(button(t.today, game()))
    expect(game().textContent).toContain('Team 2')
    press(document.activeElement, 'Escape')
    expect(row().textContent).toContain(t.invite)
  })

  it('keeps players ticked but not called up yet', () => {
    render()
    click(row())
    click(box(0))
    strike()
    expect(game().textContent).toContain('Team 1')
    expect(box(0).checked).toBe(true)
  })
})

describe('ways in and out', () => {
  it('opens over a page nothing can reach, and hands focus back to its row', () => {
    render()
    row().focus()
    click(row())
    expect(document.activeElement.textContent).toBe('Select XI')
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
    expect(window.location.hash).toBe('#select-xi')
    await back()
    expect(game()).toBeFalsy()
    expect(window.location.hash).toBe('')
    expect(row()).toBeTruthy()
  })

  it('opens from a shared link, before a newcomer has chosen anything, and closes on the app', () => {
    window.history.replaceState(null, '', '/#select-xi')
    render({})
    expect(game().textContent).toContain('Team 1')
    callUp(...right[0])
    press(document.activeElement, 'Escape')
    expect(game()).toBeFalsy()
    expect(window.location.href).not.toContain('#')
    // The program picker, as on any first visit, and now something to reset.
    expect(container.textContent).toContain(en.pickerTitle)
    expect(button(en.resetButton)).toBeTruthy()
  })

  it('opens from a shared link for a learner whose program has no row for it', () => {
    window.history.replaceState(null, '', '/#select-xi')
    render({ ...LEARNER, program: 'gd' })
    expect(game().textContent).toContain('Team 1')
    press(document.activeElement, 'Escape')
    expect(game()).toBeFalsy()
    expect(container.textContent).toContain('Clean Sheet')
  })

  it('holds a celebration back until it is closed', () => {
    window.history.replaceState(null, '', '/#select-xi')
    const firstModule = SCHEDULES.da.modules[0].weeks.flatMap((w) => w.lessons)
    render({ ...LEARNER, completedLessons: firstModule.map((l) => l.id) })
    expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(game()).toBeTruthy()
    press(document.activeElement, 'Escape')
    expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
    expect(game()).toBeFalsy()
  })
})

it('is cleared by Reset, with everything else', () => {
  render({ ...LEARNER, 'alx-select-xi': { 1: PLAYED } })
  click(button(en.resetButton))
  expect(container.textContent).toContain('your game records')
  click(button(en.resetYes))
  expect(saved()).toEqual({})
  expect(button(en.resetButton)).toBeUndefined()
})

it.each([['"x"'], ['[1,2]'], ['{"1":"x"}'], ['{"1":[null,3,[1]]}'], ['not json']])(
  'starts afresh from a corrupt record: %s',
  (stored) => {
    render({ ...LEARNER, 'alx-select-xi': stored })
    expect(row().textContent).toContain(t.invite)
    click(row())
    callUp(...right[0])
    expect(saved()[1]).toEqual(PLAYED.slice(0, 1))
  },
)

it('opens on calls that no longer fit the day’s team, if its queries ever change', () => {
  render({ ...LEARNER, 'alx-select-xi': { 1: [[127, 0], [127, 0]] } })
  click(row())
  expect(game().textContent).toContain(t.endClean)
})
