/**
 * "Add to your CV": on the medal card as a module is finished, and in the status
 * card from the next visit on.
 *
 * It opens a separate app that turns short notes about someone's work into lines
 * for their CV, with the first note already started: "I finished SQL for Data
 * Analytics at ALX." The learner adds what they built, and saves it there.
 *
 * WHAT CROSSES OVER
 * That one sentence, and nothing about the learner. It comes after the #, which
 * a browser never sends to a server, so it stays on the learner's device until
 * they press Save in the other app.
 *
 * TWO REPOS KEEP THIS WORKING
 * The other app reads `/from-pace#note=…` (src/lib/notes/fromPace.ts there), and
 * takes whatever sentence is written here, up to 300 characters. It counts each
 * saved note that began here as `cv-note-saved`, on the same GoatCounter site
 * as Pace; src/metrics/model.js reads that beside the taps.
 *
 * NEITHER APP NAMES THE OTHER
 * To a learner this is "Add to your CV", which opens another app.
 *
 * ENGLISH ONLY, FOR NOW
 * The other app has no other language, and a French or Arabic button that opens
 * an English page would let its reader down. So the words are here rather than
 * in src/i18n/translations.js, where every string has a French and an Arabic
 * one: those would be written, and never shown.
 */

const CV_APP = 'https://careerpulse-self.vercel.app/from-pace'

export const CV_BUTTON = 'Add to your CV'
export const CV_NOTE = '“Add to your CV” opens a separate app, with your first line written.'
/** Read out after the button in the status card, which has no room for the note. */
export const CV_OPENS = 'opens another app'

/** What is being added, where there is only room to name it: "Module 3", or the whole program. */
export const cvWhat = ({ kind, title, index }) => (kind === 'programme' ? title : `Module ${index}`)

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
  return lang === 'en' ? `${CV_APP}#note=${encodeURIComponent(cvSentence(milestone))}` : null
}
