import { useEffect } from 'react'

/**
 * Holds the page behind a full-screen game in its place: a swipe past the end
 * of a game shorter than the screen would otherwise scroll it.
 */
export function useStillPage() {
  useEffect(() => {
    const { style } = document.documentElement
    const before = style.overflow
    style.overflow = 'hidden'
    return () => {
      style.overflow = before
    }
  }, [])
}
