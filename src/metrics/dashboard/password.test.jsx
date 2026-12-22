// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import Dashboard from './Dashboard.jsx'
import { keyFor, lock, newSalt } from '../lock.js'

/*
  The dashboard when its numbers are locked: nothing of them on the page until
  the password is typed, and only once on a device asked to remember it.
*/

const PASSWORD = 'plum tractor sixty owls'
const FILE = {
  version: 1,
  site: 'alxpace',
  updatedAt: '2026-10-13T05:23:00Z',
  days: { '2026-10-11': { '/': 20, 'week-4-on-track': 12 }, '2026-10-12': { '/': 30, 'week-4-behind': 14 } },
}

let container
let root

/** The numbers, locked as the job does it, with fewer rounds to keep the tests quick. */
const locked = async (password) => {
  const salt = { ...newSalt(), iterations: 1000 }
  return lock(JSON.stringify(FILE), await keyFor(password, salt), salt)
}
/** Lets the page's fetching and decrypting finish, a moment at a time: React shows nothing until each `act` ends. */
const settle = async (check) => {
  for (let i = 0; i < 100 && !check(); i++) await act(() => new Promise((done) => setTimeout(done, 10)))
  expect(check()).toBeTruthy()
}

const open = async (file, search = '') => {
  if (root) act(() => root.unmount())
  root = createRoot(container)
  vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => file }))
  window.history.replaceState(null, '', `/${search}`)
  act(() => root.render(<Dashboard />))
  await settle(() => field() || numbers())
}
const field = () => container.querySelector('#password')
const numbers = () => container.querySelector('section[aria-label="Visits"]')
const button = (text) => [...container.querySelectorAll('button')].find((b) => b.textContent.trim() === text)
const type = async (password, { remember = true } = {}) => {
  const box = container.querySelector('input[name="remember"]')
  if (box.checked !== remember) act(() => box.click())
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field(), password)
  act(() => button('Open').click())
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  }
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600)
  window.localStorage.clear()
  container = document.createElement('div')
  document.body.appendChild(container)
})

afterEach(() => {
  act(() => root.unmount())
  root = null
  container.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('a dashboard with a password', () => {
  it('shows no numbers, and no dates to pick, until it is typed', async () => {
    await open(await locked(PASSWORD))
    expect(container.textContent).toContain('These numbers need a password')
    expect(container.querySelector('input[type="date"]')).toBeNull()
    expect(numbers()).toBeNull()
  })

  it('hides what is typed until asked to show it, and again once it is sent', async () => {
    await open(await locked(PASSWORD))
    expect(field().labels[0].textContent).toBe('Password')
    expect(field().type).toBe('password')
    act(() => button('Show').click())
    expect(field().type).toBe('text')
    expect(button('Hide').getAttribute('aria-label')).toBe('Hide password')
    await type('plum tractor')
    await settle(() => container.querySelector('[role="alert"]').textContent)
    expect(field().type).toBe('password')
  })

  it('says so when it is wrong, and lets it be typed again', async () => {
    await open(await locked(PASSWORD))
    await type('plum tractor')
    await settle(() => container.querySelector('[role="alert"]').textContent)
    expect(container.querySelector('[role="alert"]').textContent).toContain('That password doesn’t open the numbers.')
    expect(document.activeElement).toBe(field())
    expect(window.localStorage.length).toBe(0)
    await type(PASSWORD)
    await settle(numbers)
  })

  it('opens the days its link asked for, with focus on the numbers', async () => {
    await open(await locked(PASSWORD), '?from=2026-10-12&to=2026-10-12')
    await type(PASSWORD)
    await settle(numbers)
    expect(numbers().textContent).toContain('44')
    expect(document.activeElement.textContent).toBe('At a glance')
    expect(field()).toBeNull()
  })

  it('is asked for once on a device that remembers it, never keeping the password itself', async () => {
    const file = await locked(PASSWORD)
    await open(file)
    await type(PASSWORD)
    await settle(numbers)
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(PASSWORD)
    await open(file)
    expect(numbers()).toBeTruthy()
    expect(button('Forget the password on this device')).toBeTruthy()
    // A new password locks every device out again.
    await open(await locked('another four word password'))
    expect(field()).toBeTruthy()
  })

  it('is asked for every time on a device that was not to remember it', async () => {
    const file = await locked(PASSWORD)
    await open(file)
    await type(PASSWORD, { remember: false })
    await settle(numbers)
    expect(button('Forget the password on this device')).toBeUndefined()
    await open(file)
    expect(field()).toBeTruthy()
  })

  it('is not asked for while the numbers are public', async () => {
    await open(FILE)
    expect(numbers()).toBeTruthy()
    expect(button('Forget the password on this device')).toBeUndefined()
  })
})
