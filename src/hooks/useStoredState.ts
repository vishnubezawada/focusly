import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { loadJSON, saveJSON } from '../lib/storage'

/**
 * useState that is saved to localStorage and kept in sync across open tabs.
 */
export function useStoredState<T>(
  key: string,
  initial: T | (() => T),
  parse?: (raw: unknown) => T | null,
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial
    return loadJSON(key, fallback, parse)
  })

  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    saveJSON(key, value)
  }, [key, value])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (!e.key?.endsWith(`:${key}`) || e.newValue == null) return
      try {
        const parsed = parse ? parse(JSON.parse(e.newValue)) : (JSON.parse(e.newValue) as T)
        if (parsed != null) setValue(parsed)
      } catch {
        /* ignore malformed values */
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, parse])

  return [value, setValue]
}
