import { useRef, useState } from 'react'
import { X } from 'lucide-react'

import { useLang } from '../i18n/LanguageContext'
import { copyToClipboard } from '../lib/share'

/*
  What Clean Sheet and Select XI have in common around the game itself. The
  words they share are `t.games` (src/i18n/gameStrings.js); a game passes in
  the ones that are its own.
*/

/** The width both games keep to. */
export const BAND = 'mx-auto w-full max-w-lg px-4 sm:px-5'
export const PRIMARY =
  'inline-flex min-h-[48px] items-center justify-center rounded-xl bg-violet px-5 text-center text-sm font-semibold text-white transition-colors hover:bg-violet-700'
export const SECONDARY =
  'inline-flex min-h-[48px] items-center justify-center rounded-xl border-2 border-violet px-5 text-center text-sm font-semibold text-violet transition-colors hover:bg-violet/10'

/**
 * The top of a game: its name, the day's `meta` line, and the way out. `today`
 * is the button back to the day's own game, while another one is on screen.
 */
export function Head({ id, name, titleRef, meta, intro, onClose, today }) {
  const t = useLang().t.games
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id={id}
            ref={titleRef}
            tabIndex={-1}
            className="text-3xl font-bold leading-tight tracking-tight outline-none"
          >
            {name}
          </h2>
          <p className="text-[13px] font-medium text-white/80 first-letter:uppercase">
            {meta.join(' · ')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="tap-target -me-2 -mt-1 flex flex-none items-center justify-center rounded-full text-white/80 transition-colors hover:text-white"
        >
          <X size={24} aria-hidden="true" />
        </button>
      </div>
      <p className="mt-1 text-sm text-white/90">{intro}</p>
      {today && (
        <button
          type="button"
          onClick={today.onClick}
          className="-mb-1.5 min-h-[44px] text-sm font-semibold text-lime underline underline-offset-4"
        >
          {today.label}
        </button>
      )}
    </>
  )
}

/** The day's result as it will be sent, and two ways to send it. */
export function Share({ text }) {
  const t = useLang().t.games
  const shown = useRef(null)
  const [copied, setCopied] = useState(null)
  const copy = async () => {
    const done = await copyToClipboard(text)
    if (!done) window.getSelection()?.selectAllChildren(shown.current)
    setCopied(done)
  }
  return (
    <>
      {/* Each line takes its own direction, as it does in the chat it is sent to. */}
      <p
        ref={shown}
        className="mt-2.5 select-all whitespace-pre-wrap break-words rounded-lg bg-navy-900 px-3.5 py-2.5 text-sm font-medium text-white [unicode-bidi:plaintext]"
      >
        {text}
      </p>
      <div className="mt-3 flex flex-wrap gap-2.5">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${PRIMARY} flex-1 whitespace-nowrap`}
        >
          {t.whatsApp}
        </a>
        <button type="button" onClick={() => void copy()} className={`${SECONDARY} flex-1 whitespace-nowrap`}>
          <span role="status">{copied === null ? t.copy : copied ? t.copied : t.copyByHand}</span>
        </button>
      </div>
    </>
  )
}

/** What a practice game ends with, having nothing to share: one more, or the day's own. */
export function PlayOn({ another, today, onAnother, onToday }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2.5">
      <button type="button" onClick={onAnother} className={`${PRIMARY} flex-1`}>
        {another}
      </button>
      <button type="button" onClick={onToday} className={`${SECONDARY} flex-1`}>
        {today}
      </button>
    </div>
  )
}

/** Practice at each of the `levels`. `level` is the one being played, if any. */
export function Practice({ title, note, levels, level, onPractise }) {
  const t = useLang().t.games
  return (
    <section>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="mt-0.5 text-sm text-white/80">{note}</p>
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {levels.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={level === l}
            onClick={() => onPractise(l)}
            className={`min-h-[48px] rounded-xl border-2 border-lime text-sm font-semibold transition-colors ${
              level === l ? 'bg-lime text-navy-950' : 'text-lime hover:bg-lime/10'
            }`}
          >
            {t.levels[l]}
          </button>
        ))}
      </div>
    </section>
  )
}

/** Every finished daily game added up: a number for each of `labels`. */
export function Record({ totals, labels }) {
  const t = useLang().t.games
  return (
    <section>
      <h3 className="text-xl font-bold">{t.recordTitle}</h3>
      <p className="mt-0.5 text-sm text-white/80">{t.recordNote}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2.5">
        {Object.entries(totals).map(([key, value]) => (
          <div key={key} className="flex flex-col-reverse justify-end">
            <dt className="text-[13px] leading-snug text-white/80">{labels[key]}</dt>
            <dd className="text-4xl font-bold leading-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
