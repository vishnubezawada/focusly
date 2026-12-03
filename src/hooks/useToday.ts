import { useEffect, useState } from 'react'
import { toDayKey } from '../lib/date'

/** Current local date key; updates itself when the day changes at midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDayKey())
  useEffect(() => {
    const check = () => setToday(toDayKey())
    const id = window.setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}
