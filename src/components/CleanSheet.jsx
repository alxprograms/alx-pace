import { useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'

import { Ball, Glove, Grip, Keeper } from './CleanSheetArt'
import { useDialog } from '../hooks/useDialog'
import { useLang } from '../i18n/LanguageContext'
import {
  TO_FIND,
  flagsOf,
  recordOf,
  scoreOf,
  shareText,
  sheetDay,
  sheetFor,
  sheetNumber,
} from '../lib/cleanSheet'
import { LEVELS, address, practiceSheet } from '../lib/cleanSheetTables'
import { copyToClipboard } from '../lib/share'

const BAND = 'mx-auto w-full max-w-lg px-4 sm:px-5'
const PRIMARY =
  'inline-flex min-h-[48px] items-center justify-center rounded-xl bg-violet px-5 text-center text-sm font-semibold text-white transition-colors hover:bg-violet-700'
const SECONDARY =
  'inline-flex min-h-[48px] items-center justify-center rounded-xl border-2 border-violet px-5 text-center text-sm font-semibold text-violet transition-colors hover:bg-violet/10'

const same = (a, b) => Boolean(a && b) && a[0] === b[0] && a[1] === b[1]
/** Which mistake a cell belongs to, or -1 where nothing is wrong. */
const mistakeAt = (sheet, at) =>
  at ? sheet.mistakes.findIndex((m) => m.cells.some((cell) => same(cell, at))) : -1

/**
 * Clean Sheet, the daily puzzle: a small table with three mistakes in it. Tap a
 * cell, flag it, and read why it is wrong and how a spreadsheet would catch it.
 * Three misses end it.
 *
 * It looks the same in the light and dark themes: a floodlit pitch, on which
 * the table and the cards are white paper.
 *
 * `sheets` is every daily result saved on this device and `onFlag(n, flag)`
 * adds to one (see src/lib/cleanSheet.js). Practice tables are never saved.
 */
export default function CleanSheet({ today, sheets, onFlag, onClose }) {
  const { t: app } = useLang()
  const t = app.cleanSheet

  const overlay = useRef(null)
  const title = useRef(null)
  const table = useRef(null)
  const card = useRef(null)
  const ending = useRef(null)
  useDialog({ overlay, box: overlay, start: title, onDismiss: onClose })

  // The page behind keeps its place: a swipe past the end of a sheet shorter
  // than the screen would otherwise scroll it.
  useEffect(() => {
    const { style } = document.documentElement
    const before = style.overflow
    style.overflow = 'hidden'
    return () => {
      style.overflow = before
    }
  }, [])

  const [n, setN] = useState(() => sheetNumber(today))
  // A practice table being played: { seed, level, flags }. Null on a daily sheet.
  const [practice, setPractice] = useState(null)
  const [selected, setSelected] = useState(null)
  // What the last flag did, 1 or 0, while its cell is still the one selected.
  const [just, setJust] = useState(null)

  const { seed, level } = practice ?? {}
  const sheet = useMemo(
    () => (level ? practiceSheet(seed, level) : sheetFor(n)),
    [seed, level, n],
  )
  const flags = practice ? practice.flags : flagsOf(sheets, n)
  const score = scoreOf(flags)

  // Midnight brings the new day's sheet, but never in place of one that has
  // been touched: that stays, to be finished or read, and a button offers the
  // new one.
  const current = sheetNumber(today)
  const touched = Boolean(practice) || flags.length > 0 || selected !== null
  useEffect(() => {
    if (!touched) setN(current)
  }, [current, touched])

  const show = (next) => {
    setPractice(next)
    setN(current)
    setSelected(null)
    setJust(null)
    overlay.current.scrollTop = 0
    title.current.focus({ preventScroll: true })
  }
  // Always a different table from the one on screen.
  const practise = (nextLevel) => {
    let next
    do {
      next = Math.floor(Math.random() * 1e9)
    } while (practiceSheet(next, nextLevel).theme === sheet.theme)
    show({ seed: next, level: nextLevel, flags: [] })
  }

  const select = (at) => {
    setSelected(at)
    setJust(null)
  }
  const flag = () => {
    const hit = mistakeAt(sheet, selected) >= 0 ? 1 : 0
    const next = [...selected, hit]
    if (practice) setPractice({ ...practice, flags: [...flags, next] })
    else onFlag(n, next)
    setJust(hit)
  }

  /*
    The card under the goal says what to do next, so it is brought on screen
    whenever that changes. A flag takes its own button away, so focus goes back
    to the cell, or, once the game is over, on to the heading of the result.
  */
  useEffect(() => {
    if (!selected) return
    if (score.over) {
      if (just !== null) ending.current?.focus({ preventScroll: true })
      return
    }
    card.current.scrollIntoView({ block: 'nearest' })
    if (just !== null) table.current.querySelector('[tabindex="0"]').focus({ preventScroll: true })
  }, [selected, just, score.over])

  // The keeper winces for a moment after a miss.
  const [wince, setWince] = useState(false)
  useEffect(() => {
    if (just !== 0) return undefined
    setWince(true)
    const id = setTimeout(() => setWince(false), 1300)
    return () => {
      clearTimeout(id)
      setWince(false)
    }
  }, [just, flags.length])
  const mood =
    score.found >= TO_FIND ? 'happy' : score.missed >= TO_FIND || wince ? 'hurt' : 'watching'
  const look = selected
    ? [(selected[1] / (sheet.cols.length - 1)) * 2 - 1, selected[0] / (sheet.grid.length - 1)]
    : [0, 0]

  const meta = practice
    ? [t.practice, t.levels[level]]
    : [
        sheetDay(n).toLocaleDateString(app.locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        }),
        t.sheet(n),
        t.levels[sheet.level],
      ]
  const { name, note } = t.tables[sheet.theme]

  return (
    <div
      ref={overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="clean-sheet-title"
      className="on-navy fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-navy-950 text-white motion-safe:scroll-smooth"
    >
      <div className="pitch-sky relative isolate overflow-hidden pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="pitch-crowd absolute inset-x-0 bottom-0 -z-10 h-[46%]" aria-hidden="true" />
        <div className={BAND}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="clean-sheet-title"
                ref={title}
                tabIndex={-1}
                className="text-3xl font-bold leading-tight tracking-tight outline-none"
              >
                Clean Sheet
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
          <p className="mt-1 text-sm text-white/90">{t.intro}</p>
          {(practice || n !== current) && (
            <button
              type="button"
              onClick={() => show(null)}
              className="-mb-1.5 min-h-[44px] text-sm font-semibold text-lime underline underline-offset-4"
            >
              {t.today}
            </button>
          )}

          <div className="pitch-goal -mx-3 mt-2.5 rounded-t-lg px-3 pb-3 pt-2 sm:mx-0 sm:px-6">
            <Keeper mood={mood} look={look} className="mx-auto -mb-2 block h-[84px] w-[172px] overflow-hidden" />
            <div className="on-paper relative rounded-md bg-white text-ink shadow-xl">
              <Grip className="pointer-events-none absolute -top-3 left-1.5 z-10 h-[29px] w-11" />
              <Grip className="pointer-events-none absolute -top-3 right-1.5 z-10 h-[29px] w-11" />
              <p
                id="clean-sheet-name"
                className="flex min-h-[36px] items-center justify-center rounded-t-md bg-tint px-[54px] text-center text-[13px] font-semibold leading-tight"
              >
                {name}
              </p>
              <Table
                tableRef={table}
                sheet={sheet}
                flags={flags}
                over={score.over}
                selected={selected}
                onSelect={select}
              />
              <p className="text-balance rounded-b-md bg-navy-900/5 px-2 py-1 text-center text-xs text-ink-soft">
                {note}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="pitch-grass border-t-4 border-white pb-7 pt-3">
        <div className={BAND}>
          <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-[13px] font-semibold">
            <Tally Icon={Glove} count={score.found} fresh={just === 1} arrive="animate-glove-in">
              {t.found(score.found)}
            </Tally>
            <Tally Icon={Ball} count={score.missed} fresh={just === 0} arrive="animate-ball-in">
              {t.missed(score.missed)}
            </Tally>
          </div>

          <div
            ref={card}
            className="on-paper mt-2.5 scroll-my-3 rounded-2xl bg-white p-4 text-ink shadow-xl"
          >
            {score.over ? (
              <Result
                headingRef={ending}
                sheet={sheet}
                flags={flags}
                score={score}
                n={practice ? null : n}
                isToday={n === current}
                onAnother={() => practise(level)}
                onToday={() => show(null)}
              />
            ) : (
              <Turn
                sheet={sheet}
                flags={flags}
                missed={score.missed}
                selected={selected}
                just={just}
                onFlag={flag}
              />
            )}
          </div>
        </div>
      </div>

      <div className={`${BAND} space-y-8 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-8`}>
        <section>
          <h3 className="text-xl font-bold">{t.practiceTitle}</h3>
          <p className="mt-0.5 text-sm text-white/80">{t.practiceNote}</p>
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {LEVELS.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={level === l}
                onClick={() => practise(l)}
                className={`min-h-[48px] rounded-xl border-2 border-lime text-sm font-semibold transition-colors ${
                  level === l ? 'bg-lime text-navy-950' : 'text-lime hover:bg-lime/10'
                }`}
              >
                {t.levels[l]}
              </button>
            ))}
          </div>
        </section>
        <section>
          <h3 className="text-xl font-bold">{t.recordTitle}</h3>
          <p className="mt-0.5 text-sm text-white/80">{t.recordNote}</p>
          <dl className="mt-3 grid grid-cols-3 gap-2.5">
            {Object.entries(recordOf(sheets)).map(([key, value]) => (
              <div key={key} className="flex flex-col-reverse justify-end">
                <dt className="text-[13px] leading-snug text-white/80">{t.record[key]}</dt>
                <dd className="text-4xl font-bold leading-tight">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <p className="text-xs text-white/70">{t.foot}</p>
      </div>
    </div>
  )
}

/** Three gloves or three balls, as many filled as `count`, and the count in words. */
function Tally({ Icon, count, fresh, arrive, children }) {
  return (
    <p className="flex items-center gap-1.5 whitespace-nowrap">
      <span className="flex gap-0.5 text-white/75" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <Icon
            key={i}
            filled={i < count}
            className={`h-6 w-[22px] ${fresh && i === count - 1 ? arrive : ''}`}
          />
        ))}
      </span>
      {children}
    </p>
  )
}

