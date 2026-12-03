/**
 * Thin wrapper around localStorage.
 * Falls back to in-memory storage when localStorage is blocked
 * (private mode, sandboxed iframes), so the app still works for the session.
 */
const PREFIX = 'focusly:v1:'
const memory = new Map<string, string>()

function backend(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    const probe = `${PREFIX}__probe`
    window.localStorage.setItem(probe, '1')
    window.localStorage.removeItem(probe)
    return window.localStorage
  } catch {
    return {
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => void memory.set(k, v),
      removeItem: (k) => void memory.delete(k),
    }
  }
}

const store = typeof window === 'undefined' ? null : backend()

export function loadJSON<T>(key: string, fallback: T, parse: (raw: unknown) => T | null = (r) => r as T): T {
  if (!store) return fallback
  try {
    const raw = store.getItem(PREFIX + key)
    if (raw == null) return fallback
    return parse(JSON.parse(raw)) ?? fallback
  } catch {
    return fallback
  }
}

export function saveJSON(key: string, value: unknown): void {
  if (!store) return
  try {
    store.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Quota exceeded or storage blocked: keep running with in-memory state.
  }
}

export const STORAGE_KEYS = {
  tasks: 'tasks',
  sessions: 'sessions',
  settings: 'settings',
  timer: 'timer',
  activeTask: 'activeTask',
} as const

export function clearAll(): void {
  if (!store) return
  Object.values(STORAGE_KEYS).forEach((k) => store.removeItem(PREFIX + k))
}
