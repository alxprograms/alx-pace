import { Check, ChevronRight } from 'lucide-react'

/**
 * The way in to one of the day's games, at the foot of the status card. `line`
 * says what today's asks or, once it has been played, how it went.
 *
 * Two games share the foot side by side, so the card is no taller than with one
 * and the week's lessons stay where they are. That leaves `line` 98px on a 360px
 * phone, in every language: a longer one wraps, and pushes the lessons down.
 */
export default function GameRow({ name, icon, line, over, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-h-[44px] min-w-0 flex-1 items-start gap-2.5 py-1.5 text-start"
    >
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-navy-900 text-white dark:bg-navy-700 on-cobalt:bg-navy-900">
        {over ? <Check size={18} strokeWidth={2.5} aria-hidden="true" /> : icon}
      </span>
      <span className="min-w-0 text-xs leading-[1.35]">
        <span className="flex items-center font-semibold text-cobalt-600 group-hover:underline dark:text-lime on-cobalt:text-lime-300">
          {name}
          {/* The narrowest phones have room for the name alone. */}
          <ChevronRight
            size={14}
            strokeWidth={2.5}
            className="flex-none max-[359px]:hidden rtl:rotate-180"
            aria-hidden="true"
          />
        </span>
        <span className="block text-ink-soft dark:text-paper/75 on-cobalt:text-white/90">{line}</span>
      </span>
    </button>
  )
}
