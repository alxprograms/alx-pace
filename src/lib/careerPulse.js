/**
 * "Add it to your CV" on the medal card.
 *
 * It opens CareerPulse, a separate app that turns short notes about someone's
 * work into lines for their CV, with the first note already started: "I
 * finished SQL for Data Analytics at ALX." The learner adds what they built,
 * and saves it there.
 *
 * WHAT CROSSES OVER
 * That one sentence, and nothing about the learner. It comes after the #, which
 * a browser never sends to a server, so it stays on the learner's device until
 * they press Save in CareerPulse.
 *
 * TWO REPOS KEEP THIS WORKING
 * CareerPulse reads `/from-pace#note=…` (src/lib/notes/fromPace.ts there), and
 * takes whatever sentence is written here, up to 300 characters. It counts each
 * saved note that began here as `cv-note-saved`, on the same GoatCounter site
 * as Pace; src/metrics/model.js reads that beside the taps.
 *
 * ENGLISH ONLY, FOR NOW
 * CareerPulse has no other language, and a French or Arabic button that opens
 * an English page would let its reader down. So the words are here rather than
 * in src/i18n/translations.js, where every string has a French and an Arabic
 * one: those would be written, and never shown.
 */

const FROM_PACE = 'https://careerpulse-self.vercel.app/from-pace'

export const CV_BUTTON = 'Add it to your CV'
export const CV_NOTE = 'The CV button opens CareerPulse, a separate app, with your first line written.'

/**
 * The first line of the note, plainly, in the learner's own voice. They can see
 * and change every word of it before saving.
 *
 * @param {import('./milestones').Milestone} milestone
 */
export function cvSentence({ kind, title, weeks, masteryProject }) {
  if (kind === 'programme') return `I finished the ${weeks}-week ALX ${title} programme.`
  return `I finished ${title} at ALX${masteryProject ? `, including my mastery project: ${masteryProject}` : ''}.`
}

/** Where the button goes for this milestone, or null when it isn't offered in `lang`. */
export function cvLink(milestone, lang) {
  return lang === 'en' ? `${FROM_PACE}#note=${encodeURIComponent(cvSentence(milestone))}` : null
}
