/** Cobalt, lime, green and violet: ALX's colours, and only those. */
const COLOURS = ['#0452F0', '#C4E878', '#02B75E', '#5F3DC4']

/** A number from 0 to 1 that looks random and is the same every time. */
const chance = (i, salt) => {
  const n = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return n - Math.floor(n)
}

/** Squares, strips and dots of paper, `size` px, each turning in its own way. */
const paper = (i, size, life) => ({
  colour: COLOURS[i % COLOURS.length],
  round: i % 3 === 2,
  width: i % 4 === 1 ? size * 0.55 : size,
  height: i % 4 === 1 ? size * 1.5 : size,
  angle: 6.3 * chance(i, 6),
  spin: 14 * (chance(i, 7) - 0.5),
  tumble: 7 + 9 * chance(i, 8),
  life: life * (0.74 + 0.26 * chance(i, 5)),
})

/** `count` sparks straight out all round, from `from` px away to about `to`. */
const ring = (count, from, to, { size, drag, life }) =>
  Array.from({ length: count }, (_, i) => {
    const angle = ((i + 0.35 * chance(i, 1)) / count) * 2 * Math.PI
    const far = to * (0.75 + 0.25 * chance(i, 2)) - from
    return {
      ...paper(i, size, life),
      startX: from * Math.cos(angle),
      startY: from * Math.sin(angle),
      far: far * Math.cos(angle),
      up: -far * Math.sin(angle) * drag,
      fall: 0,
      drag,
    }
  })

/** `count` thrown up at up to `up` px a second, landing between `from` and `to` px along the line. */
const fan = (count, from, to, up, fall, { size, drag, life }) =>
  Array.from({ length: count }, (_, i) => ({
    ...paper(i, size * (0.8 + 0.4 * chance(i, 4)), life),
    startX: 0,
    startY: 0,
    far: from + ((to - from) * (i + chance(i, 1))) / count,
    up: up * (0.3 + 0.7 * chance(i, 2)),
    fall: fall * (0.75 + 0.5 * chance(i, 3)),
    drag,
  }))

/**
 * Where a piece is `t` seconds after it was thrown, in px from where it was
 * thrown, x towards the end of the line; null once it has gone. The air stops
 * the throw (`drag`), and then it comes down at its own steady speed (`fall`).
 */
export function pieceAt(piece, t) {
  if (t < 0 || t >= piece.life) return null
  const slowed = 1 - Math.exp(-piece.drag * t)
  return {
    x: piece.startX + piece.far * slowed,
    y: piece.startY + piece.fall * t - ((piece.up + piece.fall) / piece.drag) * slowed,
    turn: piece.angle + piece.spin * t,
    // Seen edge on and face on by turns, as paper is when it falls.
    flat: Math.cos(piece.tumble * t),
    alpha: Math.min(1, (piece.life - t) / (0.35 * piece.life)),
  }
}

/** The box, in px from where they are thrown, that all the `pieces` stay inside. */
function reach(pieces) {
  let [left, top, right, bottom] = [0, 0, 0, 0]
  for (const piece of pieces) {
    const edge = Math.max(piece.width, piece.height)
    for (let step = 0; step <= 40; step += 1) {
      const { x, y } = pieceAt(piece, (piece.life * 0.999 * step) / 40)
      left = Math.min(left, x - edge)
      right = Math.max(right, x + edge)
      top = Math.min(top, y - edge)
      bottom = Math.max(bottom, y + edge)
    }
  }
  return {
    left: Math.floor(left),
    top: Math.floor(top),
    width: Math.ceil(right) - Math.floor(left),
    height: Math.ceil(bottom) - Math.floor(top),
  }
}

const burst = (delay, pieces) => ({
  delay,
  pieces,
  life: Math.max(...pieces.map((piece) => piece.life)),
  ...reach(pieces),
})

/** What each moment throws, `delay` seconds after it. */
export const BURSTS = {
  tick: burst(0.13, ring(12, 19, 46, { size: 6.5, drag: 9, life: 0.55 })),
  // A week's number and the medal are at the start edge, so theirs flies towards the end one.
  week: burst(0.2, fan(28, -56, 200, 640, 210, { size: 8, drag: 4.6, life: 1.15 })),
  // The medal lands at 0.55 seconds.
  module: burst(0.55, fan(72, -84, 345, 780, 300, { size: 11, drag: 3.3, life: 1.8 })),
}
