import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, HelpCircle, X } from 'lucide-react'

import { BAND, Head, PlayOn, Practice, Record, Share } from './GameParts'
import { Pitch, Shirt, Sub } from './SelectXiArt'
import { useDialog } from '../hooks/useDialog'
import { useStillPage } from '../hooks/useStillPage'
import { useLang } from '../i18n/LanguageContext'
import {
  SUBS,
  callsOf,
  piecesOf,
  progressOf,
  recordOf,
  setOf,
  shareText,
  sizeOf,
  teamDay,
  teamFor,
  teamNumber,
} from '../lib/selectXi'
import { LEVELS, LINES, practiceTeam, sqlOf, why } from '../lib/selectXiQueries'

/** What is on screen after the last query: the team. */
const RESULT = LINES.length
/** How soon after a call, in ms, a tap is still the second half of a double tap. */
const DOUBLE_TAP = 400

/**
 * Select XI, the daily SQL game: the learner is the database. Each of three
 * queries fills one line of a football team, by calling up the players it
 * returns. Three wrong calls end it.
 *
 * It looks the same in the light and dark themes: a pitch at night, on which
 * the tables are white paper.
 *
 * `teams` is every daily team saved on this device and `onCall(n, call)` adds
 * to one (see src/lib/selectXi.js). Practice is never saved.
 */
export default function SelectXi({ today, teams, onCall, onClose }) {
  const { t: app } = useLang()
  const t = app.selectXi

  const overlay = useRef(null)
  const title = useRef(null)
  const heading = useRef(null)
  useDialog({ overlay, box: overlay, start: title, onDismiss: onClose })
  useStillPage()

  const current = teamNumber(today)
  const [n, setN] = useState(current)
  // A practice match being played: { seed, level, calls }. Null for a daily team.
  const [practice, setPractice] = useState(null)

  const { seed, level } = practice ?? {}
  const team = useMemo(() => (level ? practiceTeam(seed, level) : teamFor(n)), [seed, level, n])
  const calls = practice ? practice.calls : callsOf(teams, n)
  const progress = progressOf(calls, team.formation)
  const { rounds, round, subs, over } = progress

  // The query on screen, or RESULT; and the rows ticked in it, as bits.
  const [at, setAt] = useState(over ? RESULT : round)
  const [picked, setPicked] = useState(0)

  // Midnight brings the new day's team, but never in place of one that has been
  // touched: that stays, to be finished or read, and a button offers the new one.
  const touched = Boolean(practice) || calls.length > 0 || picked !== 0
  useEffect(() => {
    if (!touched) setN(current)
  }, [current, touched])

  const show = (next) => {
    const daily = progressOf(callsOf(teams, current), teamFor(current).formation)
    setPractice(next)
    setN(current)
    setAt(next ? 0 : daily.over ? RESULT : daily.round)
    setPicked(0)
    overlay.current.scrollTop = 0
    title.current.focus({ preventScroll: true })
  }
  const practise = (nextLevel) => show({ seed: Math.floor(Math.random() * 1e9), level: nextLevel, calls: [] })

  // Moving on puts the next heading at the top of the screen, and focus on it.
  const moved = useRef(false)
  const go = (to) => {
    moved.current = true
    setAt(to)
    setPicked(0)
  }
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    if (at === RESULT) overlay.current.scrollTop = 0
    else heading.current.scrollIntoView({ block: 'start' })
    heading.current.focus({ preventScroll: true })
  }, [at])

  const calledAt = useRef(-Infinity)
  const call = () => {
    const next = [picked, picked & ~setOf(team.rounds[at].answer)]
    if (practice) setPractice({ ...practice, calls: [...calls, next] })
    else onCall(n, next)
    setPicked(0)
    calledAt.current = performance.now()
  }
  // The button that moves on takes the place of the one that made the call, so
  // the second tap of a double tap would sweep the lesson away unread.
  const onward = () => {
    if (performance.now() - calledAt.current > DOUBLE_TAP) go(over ? RESULT : at + 1)
  }

  const names = team.rounds.map(({ squad }, i) =>
    squad.rows.filter((_, row) => rounds[i].found & (1 << row)).map(({ name }) => name),
  )
  const meta = practice
    ? [app.games.practice, app.games.levels[level]]
    : [
        teamDay(n).toLocaleDateString(app.locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          timeZone: 'UTC',
        }),
        t.team(n),
        app.games.levels[team.level],
      ]

  return (
    <div
      ref={overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="select-xi-title"
      // The padding keeps a row reached by keyboard clear of the bar at the foot.
      className="on-navy fixed inset-0 z-50 touch-manipulation scroll-pb-28 overflow-y-auto overscroll-contain bg-navy-950 text-white motion-safe:scroll-smooth"
    >
      <div className="pitch-sky relative isolate overflow-hidden pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="pitch-crowd absolute inset-x-0 bottom-0 -z-10 h-8" aria-hidden="true" />
        <div className={`${BAND} pb-9`}>
          <Head
            id="select-xi-title"
            name="Select XI"
            titleRef={title}
            meta={meta}
            intro={t.intro}
            onClose={onClose}
            today={(practice || n !== current) && { label: t.today, onClick: () => show(null) }}
          />
        </div>
      </div>

      <div className="pitch-grass border-y-4 border-white">
        <Pitch
          formation={team.formation}
          names={names}
          line={over ? undefined : at}
          tall={at === RESULT}
          keeper={t.keeper}
          label={at === RESULT ? t.yourTeam([t.keeper, ...names.flat()].join(', ')) : t.calledUp(progress.called)}
        />
      </div>

      {at === RESULT ? (
        <div className={`${BAND} pt-4`}>
          <Result
            headingRef={heading}
            team={team}
            progress={progress}
            n={practice ? null : n}
            isToday={n === current}
            onLook={go}
            onAnother={() => practise(level)}
            onToday={() => show(null)}
          />
        </div>
      ) : (
        <Round
          // Every query starts afresh: nothing ticked, no word looked up.
          key={`${practice ? seed : n}-${at}`}
          headingRef={heading}
          at={at}
          game={team.rounds[at]}
          score={rounds[at]}
          open={!over && at === round}
          over={over}
          subs={subs}
          last={calls.at(-1)}
          picked={picked}
          onPick={(row) => setPicked((rows) => rows ^ (1 << row))}
          onCall={call}
          onNext={onward}
        />
      )}

      <div className={`${BAND} space-y-8 pb-[calc(env(safe-area-inset-bottom)+2rem)] pt-8`}>
        <Practice
          title={t.practiceTitle}
          note={t.practiceNote}
          levels={LEVELS}
          level={level}
          onPractise={practise}
        />
        <Record totals={recordOf(teams)} labels={t.record} />
        <p className="text-[13px] text-white/70">{t.foot}</p>
      </div>
    </div>
  )
}

