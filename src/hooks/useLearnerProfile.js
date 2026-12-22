import { useCallback, useMemo, useRef } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { getSchedule } from '../lib/schedule'
import { PROGRAM_KEY, isProgramId } from '../lib/programs'
import { toISODateString } from '../lib/pacing'
import { addTickDates, removeTickDates } from '../lib/tickDates'
import { flagsOf } from '../lib/cleanSheet'
import { callsOf } from '../lib/selectXi'

/**
 * Zero-login learner profile persisted entirely in localStorage.
 *
 * Storage key contract:
 *   - program           ('da' | 'cc' | 'gd', or '' until the learner picks)
 *   - learnerName       (string, empty until the learner sets it — the UI
 *                        shows a "Your name" placeholder rather than filler)
 *   - startDate         (ISO date string, e.g. "2026-01-15")
 *   - completedLessons  (JSON array of lesson ids)
 *   - alx-tick-dates    (JSON object: lesson id → the day it was ticked, for
 *                        the ticks that have one — see src/lib/tickDates.js)
 *   - alx-clean-sheet   (JSON object: the flags raised on each daily Clean
 *                        Sheet played — see src/lib/cleanSheet.js)
 *   - alx-select-xi     (JSON object: the calls made for each daily Select XI
 *                        team — see src/lib/selectXi.js)
 *
 * Lesson ids are namespaced by module code (da-…, cc-…, gd-…), so one
 * completedLessons array safely holds every program's progress: switching
 * program never loses ticks, it only changes which ones are shown.
 */

// Empty by default: a blank name reads as "not set yet" so the greeting can
// invite the learner to add theirs instead of showing a generic placeholder.
export const DEFAULT_NAME = ''

// Older builds seeded this filler name (and may have persisted it on reset),
// so returning learners still have it in storage. Treat it as "not set" so
// they get the friendly "Your name" prompt without having to clear anything.
const LEGACY_DEFAULT_NAME = 'ALX Tech Fellow'

const KEY_NAME = 'learnerName'
const KEY_START = 'startDate'
const KEY_COMPLETED = 'completedLessons'
const KEY_TICK_DATES = 'alx-tick-dates'
const KEY_CLEAN_SHEET = 'alx-clean-sheet'
const KEY_SELECT_XI = 'alx-select-xi'

