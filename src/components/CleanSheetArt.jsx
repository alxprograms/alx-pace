/**
 * Clean Sheet's drawings. Inline and hidden from screen readers: each one shows
 * something the words beside it already say.
 */

const GLOVE =
  'M8 17V8a2.5 2.5 0 0 1 5 0V5a2.5 2.5 0 0 1 5 0v1a2.5 2.5 0 0 1 5 0v3a2.3 2.3 0 0 1 4.6 0v11c0 5-3 8-8 8h-4c-3 0-5-1.4-6.6-4l-4.4-6.4A2.3 2.3 0 0 1 8 14.7z'

/** A goalkeeper's glove: filled for a mistake found, an outline for one still to find. */
export function Glove({ filled = true, className }) {
  return (
    <svg
      viewBox="0 0 32 36"
      className={className}
      fill={filled ? '#C4E878' : 'none'}
      stroke={filled ? '#020B33' : 'currentColor'}
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <path d={GLOVE} />
      <path d="M13 8v7M18 7v8M23 9v7" />
      <rect x="10.5" y="30" width="14" height="4.6" rx="1.6" />
    </svg>
  )
}

/** A football for a miss, a dashed ring where the next one would go. */
export function Ball({ filled = true, className }) {
  if (!filled) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10.2" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3.2 3.2" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.8" fill="#fff" stroke="#020B33" />
      <path
        d="M12 7.4l4.3 3.1-1.6 5.1H9.3l-1.6-5.1zM9.3 1.6 12 3.6l2.7-2zM22.5 9.4l-2.8.3-.9-3.5zM1.5 9.4l2.8.3.9-3.5zM17 21.3l-.4-3 3.4-.7zM7 21.3l.4-3-3.4-.7z"
        fill="#020B33"
      />
      <path
        d="M12 7.4V3.6M16.3 10.5l3.4-1M14.7 15.6l2 2.7M9.3 15.6l-2 2.7M7.7 10.5l-3.4-1"
        stroke="#020B33"
        strokeWidth="1.2"
        fill="none"
      />
    </svg>
  )
}

/** Four gloved fingers over the top edge of the sheet. */
export function Grip({ className }) {
  return (
    <svg viewBox="0 0 46 30" className={className} aria-hidden="true">
      <g fill="#C4E878">
        <rect y="4" width="11" height="24" rx="5.5" />
        <rect x="11.5" y="1" width="11" height="28" rx="5.5" />
        <rect x="23" y="1.5" width="11" height="27" rx="5.5" />
        <rect x="34.5" y="5" width="11" height="22" rx="5.5" />
      </g>
      <path
        d="M7.5 5.2c2 .8 3.5 2.4 3.5 4.3v13c0 2-1.5 4-3.5 5zM19 2c2 .8 3.5 2.6 3.5 4.5v17c0 2-1.5 4-3.5 5zM30.5 2.5c2 .8 3.5 2.6 3.5 4.5v16c0 2-1.5 4-3.5 5zM42 6c2 .8 3.5 2.6 3.5 4.5v11c0 2-1.5 4-3.5 5z"
        fill="#97BD4C"
      />
      <path
        d="M1.5 17h8M13 17h8M24.5 17h8M36 17h8"
        stroke="#020B33"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity=".5"
      />
    </svg>
  )
}

/**
 * The goalkeeper holding the sheet up, eyes on the selected cell.
 * `mood`: 'watching', 'happy' once all three are found, 'hurt' after a miss.
 * `look`: how far across (-1 to 1) and down (0 to 1) the table the cell is.
 */
export function Keeper({ mood, look: [across, down], className }) {
  return (
    <svg viewBox="0 -6 172 84" className={className} aria-hidden="true">
      <g
        className="transition-transform duration-300"
        style={{ transform: `translateY(${mood === 'happy' ? -8 : 9}px)` }}
      >
        <ellipse cx="51" cy="50" rx="7" ry="10" fill="#6B3F27" />
        <ellipse cx="121" cy="50" rx="7" ry="10" fill="#5A331E" />
        <path d="M54 40c0-21 14-33 32-33s32 12 32 33v26c0 18-14 31-32 31S54 84 54 66z" fill="#8F5836" />
        <path
          d="M101 11c11 5 17 15 17 29v26c0 18-14 31-32 31 13-8 19-20 19-38V33c0-9-1-16-4-22z"
          fill="#774629"
        />
        <path
          d="M52 40C48 15 63 2 86 2s38 13 34 38c-3-8-6-12-9-14-15 3-35 3-50 0-3 2-6 6-9 14z"
          fill="#17101C"
        />
        <path d="M53 33c21-7 45-7 66 0v8.5c-21-7-45-7-66 0z" fill="#C4E878" />
        <path d="M104 29.3c5 .9 10 2.1 15 3.7v8.5c-5-1.7-10-2.9-15-3.7z" fill="#97BD4C" />
        {mood === 'watching' ? (
          <>
            <path
              d="M64 47.5q8-5 15-1M93 46.5q7-4 15 1"
              stroke="#17101C"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx="72" cy="57" rx="8" ry="7.5" fill="#fff" />
            <ellipse cx="100" cy="57" rx="8" ry="7.5" fill="#fff" />
            <g
              className="transition-transform duration-200"
              style={{ transform: `translate(${across * 3.4}px, ${1 + down * 2.3}px)` }}
            >
              <circle cx="72" cy="57" r="4.2" fill="#17101C" />
              <circle cx="100" cy="57" r="4.2" fill="#17101C" />
              <circle cx="73.5" cy="55.3" r="1.3" fill="#fff" />
              <circle cx="101.5" cy="55.3" r="1.3" fill="#fff" />
            </g>
          </>
        ) : (
          <path
            d={
              mood === 'happy'
                ? 'M64 58q8-9 16 0M92 58q8-9 16 0'
                : 'M66 51l10 5.5-10 5.5M106 51l-10 5.5 10 5.5'
            }
            stroke="#17101C"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        <path d="M80 66q6 4 12 0" stroke="#55301C" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {mood === 'happy' && (
          <path d="M73 71q13 12 26 0z" fill="#fff" stroke="#55301C" strokeWidth="1.5" strokeLinejoin="round" />
        )}
      </g>
    </svg>
  )
}
