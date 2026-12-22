import { useEffect, useRef } from 'react'
import { BURSTS, pieceAt } from '../lib/confetti'

/**
 * Confetti, once, from the middle of whatever holds it, which must be
 * positioned: a few sparks off a lesson's box (`tick`), a handful for a
 * finished `week`, a shower for a finished `module`.
 *
 * Only while something is being marked (see useWentUp), so nothing is thrown as
 * a page loads. There to be seen, not read or tapped, and nothing at all with
 * reduced motion.
 *
 * ONE CANVAS, NOT A PIECE EACH
 * As elements with an animation each, one tap that finished a module made 110
 * of them, most out of sight in the roadmap or behind the card, and a slow
 * phone took twice as long to show the card. The canvas takes no room and holds
 * nothing until its moment comes, and again once it is over, so it never makes
 * a page wider than the screen. One out of sight by then is never drawn.
 */
export default function Burst({ kind }) {
  const canvas = useRef(null)
  const { delay, pieces, life, left, top, width, height } = BURSTS[kind]

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    const sheet = canvas.current
    let frame
    let timer

    const begin = () => {
      // Where it is thrown from: nowhere at all in a folded week.
      const [from] = sheet.parentElement.getClientRects()
      if (!from || from.top < 0 || from.top > window.innerHeight) return
      const card = document.querySelector('[role="dialog"]')
      if (card && !card.contains(sheet)) return
      // Moving paper needs no more, and a full-sharpness canvas is slow to show on an old phone.
      const sharp = Math.min(window.devicePixelRatio || 1, 1.5)
      sheet.width = width * sharp
      sheet.height = height * sharp
      const ctx = sheet.getContext('2d')
      if (!ctx) return
      sheet.style.display = 'block'
      let start

      const draw = (now) => {
        start ??= now
        const t = (now - start) / 1000
        // Done: out of the way, and without the memory an empty one would still hold.
        if (t >= life) {
          sheet.width = 0
          sheet.style.display = ''
          return
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, sheet.width, sheet.height)
        for (const piece of pieces) {
          const at = pieceAt(piece, t)
          if (!at) continue
          const cos = Math.cos(at.turn) * sharp
          const sin = Math.sin(at.turn) * sharp
          ctx.setTransform(cos, sin, -sin * at.flat, cos * at.flat, (at.x - left) * sharp, (at.y - top) * sharp)
          ctx.globalAlpha = at.alpha
          ctx.fillStyle = piece.colour
          if (piece.round) {
            ctx.beginPath()
            ctx.arc(0, 0, piece.width / 2, 0, 2 * Math.PI)
            ctx.fill()
          } else {
            ctx.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height)
          }
        }
        frame = requestAnimationFrame(draw)
      }
      frame = requestAnimationFrame(draw)
    }

    // Timed from the next picture, as the styles' own animations are.
    frame = requestAnimationFrame(() => {
      timer = setTimeout(begin, delay * 1000)
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [delay, pieces, life, left, top, width, height])

  return (
    <span className="burst" aria-hidden="true">
      <canvas ref={canvas} width="0" height="0" style={{ left, top, width, height }} />
    </span>
  )
}
