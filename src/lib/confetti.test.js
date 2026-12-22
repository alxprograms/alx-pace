import { describe, it, expect } from 'vitest'

import { BURSTS, pieceAt } from './confetti'
import tailwindConfig from '../../tailwind.config.js'

const kinds = Object.entries(BURSTS)
/** Every place each piece of a burst passes through, finer than a screen can show. */
const path = (piece) =>
  Array.from({ length: 400 }, (_, i) => pieceAt(piece, (piece.life * i) / 400))

describe('the confetti', () => {
  it.each(kinds)('stays inside its canvas, whose edge would cut it off (%s)', (_, burst) => {
    for (const piece of burst.pieces) {
      // Turned any way, a piece reaches no further than half its diagonal.
      const half = Math.hypot(piece.width, piece.height) / 2
      const all = path(piece)
      const [xs, ys] = [all.map((at) => at.x), all.map((at) => at.y)]
      expect(Math.min(...xs) - half).toBeGreaterThanOrEqual(burst.left)
      expect(Math.max(...xs) + half).toBeLessThanOrEqual(burst.left + burst.width)
      expect(Math.min(...ys) - half).toBeGreaterThanOrEqual(burst.top)
      expect(Math.max(...ys) + half).toBeLessThanOrEqual(burst.top + burst.height)
    }
  })

  it.each(kinds)('fades out, and is all gone by the end (%s)', (_, burst) => {
    for (const piece of burst.pieces) {
      expect(pieceAt(piece, 0).alpha).toBe(1)
      expect(pieceAt(piece, piece.life * 0.99).alpha).toBeLessThan(0.05)
      expect(pieceAt(piece, burst.life)).toBeNull()
    }
  })

  it('is thrown up and comes down again, for a week and a module', () => {
    for (const { pieces } of [BURSTS.week, BURSTS.module]) {
      for (const piece of pieces) {
        const heights = path(piece).map((at) => at.y)
        const peak = Math.min(...heights)
        expect(peak).toBeLessThan(0)
        expect(heights.at(-1)).toBeGreaterThan(peak)
      }
    }
  })

  it('wears ALX’s colours, and only those', () => {
    const { cobalt, lime, alxgreen, violet } = tailwindConfig.theme.extend.colors
    const brand = [cobalt, lime, alxgreen, violet].map((c) => (c.DEFAULT ?? c).toUpperCase())
    const worn = new Set(kinds.flatMap(([, { pieces }]) => pieces.map((p) => p.colour.toUpperCase())))
    expect([...worn].sort()).toEqual(brand.sort())
  })
})
