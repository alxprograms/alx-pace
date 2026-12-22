import { Check } from 'lucide-react'

import { Glove } from './CleanSheetArt'
import { useLang } from '../i18n/LanguageContext'
import { flagsOf, scoreOf, sheetNumber } from '../lib/cleanSheet'

/**
 * The way in to the day's Clean Sheet, along the foot of the status card where
 * the quote of the day was. It says how today's sheet went once it is played.
 */
export default function CleanSheetRow({ today, sheets, onOpen }) {
  const t = useLang().t.cleanSheet
  const flags = flagsOf(sheets, sheetNumber(today))
  const { found, over, clean } = scoreOf(flags)
  const begun = flags.length > 0

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex min-h-[44px] w-full items-center gap-2.5 text-start"
    >
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-navy-900 text-white dark:bg-navy-700">
        {over ? (
          <Check size={18} strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <Glove className="h-[22px] w-5" />
        )}
      </span>
      <span className="min-w-0 flex-1 text-xs leading-[1.35]">
        <span className="block font-semibold">Clean Sheet</span>
        <span className="block text-ink-soft dark:text-paper/75">
          {clean ? t.doneClean : over ? t.done(found) : begun ? t.soFar(found) : t.invite}
        </span>
      </span>
      <span className="flex-none rounded-full border border-cobalt/40 px-3.5 py-1.5 text-xs font-semibold text-cobalt-600 transition-colors group-hover:bg-cobalt/10 dark:border-lime/40 dark:text-lime dark:group-hover:bg-lime/10">
        {over ? t.view : begun ? t.resume : t.play}
      </span>
    </button>
  )
}
