import { useState } from 'react'

/**
 * Whether `value` went up the last time it changed while this was on screen: a
 * lesson ticked (false to true), a count from 1 to 2. The moment to mark, as
 * against something that was already so when it was drawn.
 *
 * Every finished lesson is drawn ticked on every visit. Animating a tick
 * whenever it is drawn would set off the whole roadmap each time Pace opens.
 */
export function useWentUp(value) {
  const [seen, setSeen] = useState({ value, up: false })
  if (seen.value !== value) setSeen({ value, up: value > seen.value })
  return seen.value === value ? seen.up : value > seen.value
}
