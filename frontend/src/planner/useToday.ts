import { useEffect, useState } from 'react'
import { dateKey } from '../dates.js'

/**
 * Today's date that stays correct while the app is open: it moves on at midnight,
 * and when the tab comes back into view (timers can sleep in background tabs).
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date())
  const todayKey = dateKey(today)
  useEffect(() => {
    const now = new Date()
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timeout = window.setTimeout(
      () => setToday(new Date()),
      nextMidnight.getTime() - now.getTime() + 50,
    )
    const refreshDate = () => {
      if (document.visibilityState === 'visible') setToday(new Date())
    }
    document.addEventListener('visibilitychange', refreshDate)
    window.addEventListener('focus', refreshDate)
    return () => {
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', refreshDate)
      window.removeEventListener('focus', refreshDate)
    }
  }, [todayKey])
  return today
}
