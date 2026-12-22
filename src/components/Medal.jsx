import { useId } from 'react'
import Burst from './Burst'

/** Twelve beams from the middle, every other one shorter. */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const reach = i % 2 ? 70 : 96
  const at = (turn) => {
    const angle = ((i * 30 + turn) * Math.PI) / 180
    return `${(reach * Math.sin(angle)).toFixed(1)} ${(-reach * Math.cos(angle)).toFixed(1)}`
  }
  return `M0 0 ${at(-6)} ${at(6)}z`
}).join('')

/**
 * The medal for a finished module, hung on its ribbon from the top edge of the
 * card it is in: "DA-2" on it, or a star alone for the whole programme.
 *
 * It drops in once and lands hard: the card jolts, beams of light turn behind
 * it, confetti flies and it swings to rest, all over in about two seconds. With
 * reduced motion it is simply there (index.css). Drawn here: nothing to
 * download. The card's title already says what was finished, so a screen reader
 * skips it.
 */
export default function Medal({ code, className = '' }) {
  const id = useId()
  return (
    <div className={`medal ${className}`} aria-hidden="true">
      {/* Behind the card's words too: it is an isolate, and these are below zero in it. */}
      <svg viewBox="-96 -96 192 192" className="medal-rays">
        <path d={RAYS} />
      </svg>
      <i className="medal-ring" />
      <Burst kind="module" />
      <div className="medal-cut">
        <svg viewBox="0 0 88 118" className="medal-drop h-full w-full overflow-visible">
          <defs>
            <linearGradient id={`${id}face`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#E4F6BC" />
              <stop offset="1" stopColor="#B3DA5F" />
            </linearGradient>
            <clipPath id={`${id}disc`}>
              <circle cx="44" cy="83" r="29" />
            </clipPath>
          </defs>
          {/* The ribbon, longer than the card shows: the far strap in shade, the near one over it. */}
          <path d="M90.7-80 73.2-80 35.5 52H53z" fill="#0A2F9E" />
          <path d="M84-80h-4L42.3 52h4z" fill="#8FB84A" />
          <path d="M-2.7-80h17.5L52.5 52H35z" fill="#0452F0" />
          <path d="M4-80h4L45.7 52h-4z" fill="#C4E878" />
          <rect x="33" y="45" width="22" height="9" rx="3.5" fill="#86AF38" />
          <rect x="35" y="46.5" width="18" height="2" rx="1" fill="#DAF2A7" />
          {/* The disc: its shadow, a milled edge, the face, and what is struck on it. */}
          <circle cx="46.5" cy="86" r="31" fill="#03134F" opacity=".16" />
          <circle cx="44" cy="83" r="29.5" fill="#86AF38" />
          <circle cx="44" cy="83" r="29.5" fill="none" stroke="#86AF38" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="0 6.178" />
          <circle cx="44" cy="83" r="27.5" fill={`url(#${id}face)`} />
          <circle cx="44" cy="83" r="22.5" fill="#CDEB88" stroke="#93BE43" strokeWidth="1.5" />
          <path d="M20.5 74a25 25 0 0 1 17-15" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".9" />
          {code ? (
            <>
              <path d={star(44, 73, 5)} fill="#03134F" />
              <text x="44" y="93" textAnchor="middle" fontSize={code.length > 4 ? 11.5 : 13.5} fontWeight="700" letterSpacing="-.3" fill="#03134F" direction="ltr">
                {code}
              </text>
            </>
          ) : (
            <path d={star(44, 84, 14)} fill="#03134F" />
          )}
          <g clipPath={`url(#${id}disc)`}>
            <path className="medal-shine" d="M-8 50h14L-8 116h-14z" fill="#fff" />
          </g>
        </svg>
      </div>
    </div>
  )
}

/** A five-pointed star, point up, as a path. */
function star(cx, cy, r) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const reach = i % 2 ? r * 0.44 : r
    const angle = (Math.PI * i) / 5
    return `${(cx + reach * Math.sin(angle)).toFixed(2)} ${(cy - reach * Math.cos(angle)).toFixed(2)}`
  })
  return `M${points.join('L')}z`
}
