import { describe, it, expect } from 'vitest'

import { addTickDates, removeTickDates } from './tickDates'

/*
  These dates cannot be recovered once lost or got wrong, so what each tick and
  untick does to them is pinned here. App.tickDates.test.js checks the same
  through the checkboxes a learner taps.
*/

const MON = '2027-01-04'
const THU = '2027-01-07'

describe('dating a tick', () => {
  it('dates the lessons just ticked, and leaves every other date alone', () => {
    expect(addTickDates({ a: MON }, ['b', 'c'], THU)).toEqual({ a: MON, b: THU, c: THU })
  })

  it('takes an unticked lesson’s date away, and a tick on a later day dates it afresh', () => {
    const { dates, undone } = removeTickDates({ a: MON, b: MON }, ['a'], MON)
    expect(dates).toEqual({ b: MON })
    expect(addTickDates(dates, ['a'], THU, undone)).toEqual({ a: THU, b: MON })
  })

  it('gives a tick put back the same day the date it had: a slip is not a new lesson', () => {
    const { dates, undone } = removeTickDates({ a: MON }, ['a'], THU)
    expect(addTickDates(dates, ['a'], THU, undone)).toEqual({ a: MON })
  })

  it('leaves a tick undated if it was undated before the slip', () => {
    // Ticked before dates were saved, or by "Already started?".
    const { dates, undone } = removeTickDates({}, ['a'], THU)
    expect(addTickDates(dates, ['a'], THU, undone)).toEqual({})
  })

  it('remembers every slip of the day, not only the last', () => {
    const first = removeTickDates({ a: MON, b: MON }, ['a'], THU)
    const second = removeTickDates(first.dates, ['b'], THU, first.undone)
    expect(addTickDates(second.dates, ['a', 'b'], THU, second.undone)).toEqual({ a: MON, b: MON })
  })

  it.each([null, undefined, 'x', 3, ['a']])('starts clean from a corrupt value: %j', (bad) => {
    expect(addTickDates(bad, ['a'], MON)).toEqual({ a: MON })
    expect(removeTickDates(bad, ['a'], MON).dates).toEqual({})
  })
})
