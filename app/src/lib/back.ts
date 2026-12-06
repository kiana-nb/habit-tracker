import { useEffect, useRef } from 'react'

/**
 * Lets the system back button (Android, browser back, Escape) close the topmost open sheet or page.
 * Each open layer owns one history entry; going back closes the newest layer instead of leaving the app.
 *
 * Closing a layer from the UI removes its entry with history.back(), which completes asynchronously.
 * New entries wait until that step has landed, so a sheet that replaces another keeps the count right.
 */
type Layer = { close: () => void; pushed: boolean }
const stack: Layer[] = []
/** Back steps we started ourselves and have not seen land yet. */
let pendingBacks = 0

function flush() {
  if (pendingBacks > 0) return
  for (const l of stack) {
    if (!l.pushed) {
      l.pushed = true
      history.pushState({ layer: stack.indexOf(l) + 1 }, '')
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (pendingBacks > 0) {
      pendingBacks--
      flush()
      return
    }
    // A real back press: close the newest layer that has an entry.
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].pushed) {
        const [l] = stack.splice(i, 1)
        l.close()
        return
      }
    }
  })
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !stack.some((l) => l.pushed)) return
    history.back()
  })
}

/** Closes the newest open layer through history. Returns false when nothing is open. */
export function backOne() {
  if (!stack.some((l) => l.pushed)) return false
  history.back()
  return true
}

export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close)
  latest.current = close
  useEffect(() => {
    if (!open) return
    const layer: Layer = { close: () => latest.current(), pushed: false }
    stack.push(layer)
    flush()
    return () => {
      const i = stack.indexOf(layer)
      if (i < 0) return // already closed by a back press
      stack.splice(i, 1)
      if (layer.pushed) {
        pendingBacks++
        history.back()
      }
    }
  }, [open])
}
