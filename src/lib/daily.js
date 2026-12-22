/**
 * Daily puzzles go by number: 1 on the day the game began, then one a day, by
 * each phone's own calendar date.
 */
const DAY_MS = 86_400_000

/** The numbering of a game whose number 1 was `first`, a day at midnight UTC. */
export function dailyFrom(first) {
  /** The calendar day of number `n`, at midnight UTC: format it in that zone. */
  const day = (n) => new Date(first + (n - 1) * DAY_MS)
  return {
    /** The number for a local date. Never below 1, whatever a phone's clock says. */
    number(date) {
      const at = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
      return Math.max(1, Math.round((at - first) / DAY_MS) + 1)
    },
    day,
    /** 0 for a Monday, 6 for a Sunday. */
    weekday: (n) => (day(n).getUTCDay() + 6) % 7,
  }
}