export function useLearnerProfile() {
  const [storedProgram, setStoredProgram] = useLocalStorage(PROGRAM_KEY, '', { raw: true })
  const program = isProgramId(storedProgram) ? storedProgram : ''
  const schedule = program ? getSchedule(program) : null

  // Only ids that exist in the active program's bundled schedule are valid —
  // protects completedLessons if a curriculum is ever re-versioned, and
  // keeps other programs' ticks out of this program's counts.
  const validIds = useMemo(
    () => new Set(schedule ? schedule.lessons.map((l) => l.id) : []),
    [schedule],
  )

  const [storedName, setLearnerName] = useLocalStorage(KEY_NAME, DEFAULT_NAME, { raw: true })
  // Coerce the legacy filler to empty so the placeholder greeting shows.
  const learnerName = storedName === LEGACY_DEFAULT_NAME ? '' : storedName
  const [startDate, setStartDate] = useLocalStorage(KEY_START, '', { raw: true })
  const [completedRaw, setCompletedRaw] = useLocalStorage(KEY_COMPLETED, [])
  const [, setTickDates] = useLocalStorage(KEY_TICK_DATES, {})
  // The dates today's unticks took away, for a tick put straight back.
  const undone = useRef(null)
  const [cleanSheets, setCleanSheets] = useLocalStorage(KEY_CLEAN_SHEET, {})
  const [selectXis, setSelectXis] = useLocalStorage(KEY_SELECT_XI, {})

  // Guardrail: coerce whatever is in storage into a clean, deduplicated array
  // of known ids, so the visible count can never disagree with the percent.
  const completedLessons = useMemo(() => {
    const list = Array.isArray(completedRaw) ? completedRaw : []
    return Array.from(new Set(list.filter((id) => validIds.has(id))))
  }, [completedRaw, validIds])

  const completedSet = useMemo(() => new Set(completedLessons), [completedLessons])

  /*
    Whether "Reset" has anything to clear: a program, a name, a start date,
    ticks in ANY program (completedLessons above holds the active program's
    only, and none at all before one is chosen), or a daily game played, which
    a friend's shared link offers before any of the others. The footer offers
    reset only then, so a first visit is not offered to reset nothing, and must
    offer it whenever any of this exists, or a learner could not clear their
    own data.
  */
  const hasLearnerData =
    Boolean(program || learnerName || startDate) ||
    (Array.isArray(completedRaw) && completedRaw.length > 0) ||
    Object.keys(cleanSheets ?? {}).length > 0 ||
    Object.keys(selectXis ?? {}).length > 0

  /*
    Ticks (`completed` true), unticks (false) or toggles (left out) `ids`, and
    dates the ones that changed: a lesson already ticked keeps its date when
    its whole week is marked complete. What each id changes to is read from
    the saved list, never from the last render, so two taps in quick
    succession cannot disagree.
  */
  const changeTicks = useCallback(
    (ids, completed, dated) => {
      const ticked = []
      const unticked = []
      setCompletedRaw((prev) => {
        const list = new Set(Array.isArray(prev) ? prev : [])
        for (const id of ids) {
          if (!validIds.has(id) || list.has(id) === completed) continue
          if (list.delete(id)) unticked.push(id)
          else {
            list.add(id)
            ticked.push(id)
          }
        }
        return Array.from(list)
      })

      const day = toISODateString(new Date())
      if (unticked.length > 0) {
        setTickDates((prev) => {
          const removed = removeTickDates(prev, unticked, day, undone.current)
          undone.current = removed.undone
          return removed.dates
        })
      }
      if (ticked.length > 0 && dated) {
        setTickDates((prev) => addTickDates(prev, ticked, day, undone.current))
      }
    },
    [setCompletedRaw, setTickDates, validIds],
  )

  const toggleLesson = useCallback((id) => changeTicks([id], undefined, true), [changeTicks])

  // `dated: false` is for work done on some earlier, unknown day: the weeks
  // "Already started?" ticks in one go.
  const setLessonsCompleted = useCallback(
    (ids, completed, { dated = true } = {}) => changeTicks(ids, completed, dated),
    [changeTicks],
  )

  // One more flag on daily sheet `n`: [row, column, 1 for a mistake or 0].
  const flagCleanSheet = useCallback(
    (n, flag) => setCleanSheets((prev) => ({ ...prev, [n]: [...flagsOf(prev, n), flag] })),
    [setCleanSheets],
  )

  // One more call for daily team `n`: [players picked, wrong ones], as bits.
  const callUpSelectXi = useCallback(
    (n, call) => setSelectXis((prev) => ({ ...prev, [n]: [...callsOf(prev, n), call] })),
    [setSelectXis],
  )

  const updateProgram = useCallback(
    (id) => {
      if (isProgramId(id)) setStoredProgram(id)
    },
    [setStoredProgram],
  )

  const updateName = useCallback(
    (name) => {
      setLearnerName((name || '').trim())
    },
    [setLearnerName],
  )

  const updateStartDate = useCallback(
    (iso) => {
      setStartDate(iso || '')
    },
    [setStartDate],
  )

  const resetProfile = useCallback(() => {
    setStoredProgram('')
    setLearnerName(DEFAULT_NAME)
    setStartDate('')
    setCompletedRaw([])
    setTickDates({})
    undone.current = null
    setCleanSheets({})
    setSelectXis({})
  }, [
    setStoredProgram,
    setLearnerName,
    setStartDate,
    setCompletedRaw,
    setTickDates,
    setCleanSheets,
    setSelectXis,
  ])

  return {
    program,
    schedule,
    learnerName,
    startDate,
    completedLessons,
    completedSet,
    hasLearnerData,
    updateProgram,
    updateName,
    updateStartDate,
    toggleLesson,
    setLessonsCompleted,
    cleanSheets,
    flagCleanSheet,
    selectXis,
    callUpSelectXi,
    resetProfile,
  }
}
