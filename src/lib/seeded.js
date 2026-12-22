/**
 * Randomness from a number: the same seed gives the same choices on every
 * phone, with no network. The daily puzzles are made with it.
 *
 * CHANGING THIS CHANGES EVERY PUZZLE FROM THE NEXT DEPLOY ON.
 */
export function random(seed) {
  let a = Math.imul(seed ^ 0x9e3779b9, 2654435761) >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))
  const pick = (list) => list[int(0, list.length - 1)]
  const shuffle = (list) => {
    const out = list.slice()
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
  return { int, pick, shuffle, sample: (list, k) => shuffle(list).slice(0, k) }
}