/** Words with SQL in them: what is between `backticks` is set as code. */
function Rich({ children, code = '' }) {
  return children.split('`').map((part, i) =>
    i % 2 ? (
      <code key={i} dir="ltr" lang="en" className={`whitespace-nowrap font-mono text-[max(13px,0.94em)] font-semibold ${code}`}>
        {part}
      </code>
    ) : (
      part
    ),
  )
}

/** One query and its squad, and the bar that calls players up. */
function Round({ headingRef, at, game, score, open, over, subs, last, picked, onPick, onCall, onNext }) {
  const t = useLang().t.selectXi
  const [checks, setChecks] = useState(false)
  const { line, squad, query, answer } = game

  /** in: called up. out: picked, and not returned. missed: returned, and never picked. */
  const stateOf = (row) => {
    const bit = 1 << row
    if (score.found & bit) return 'in'
    if (score.wrong & bit) return 'out'
    if (open) return 'open'
    return answer.includes(row) ? 'missed' : 'rest'
  }

  return (
    <section>
      <div className={`${BAND} pt-3`}>
        <Query headingRef={headingRef} at={at} game={game} />
        {squad.clubs && <Clubs clubs={squad.clubs} />}
        <Squad
          line={line}
          squad={squad}
          stateOf={stateOf}
          picked={picked}
          onPick={onPick}
          checksOf={(row) => (checks || ['out', 'missed'].includes(stateOf(row)) ? why(query, squad, row).steps : null)}
        />
        {!open && (
          <button
            type="button"
            aria-pressed={checks}
            onClick={() => setChecks(!checks)}
            className="min-h-[44px] text-start text-sm font-semibold text-lime underline underline-offset-4"
          >
            {checks ? t.hideChecks : t.showChecks}
          </button>
        )}
      </div>
      <Bar
        at={at}
        game={game}
        score={score}
        open={open}
        over={over}
        subs={subs}
        last={last}
        picked={sizeOf(picked)}
        onCall={onCall}
        onNext={onNext}
      />
    </section>
  )
}

