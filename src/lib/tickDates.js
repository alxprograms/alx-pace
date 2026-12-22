/**
 * The day each lesson was ticked: `{ "<lesson id>": "2026-12-22" }`, the
 * learner's own calendar date, kept beside `completedLessons` and never sent
 * anywhere.
 *
 * Nothing on screen reads it yet. It is saved now because it cannot be worked
 * out later: `completedLessons` says what was ticked, not when, so a plan based
 * on how fast someone has been going lately has nothing to go on without it.
 *
 * AN UNDATED TICK IS NOT A MISTAKE
 * A lesson ticked before this existed, or through "Already started?" (finished
 * on ALX, some earlier day), has no date. Dating it today would claim weeks of
 * work for one afternoon, which is worse than not knowing.
 */

const asDates = (value) =>
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}

/**
 * `dates` with `ids`, all newly ticked, dated `day`.
 *
 * `undone` is what removeTickDates last took away. A lesson unticked and
 * ticked again on the same day keeps what it had: a slip of the thumb, or the
 * double click that copies a lesson's title and toggles it twice (LessonRow),
 * is not the lesson being done again.
 */
export function addTickDates(dates, ids, day, undone) {
  const next = { ...asDates(dates) }
  for (const id of ids) {
    const before = undone?.day === day ? undone.dates[id] : undefined
    if (before === undefined) next[id] = day
    else if (before) next[id] = before
  }
  return next
}

/**
 * `dates` without `ids`, all just unticked, and what that took away: each
 * lesson's date, or `''` for one that had none.
 */
export function removeTickDates(dates, ids, day, undone) {
  const next = { ...asDates(dates) }
  const taken = undone?.day === day ? { ...undone.dates } : {}
  for (const id of ids) {
    taken[id] = next[id] ?? ''
    delete next[id]
  }
  return { dates: next, undone: { day, dates: taken } }
}
