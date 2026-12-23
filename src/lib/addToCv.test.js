import { describe, it, expect } from 'vitest'
import { CV_BUTTON, CV_NOTE, CV_OPENS, cvLink, cvSentence, cvWhat } from './addToCv'
import { achievedMilestones } from './milestones'
import { SCHEDULES } from './schedule'

const everything = (id) => achievedMilestones(SCHEDULES[id], new Set(SCHEDULES[id].lessons.map((l) => l.id)), id)
const all = Object.keys(SCHEDULES).flatMap(everything)

describe('the first line of a note for a CV', () => {
  it('says what was finished, plainly', () => {
    expect(everything('da').map(cvSentence)).toEqual([
      'I finished Data and AI Literacy Foundation at ALX.',
      'I finished Data Analytics with Spreadsheets at ALX.',
      'I finished SQL for Data Analytics at ALX.',
      'I finished Power BI for Data Analytics at ALX.',
      'I finished the 14-week ALX Data Analytics programme.',
    ])
  })

  it('names the mastery project, where a module has one', () => {
    const line = (id) => cvSentence(all.find((m) => m.id === id))
    expect(line('module:CC-4')).toBe(
      'I finished Animation & Motion Graphics Foundations at ALX, including my mastery project: Explainer Video.',
    )
    expect(line('programme:gd')).toBe('I finished the 32-week ALX Graphic Design programme.')
  })
})

describe('the words of the button', () => {
  it('name what would be added in the room a phone has for it', () => {
    expect(everything('da').map(cvWhat)).toEqual(['Module 1', 'Module 2', 'Module 3', 'Module 4', 'Data Analytics'])
  })

  // The app on the other side is "a separate app" to a learner here, as Pace is there.
  it('say where it goes without naming the app', () => {
    const words = [CV_BUTTON, CV_NOTE, CV_OPENS].join(' ')
    expect(words).not.toMatch(/career ?pulse/i)
    expect(CV_NOTE).toContain('a separate app')
  })
})

/*
  What the other app does with the link (startedNote in its
  src/lib/notes/fromPace.ts): it takes `note` from what follows the #, turns
  any run of spaces or invisible characters into one space, and stops at 300
  characters. Every sentence has to arrive as it was written.
*/
describe('the link', () => {
  const received = (href) => new URLSearchParams(new URL(href).hash.slice(1)).get('note')

  it.each(all.map((m) => [m.id, m]))('carries the whole sentence for %s', (_, m) => {
    const sentence = cvSentence(m)
    const note = received(cvLink(m, 'en'))
    expect(note).toBe(sentence)
    expect(note.replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 300)).toBe(sentence)
  })

  it('sends nothing to a server: the sentence comes after the #', () => {
    const url = new URL(cvLink(all[0], 'en'))
    expect(url.protocol).toBe('https:')
    expect(url.pathname + url.search).toBe('/from-pace')
  })

  it.each(['fr', 'ar'])('is not offered in %s', (lang) => {
    expect(cvLink(all[0], lang)).toBeNull()
  })
})
