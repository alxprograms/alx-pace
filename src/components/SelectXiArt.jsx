/**
 * Select XI's drawings: shirts, the pitch they line up on, and the arrows of a
 * substitution. Hidden from screen readers, as the words beside them say the
 * same; the pitch takes a `label` where it is the only one to say it.
 */

const SHIRT = 'M11.2 2.6 3 6.6l2.7 6.9 3.3-1.2V28h14V12.3l3.3 1.2L29 6.6l-8.2-4C20 4.8 18.3 6 16 6s-4-1.2-4.8-3.4z'

/** Each look: the cloth, its edge, and whether the edge is dashed. */
const LOOKS = {
  in: ['#C4E878', '#020B33'],
  keeper: ['#fff', '#020B33'],
  // The pitch's own green, so its markings don't show through.
  open: ['#016b37', 'currentColor', true],
  picked: ['#0452F0', '#0452F0'],
  bench: ['none', 'currentColor'],
}

/** A shirt: `look` is one of LOOKS, with a number on its chest or a tick. */
export function Shirt({ look, number, tick, className, style }) {
  const [cloth, edge, dashed] = LOOKS[look]
  return (
    <svg viewBox="0 0 32 30" className={className} style={style} aria-hidden="true">
      <path
        d={SHIRT}
        fill={cloth}
        stroke={edge}
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeDasharray={dashed ? '3 2.4' : undefined}
      />
      {number && (
        <text x="16" y="21.5" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#020B33">
          {number}
        </text>
      )}
      {tick && (
        <path
          d="m11.5 17 3.2 3.2 6-6.4"
          fill="none"
          stroke={look === 'picked' ? '#fff' : '#020B33'}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

/** A substitution's two arrows, one on and one off: `plain` in one colour, faint once it has been used. */
export function Sub({ used, plain, className }) {
  const [on, off] = used || plain ? ['currentColor', 'currentColor'] : ['#C4E878', '#EAB308']
  return (
    <svg viewBox="0 0 22 22" className={`${className} ${used ? 'opacity-30' : ''}`} fill="none" aria-hidden="true">
      <g strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 18V5M3 8.5 7 4.2l4 4.3" stroke={on} />
        <path d="M15 4v13M11 13.5l4 4.3 4-4.3" stroke={off} />
      </g>
    </svg>
  )
}

/** How far up the pitch each line stands, from its own goal, in hundredths. */
const UP = [8, 34, 60, 86]
/** Where a line of two, three or four stands across it, and who pushes up a little. */
const ACROSS = { 1: [50], 2: [31, 69], 3: [21, 50, 79], 4: [14, 38, 62, 86] }
const PUSH = { 1: [0], 2: [0, 0], 3: [2, -3, 2], 4: [3, -1, -1, 3] }

const LINE = 'absolute border-white/45'

/**
 * The pitch, with the goalkeeper on and a place for each player to call up.
 *
 * Seen from the side it is a strip, attacking to the right. `tall`, it stands
 * up, and each player's name is under their shirt: `names` has a list for each
 * line, as long as the players called up in it.
 */
export function Pitch({ formation, names, line: current, tall, keeper, label }) {
  const at = (up, across) => (tall ? { bottom: `${up}%`, left: `${across}%` } : { left: `${up}%`, top: `${across}%` })
  let number = 1
  return (
    <div
      dir="ltr"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative mx-auto w-full max-w-lg text-white ${tall ? 'h-[348px]' : 'h-[104px]'}`}
    >
      {/* The markings: the edge, halfway, the circle and the two boxes. */}
      <div className={`${LINE} inset-1.5 border-2`}>
        <div className={`${LINE} ${tall ? 'inset-x-0 top-1/2 border-t-2' : 'inset-y-0 left-1/2 border-l-2'}`} />
        <div
          className={`${LINE} left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${tall ? 'h-20 w-20' : 'h-12 w-12'}`}
        />
        {[0, 1].map((end) => (
          <div
            key={end}
            className={`${LINE} border-2 ${
              tall
                ? `left-1/2 h-11 w-40 -translate-x-1/2 ${end ? 'top-0 border-t-0' : 'bottom-0 border-b-0'}`
                : `top-1/2 h-14 w-9 -translate-y-1/2 ${end ? 'right-0 border-r-0' : 'left-0 border-l-0'}`
            }`}
          />
        ))}
      </div>
      {[1, ...formation].map((places, line) =>
        ACROSS[places].map((across, i) => {
          const name = line === 0 ? keeper : names[line - 1][i]
          const look = line === 0 ? 'keeper' : name ? 'in' : 'open'
          number += line ? 1 : 0
          return (
            <span
              // A new key when the place is filled, so the shirt arrives.
              key={`${line}-${i}-${look}`}
              className={`absolute flex -translate-x-1/2 flex-col items-center ${tall ? 'translate-y-1/2' : '-translate-y-1/2'} ${
                look === 'open' ? (current === line - 1 ? 'text-lime' : 'text-white/70') : ''
              }`}
              style={at(UP[line] + (line ? PUSH[places][i] : tall ? 2 : 0), across)}
            >
              <Shirt
                look={look}
                number={tall && look !== 'open' ? number : undefined}
                className={`${tall ? 'h-[38px] w-[41px]' : 'h-[22px] w-6'} drop-shadow ${look === 'in' ? 'animate-glove-in' : ''}`}
                style={tall && look === 'in' ? { animationDelay: `${number * 60}ms`, animationFillMode: 'backwards' } : undefined}
              />
              {tall && (
                <span
                  className={`-mt-0.5 whitespace-nowrap rounded px-1.5 text-[13px] font-semibold leading-5 ${name ? 'bg-navy-950/80 text-white' : ''}`}
                >
                  {name ?? '\u00a0'}
                </span>
              )}
            </span>
          )
        }),
      )}
    </div>
  )
}