const CELL_STATE = {
  hit: 'bg-lime font-semibold',
  near: 'bg-lime/40 font-semibold',
  lost: 'bg-amber/45 font-semibold',
  nearLost: 'bg-amber/15',
  miss: 'bg-navy-900/[0.07] text-ink-mute',
}

/*
  The table, laid out as a spreadsheet in every language: letters across,
  numbers down, text on the left of its cell and numbers on the right, which is
  the clue to half the mistakes. So it stays left to right in Arabic, and it is
  marked as the English it is in every language.

  One stop for Tab, and the arrow keys move from cell to cell, as they would in
  a spreadsheet; each cell tells a screen reader its address, header and value.
*/
function Table({ tableRef, sheet, flags, over, selected, onSelect }) {
  const t = useLang().t.cleanSheet
  const { cols, types, grid, mistakes } = sheet
  const caught = flags.filter(([, , hit]) => hit === 1).map((f) => mistakeAt(sheet, f))

  const stateOf = (at) => {
    const i = mistakeAt(sheet, at)
    if (i < 0) return flags.some((f) => same(f, at)) ? 'miss' : null
    const changed = mistakes[i].wrong.some((cell) => same(cell, at))
    if (caught.includes(i)) return changed ? 'hit' : 'near'
    return over ? (changed ? 'lost' : 'nearLost') : null
  }

  const move = (e, [r, c]) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key]
    if (!step) return
    e.preventDefault()
    const to = [
      Math.min(grid.length - 1, Math.max(0, r + step[0])),
      Math.min(cols.length - 1, Math.max(0, c + step[1])),
    ]
    onSelect(to)
    tableRef.current.querySelector(`[data-at="${to}"]`).focus({ preventScroll: true })
  }

  const reference = (on) =>
    `border border-navy-900/15 p-0 text-center text-xs ${
      on ? 'bg-cobalt/20 font-bold text-cobalt-600' : 'bg-navy-900/5 font-medium text-ink-soft'
    }`

  return (
    <table
      ref={tableRef}
      dir="ltr"
      lang="en"
      aria-labelledby="clean-sheet-name"
      className="w-full touch-manipulation border-collapse text-[15px] max-[374px]:text-sm"
    >
      <thead>
        <tr aria-hidden="true">
          <td className={`h-6 w-6 border-l-0 ${reference(false)}`} />
          {cols.map((_, c) => (
            <td key={c} className={`last:border-r-0 ${reference(selected?.[1] === c)}`}>
              {address(0, c)[0]}
            </td>
          ))}
        </tr>
        <tr>
          <th scope="col" className={`border-l-0 ${reference(false)}`}>
            1
          </th>
          {cols.map((head, c) => (
            <th
              key={head}
              scope="col"
              className={`h-[34px] whitespace-nowrap border border-navy-900/15 px-[7px] text-[13px] font-semibold last:border-r-0 max-[374px]:px-1 ${
                types[c] === 'text' ? 'text-left' : 'text-right'
              }`}
            >
              {head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {grid.map((row, r) => (
          <tr key={r}>
            <th scope="row" className={`border-l-0 ${reference(selected?.[0] === r)}`}>
              {r + 2}
            </th>
            {row.map(({ text, left }, c) => {
              const at = [r, c]
              const state = stateOf(at)
              const on = same(selected, at)
              return (
                <td
                  key={c}
                  className={`relative border border-navy-900/15 p-0 last:border-r-0 ${CELL_STATE[state] ?? 'font-medium'} ${
                    on ? 'z-[1] outline outline-[2.5px] -outline-offset-1 outline-cobalt' : ''
                  }`}
                >
                  <button
                    type="button"
                    data-at={String(at)}
                    tabIndex={(selected ? on : r + c === 0) ? 0 : -1}
                    aria-pressed={on}
                    aria-label={[
                      `${address(r, c)}, ${cols[c]}: ${text || t.empty}`,
                      text && left && types[c] !== 'text' && t.onTheLeft,
                      state && t.state[state],
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    onClick={() => onSelect(at)}
                    onKeyDown={(e) => move(e, at)}
                    className={`block h-11 w-full whitespace-nowrap px-[7px] min-[360px]:min-w-[44px] max-[374px]:px-1 ${
                      left ? 'text-left' : 'text-right'
                    }`}
                  >
                    {text}
                  </button>
                  {state === 'miss' && (
                    <Ball
                      className={`pointer-events-none absolute top-[3px] h-[13px] w-[13px] ${left ? 'right-[3px]' : 'left-[3px]'}`}
                    />
                  )}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Why a mistake is one, and what would catch it in a real spreadsheet. */
function Explanation({ theme, mistake: { kind, say, tip } }) {
  const t = useLang().t.cleanSheet
  return (
    <>
      <p className="mt-1 text-[15px]">{t.why[theme][kind](say)}</p>
      <p className="mt-2.5 rounded-lg bg-tint px-3 py-2 text-sm text-ink-soft">
        {tip.formula ? (
          <>
            <code dir="ltr" className="inline-block font-semibold text-cobalt-600 [overflow-wrap:anywhere]">
              {tip.formula}
            </code>{' '}
            {t.tips[tip.id]}. {t.gives(tip.gives)}
          </>
        ) : (
          t.tips[tip.id]
        )}
      </p>
    </>
  )
}

/** The card while the sheet is being played: the selected cell, or what flagging it showed. */
function Turn({ sheet, flags, missed, selected, just, onFlag }) {
  const t = useLang().t.cleanSheet
  const at = selected && address(...selected)
  const i = mistakeAt(sheet, selected)
  const caught = i >= 0 && flags.some((f) => mistakeAt(sheet, f) === i)
  const fine = flags.some((f) => same(f, selected)) && !caught

  return (
    <>
      {/* Read out as it changes: only what a flag showed, not every cell passed over. */}
      <div aria-live="polite">
        {caught ? (
          <>
            <h3 className="text-lg font-bold">{just === null ? t.already(at) : t.caught(at)}</h3>
            <Explanation theme={sheet.theme} mistake={sheet.mistakes[i]} />
          </>
        ) : fine ? (
          <>
            <h3 className="text-lg font-bold">{t.fine(at)}</h3>
            <p className="mt-1 text-[15px]">
              {just === null ? t.checked : missed === 1 ? t.firstMiss : t.secondMiss}
            </p>
          </>
        ) : null}
      </div>
      {!caught && !fine && (
        <div className="flex min-h-[56px] items-center justify-between gap-3.5">
          {selected ? (
            <p className="min-w-0">
              <bdi dir="ltr" className="block text-[13px] font-semibold text-cobalt-600">
                {at}, {sheet.cols[selected[1]]}
              </bdi>
              <Value text={sheet.grid[selected[0]][selected[1]].text} />
            </p>
          ) : (
            <p className="text-[15px]">{t.prompt}</p>
          )}
          <button
            type="button"
            disabled={!selected}
            onClick={onFlag}
            className={`${PRIMARY} flex-none whitespace-nowrap disabled:bg-navy-900/10 disabled:text-ink-mute`}
          >
            {selected ? t.flag(at) : t.flagIt}
          </button>
        </div>
      )}
    </>
  )
}

/** The selected cell's value, large, or "empty" in the learner's language. */
function Value({ text }) {
  const t = useLang().t.cleanSheet
  return text ? (
    <bdi dir="ltr" className="block text-[26px] font-semibold leading-tight">
      {text}
    </bdi>
  ) : (
    <span className="block text-[26px] font-medium leading-tight text-ink-mute">{t.empty}</span>
  )
}

/** The card once the sheet is over: the score, sharing it, and every mistake explained. */
function Result({ headingRef, sheet, flags, score, n, isToday, onAnother, onToday }) {
  const t = useLang().t.cleanSheet
  const text = n && shareText(n, flags, score.clean ? t.shareClean : t.shareScore(score.found, score.missed))
  const caught = flags.map((f) => mistakeAt(sheet, f))

  return (
    <>
      <h3 ref={headingRef} tabIndex={-1} className="text-lg font-bold outline-none">
        {score.clean ? t.endClean : score.found >= TO_FIND ? t.endAll(score.missed) : t.endOver(score.found)}
      </h3>
      {text ? (
        <>
          <Share text={text} />
          {isToday && <p className="mt-3 text-sm text-ink-soft">{t.tomorrow}</p>}
        </>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button type="button" onClick={onAnother} className={`${PRIMARY} flex-1`}>
            {t.another}
          </button>
          <button type="button" onClick={onToday} className={`${SECONDARY} flex-1`}>
            {t.today}
          </button>
        </div>
      )}
      <ol className="mt-4 space-y-3.5">
        {sheet.mistakes.map((mistake, i) => {
          const [first, second, more] = mistake.wrong
          return (
            <li key={i} className="border-t border-navy-900/15 pt-3">
              <h4 className="font-semibold">
                {more
                  ? t.row(first[0] + 2)
                  : second
                    ? t.both(address(...first), address(...second))
                    : address(...first)}{' '}
                <span className="font-medium text-ink-soft">
                  {caught.includes(i) ? t.wasFound : t.wasMissed}
                </span>
              </h4>
              <Explanation theme={sheet.theme} mistake={mistake} />
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** The day's result as it will be sent, and two ways to send it. */
function Share({ text }) {
  const t = useLang().t.cleanSheet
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