/** The query, its keywords ready to be tapped for what they do. */
function Query({ headingRef, at, game: { line, query, answer } }) {
  const t = useLang().t.selectXi
  const [word, setWord] = useState(null)
  return (
    <div className="rounded-t-2xl border border-b-0 border-white/20 bg-navy-900 px-3.5 pb-2.5 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 ref={headingRef} tabIndex={-1} className="scroll-mt-6 text-lg font-bold leading-tight outline-none">
          {t.lines[line]}
        </h3>
        <p className="text-[13px] font-medium text-white/80">
          {t.query(at + 1)} · {t.returns(answer.length)}
        </p>
      </div>
      <pre dir="ltr" lang="en" className="mt-2 whitespace-pre-wrap font-mono text-[15px] leading-[1.65] max-[374px]:text-sm">
        {sqlOf(query).map((text, i) => {
          const code = text.trimStart()
          // What doesn't fit goes on below, a little further in than its line.
          const indent = text.length - code.length
          return (
            <span key={i} className="block" style={{ paddingLeft: `${indent + 4}ch`, textIndent: '-4ch' }}>
              {piecesOf(code).map(({ text: piece, word: key, value }, j) =>
                key ? (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={word === key}
                    onClick={() => setWord(word === key ? null : key)}
                    className={`rounded-sm font-bold underline decoration-dotted underline-offset-4 [text-indent:0] ${
                      word === key ? 'bg-lime text-navy-950 decoration-transparent' : 'text-lime decoration-lime/60'
                    }`}
                  >
                    {piece}
                  </button>
                ) : (
                  <span key={j} className={value ? 'text-[#FFD66B]' : undefined}>
                    {piece}
                  </span>
                ),
              )}
            </span>
          )
        })}
      </pre>
      <p role="status" className="mt-1.5 flex items-start gap-1.5 text-[13px] leading-5 text-white/85">
        <HelpCircle size={16} className="mt-0.5 flex-none text-white/70" aria-hidden="true" />
        <span>
          <Rich code="text-lime">{word ? t.words[word] : t.hint}</Rich>
        </span>
      </p>
    </div>
  )
}

const HEAD = 'whitespace-nowrap py-1 font-mono text-[13px] font-semibold text-ink-soft'
const PAD = 'px-2 max-[374px]:px-1'
/** The last column is words after numbers, so it stands a little apart from them. */
const LAST = 'last:pl-5 last:pr-3 max-[374px]:last:pl-3'
const NAME = 'bg-tint px-3 py-1 text-left font-mono text-[13px] font-semibold text-cobalt-600'
const cell = (value) => (value === null ? <span className="text-[13px] font-medium text-ink-mute">NULL</span> : value)

