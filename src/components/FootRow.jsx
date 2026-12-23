import { ArrowUpRight, ChevronRight } from 'lucide-react'

/**
 * One thing at the foot of the status card: a game, which opens over the page, or
 * with `href` a page elsewhere, which opens in a tab of its own. `elsewhere` says
 * so to a screen reader, as the arrow does to everyone else.
 *
 * Two share a line, which leaves `name` and `line` 98px each on a 360px phone. A
 * longer one wraps, and pushes the week's lessons down.
 */
export default function FootRow({ name, icon, line, href, elsewhere, onOpen }) {
  const look = 'group flex min-h-[44px] min-w-0 flex-1 items-start gap-2.5 py-1.5 text-start'
  const row = (
    <>
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-navy-900 text-white dark:bg-navy-700 on-cobalt:bg-navy-900 on-navy:bg-white/10">
        {icon}
      </span>
      <span className="min-w-0 text-xs leading-[1.35]">
        <span className="flex items-center font-semibold text-cobalt-600 group-hover:underline dark:text-lime on-cobalt:text-lime-300 on-navy:text-lime">
          {name}
          {href ? (
            // The narrower phones have room for the name alone.
            <ArrowUpRight
              size={14}
              strokeWidth={2.5}
              className="flex-none max-[389px]:hidden rtl:-scale-x-100"
              aria-hidden="true"
            />
          ) : (
            // Only the narrowest do here: a game's name is shorter.
            <ChevronRight
              size={14}
              strokeWidth={2.5}
              className="flex-none max-[359px]:hidden rtl:rotate-180"
              aria-hidden="true"
            />
          )}
        </span>
        <span className="block text-ink-soft dark:text-paper/75 on-cobalt:text-white/90 on-navy:text-white/80">
          {line}
        </span>
        {elsewhere && <span className="sr-only">({elsewhere})</span>}
      </span>
    </>
  )
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onOpen} className={look}>
      {row}
    </a>
  ) : (
    <button type="button" onClick={onOpen} className={look}>
      {row}
    </button>
  )
}
