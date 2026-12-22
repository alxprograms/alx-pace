import { useEffect } from 'react'

/**
 * What a dialogue laid over the page owes someone who uses a keyboard or a
 * screen reader. Shared by the milestone dialogue and Clean Sheet.
 *
 * All refs: `overlay` is what covers the page, one of its siblings; `box` is
 * the dialogue itself, which may be the overlay; `start` is where focus begins.
 */
export function useDialog({ overlay, box, start, onDismiss }) {
  /*
    On closing, focus goes back to whatever had it before: the roadmap's Share
    button, or the lesson whose tick finished the module. Closing used to drop
    it on the page body, which sends a keyboard or screen-reader user back to
    the top of the page.

    While it is open the page behind is inert, so neither Tab nor a screen
    reader's reading cursor can wander into what it covers: the third Tab used
    to leave the dialogue for the page underneath.

    Once per dialogue, on mount (refs never change): this effect used to re-run
    whenever onDismiss changed (a tick in another tab does that), and each
    re-run pulled focus back to where it started, mid-dialogue.
  */
  useEffect(() => {
    // Never the dialogue's own control: StrictMode runs this twice in
    // development, and when nothing had focus before, the second run finds
    // that control focused.
    const previous = document.activeElement
    const opener = overlay.current.contains(previous) ? null : previous
    // Without scrolling to it: a card taller than the screen opens at its top.
    start.current?.focus({ preventScroll: true })
    const behind = [...overlay.current.parentElement.children].filter(
      (el) => el !== overlay.current && !el.hasAttribute('inert'),
    )
    for (const el of behind) el.setAttribute('inert', '')
    return () => {
      // Lifted first: an inert element cannot take focus back.
      for (const el of behind) el.removeAttribute('inert')
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
        opener.focus()
      }
    }
  }, [overlay, start])

  /*
    Escape closes it. Without that this is a box that traps someone who
    reached it by keyboard — the dialogue covers the page and the only way out
    would be a mouse. Tab and Shift+Tab wrap around its own controls: with the
    page inert, the browser would otherwise carry focus past the last one,
    out to its own toolbar.
  */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onDismiss()
      else if (e.key === 'Tab') wrapTab(e, box.current)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [box, onDismiss])
}

// What Tab can reach inside a dialogue. A cell of Clean Sheet's table is a
// button that only the arrow keys reach, all but one of them.
const TABBABLE =
  'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Keeps Tab and Shift+Tab inside `box`, wrapping from one end to the other. */
function wrapTab(e, box) {
  const stops = box ? [...box.querySelectorAll(TABBABLE)] : []
  if (stops.length === 0) return
  const first = stops[0]
  const last = stops[stops.length - 1]
  const at = document.activeElement
  const outside = !box.contains(at)
  if (e.shiftKey && (at === first || outside)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && (at === last || outside)) {
    e.preventDefault()
    first.focus()
  }
}