/** The second table of a query that joins two. */
function Clubs({ clubs }) {
  return (
    <table dir="ltr" lang="en" className="w-full border-b-4 border-navy-950 bg-white text-ink">
      <caption className={NAME}>clubs</caption>
      <thead>
        <tr className="border-b border-navy-900/15">
          <th scope="col" className={`${HEAD} w-1/2 pl-3 text-left`}>club</th>
          <th scope="col" className={`${HEAD} px-2 text-left`}>country</th>
        </tr>
      </thead>
      <tbody className="text-[15px] font-medium leading-7">
        {clubs.map(({ club, country }) => (
          <tr key={club} className="border-b border-navy-900/10 last:border-0">
            <td className="pl-3">{club}</td>
            <td className="px-2">{country}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const ROW = {
  open: 'cursor-pointer hover:bg-tint',
  picked: 'cursor-pointer bg-cobalt/10',
  in: 'bg-lime',
  missed: 'bg-amber/40',
  out: 'bg-navy-900/[0.06] text-ink-mute',
  rest: '',
}

/**
 * The squad: a real table with a checkbox in each row, which the whole row
 * works, so a thumb has all of it to hit. Names, columns and SQL are English
 * and left to right in every language.
 */
function Squad({ line, squad: { cols, rows }, stateOf, picked, onPick, checksOf }) {
  const { lang, t: app } = useLang()
  const t = app.selectXi
  const number = (col) => rows.some((row) => typeof row[col] === 'number')
  return (
    <div className="on-paper overflow-hidden rounded-b-2xl bg-white text-ink">
      <table dir="ltr" lang="en" className="w-full border-collapse text-[15px] max-[374px]:text-sm">
        <caption className={NAME}>{line}</caption>
        <thead>
          <tr className="border-b border-navy-900/15">
            <td className="w-11" />
            {cols.map((col) => (
              <th key={col} scope="col" className={`${HEAD} ${PAD} ${LAST} ${number(col) ? 'text-right' : 'text-left'}`}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const state = stateOf(i)
            const ticked = Boolean(picked & (1 << i))
            const steps = checksOf(i)
            return (
              <Fragment key={row.name}>
                <tr
                  onClick={state === 'open' ? () => onPick(i) : undefined}
                  className={`${ROW[ticked ? 'picked' : state]} ${steps ? '' : 'border-b border-navy-900/10 last:border-0'}`}
                >
                  <td className="p-0">
                    <div className="relative flex h-11 items-center justify-center">
                      {/* A click here goes up to the row, which does the ticking once. */}
                      <input
                        type="checkbox"
                        id={`select-xi-row-${i}`}
                        checked={ticked || state === 'in'}
                        disabled={state !== 'open'}
                        onChange={() => {}}
                        aria-labelledby={`select-xi-name-${i}`}
                        className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
                      />
                      <Shirt
                        look={ticked ? 'picked' : state === 'in' ? 'in' : 'bench'}
                        tick={ticked || state === 'in'}
                        className={`pointer-events-none h-[25px] w-[27px] rounded peer-focus-visible:outline peer-focus-visible:outline-[2.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalt ${
                          state === 'open' ? 'text-ink-mute' : 'text-ink-mute/50'
                        }`}
                      />
                    </div>
                  </td>
                  {cols.map((col, c) =>
                    c === 0 ? (
                      <th
                        key={col}
                        id={`select-xi-name-${i}`}
                        scope="row"
                        className={`text-left font-semibold ${PAD}`}
                      >
                        <span className={state === 'out' ? 'line-through' : undefined}>{row.name}</span>
                        {t.state[state] && <span lang={lang} className="sr-only">, {t.state[state]}</span>}
                      </th>
                    ) : (
                      <td
                        key={col}
                        className={`font-medium ${PAD} ${LAST} ${number(col) ? 'text-right tabular-nums' : 'text-left'}`}
                      >
                        {cell(row[col])}
                      </td>
                    ),
                  )}
                </tr>
                {steps && (
                  <tr className={`${ROW[state]} border-b border-navy-900/10 text-ink last:border-0`}>
                    <td />
                    <td colSpan={cols.length} className={`pb-2 ${PAD}`}>
                      <Checks steps={steps} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Each test a row went through, with its own values in it, and how it came out. */
function Checks({ steps }) {
  const { lang, t: app } = useLang()
  const t = app.selectXi
  const words = ({ sql, place, by, skipped, is, club, country }) => {
    if (sql) return `\`${sql}\` ${t.truth[is]}`
    if (place) {
      const at = t.place(place, by)
      return skipped ? t.skipped(at) : is ? at : t.pastLimit(at)
    }
    const value = club === null ? 'NULL' : `'${club}'`
    return country ? t.inClubs(value, country) : t.notInClubs(value)
  }
  return (
    // In the learner's language, inside a table that is in English.
    <ul dir={app.dir} lang={lang} className="flex w-fit flex-col gap-y-0.5 text-[13px] leading-5">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-1.5">
          {step.is === true ? (
            <Check size={16} strokeWidth={3} className="mt-0.5 flex-none text-alxgreen-700" aria-hidden="true" />
          ) : step.is === undefined ? (
            <span className="w-4 flex-none" />
          ) : (
            <X size={16} strokeWidth={3} className="mt-0.5 flex-none text-amber-700" aria-hidden="true" />
          )}
          <span className="font-medium">
            <Rich>{words(step)}</Rich>
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * The bar at the foot of the screen, always in reach of a thumb: it says how
 * many to pick, what a call came to and, once a line is filled, what the query
 * was teaching.
 */
function Bar({ at, game, score, open, over, subs, last, picked, onCall, onNext }) {
  const t = useLang().t.selectXi
  const { line, kind, say } = game
  const left = score.places - sizeOf(score.found)
  const full = left === 0
  // After a wrong call, until something is ticked again.
  const again = open && score.subs > 0 && picked === 0
  const ready = picked === left
  // The bar is navy while players are picked, and lights up with what they came to.
  const lit = !open || again
  const tone = !lit ? 'bg-navy-800 text-white' : `${full ? 'bg-lime' : 'bg-[#FFE08A]'} text-navy-950`
  const lesson = !open && (
    <>
      <h4 className="text-lg font-bold leading-tight">
        {full ? t.set[line] : score.subs && over && subs === SUBS ? t.outOfSubs : t.lines[line]}
      </h4>
      <p className="mt-1 text-[15px] leading-snug">
        <Rich>{t.lessons[kind](say)}</Rich>
      </p>
    </>
  )

  return (
    <div className={`sticky bottom-0 z-10 mt-2 border-t border-white/20 shadow-[0_-8px_24px_rgba(2,11,51,0.45)] ${tone}`}>
      <div className={`${BAND} pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3`}>
        <div role="status">
          {lesson}
          {again && (
            <p className="mb-2 text-[15px] leading-snug">
              <strong className="font-bold">{t.notQuite}.</strong>{' '}
              {t.rightOf(sizeOf(last[0] & ~last[1]), sizeOf(last[0]))} {t.usedSub}
            </p>
          )}
        </div>
        <div className={`flex items-center gap-3 ${open ? 'justify-between' : 'mt-3'}`}>
          {open && (
            <p className="flex-none whitespace-nowrap text-[13px] font-semibold leading-tight">
              <span className="flex gap-0.5" aria-hidden="true">
                {Array.from({ length: SUBS }, (_, i) => (
                  <Sub key={i} used={i >= SUBS - subs} plain={again} className="h-6 w-6" />
                ))}
              </span>
              {t.subsLeft(SUBS - subs)}
            </p>
          )}
          <button
            type="button"
            aria-disabled={open && !ready}
            onClick={open ? (ready ? onCall : undefined) : onNext}
            className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-1 rounded-xl px-4 text-[15px] font-semibold leading-tight transition-colors ${
              open ? 'max-w-[240px]' : ''
            } ${
              open && !ready
                ? lit
                  ? 'bg-navy-950/10 text-navy-950/80'
                  : 'bg-white/10 text-white/85'
                : lit
                  ? 'bg-navy-900 text-white hover:bg-navy-800'
                  : 'bg-lime text-navy-950 hover:bg-lime-300'
            }`}
          >
            {open
              ? ready
                ? t.call(left)
                : picked > left
                  ? t.untick(picked - left)
                  : picked || score.found
                    ? t.more(left - picked)
                    : t.pick(left)
              : over
                ? t.seeTeam
                : t.next[LINES[at + 1]]}
            {!open && <ChevronRight size={20} className="rtl:rotate-180" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </div>
  )
}

/** The team once it is picked: the score, sharing it, and what each query did. */
function Result({ headingRef, team, progress, n, isToday, onLook, onAnother, onToday }) {
  const t = useLang().t.selectXi
  const { rounds, subs, full, called } = progress
  const text =
    n && shareText(n, rounds, full ? (subs ? t.shareFull(subs) : t.shareClean) : t.shareShort(called))
  return (
    <div className="on-paper rounded-2xl bg-white p-4 text-ink shadow-xl">
      <h3 ref={headingRef} tabIndex={-1} className="text-xl font-bold leading-tight outline-none">
        {full ? (subs ? t.endFull(subs) : t.endClean) : t.endShort(called)}
      </h3>
      {text ? (
        <>
          <Share text={text} />
          {isToday && <p className="mt-3 text-sm text-ink-soft">{t.tomorrow}</p>}
        </>
      ) : (
        <PlayOn another={t.another} today={t.today} onAnother={onAnother} onToday={onToday} />
      )}
      <h4 className="mt-5 text-lg font-bold">{text ? t.lookBack : t.lookBackPractice}</h4>
      <ol className="mt-1">
        {team.rounds.map(({ line, kind, say }, i) => (
          <li key={line} className="border-t border-navy-900/15 pb-1 pt-3 first:border-0 first:pt-1.5">
            <h5 className="font-semibold">
              {t.lines[line]}{' '}
              <span className="font-medium text-ink-soft">
                {t.ofPlaces(sizeOf(rounds[i].found), rounds[i].places)}
              </span>
            </h5>
            <p className="mt-0.5 text-[15px] leading-snug">
              <Rich>{t.lessons[kind](say)}</Rich>
            </p>
            <button
              type="button"
              onClick={() => onLook(i)}
              className="inline-flex min-h-[44px] items-center gap-0.5 text-sm font-semibold text-violet hover:underline"
            >
              {t.seeQuery}
              <span className="sr-only">, {t.lines[line]}</span>
              <ChevronRight size={18} className="rtl:rotate-180" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
