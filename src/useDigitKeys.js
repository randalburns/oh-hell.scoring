import { useEffect } from 'react'

// Calls onDigit(0-9) when a digit key is pressed, for keyboard users
export function useDigitKeys(onDigit) {
  useEffect(() => {
    function handle(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.length === 1 && e.key >= '0' && e.key <= '9') onDigit(Number(e.key))
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  })
}
