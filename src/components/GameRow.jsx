import { Check } from 'lucide-react'
import FootRow from './FootRow'

/**
 * The way in to one of the day's games, at the foot of the status card. `line`
 * says what today's asks or, once it has been played, how it went.
 *
 * Two games share the foot side by side, so the card is no taller than with one
 * and the week's lessons stay where they are (see FootRow for the room that leaves).
 */
export default function GameRow({ name, icon, line, over, onOpen }) {
  return (
    <FootRow
      name={name}
      icon={over ? <Check size={18} strokeWidth={2.5} aria-hidden="true" /> : icon}
      line={line}
      onOpen={onOpen}
    />
  )
}
