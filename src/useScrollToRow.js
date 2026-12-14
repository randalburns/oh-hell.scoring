import { useEffect, useRef } from 'react'

// Keeps the row marked data-pi={pi} visible inside a scrolling list.
// Returns the ref to put on the list's scroll container.
export function useScrollToRow(pi) {
  const ref = useRef(null)
  useEffect(() => {
    if (pi === null) return
    ref.current?.querySelector(`[data-pi="${pi}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [pi])
  return ref
}
