import { useCallback, useEffect, useState } from 'react'

/**
 * Whether the dialogue that `hash` names is open, kept in the address: the
 * phone's Back button closes it rather than leaving the app, and a link that
 * ends in `hash` arrives with it open.
 *
 * @returns {[boolean, () => void, () => void]} open, show, hide
 */
export function useHashOpen(hash) {
  const [open, setOpen] = useState(() => window.location.hash === hash)

  // Back, Forward, or an address edited by hand.
  useEffect(() => {
    const follow = () => setOpen(window.location.hash === hash)
    window.addEventListener('popstate', follow)
    return () => window.removeEventListener('popstate', follow)
  }, [hash])

  const show = useCallback(() => {
    window.history.pushState({ opened: hash }, '', hash)
    setOpen(true)
  }, [hash])

  const hide = useCallback(() => {
    setOpen(false)
    // Opened from the page: step back over the entry `show` added. Arrived at
    // by a link, there is none, and going back would leave the app.
    if (window.history.state?.opened === hash) window.history.back()
    else window.history.replaceState(null, '', window.location.pathname + window.location.search)
  }, [hash])

  return [open, show, hide]
}
