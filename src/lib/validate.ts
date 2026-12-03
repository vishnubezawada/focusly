import { DEFAULT_SETTINGS, type FocusSession, type Settings, type Task } from './types'

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isPriority = (v: unknown) => v === 'high' || v === 'medium' || v === 'low'

export function parseTasks(raw: unknown): Task[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter(
    (t): t is Task =>
      isObj(t) && typeof t.id === 'string' && typeof t.title === 'string' && typeof t.date === 'string' && isPriority(t.priority),
  ).map((t) => ({
    ...t,
    estimate: Number.isFinite(t.estimate) ? t.estimate : 0,
    done: Boolean(t.done),
    completedAt: typeof t.completedAt === 'number' ? t.completedAt : null,
    order: Number.isFinite(t.order) ? t.order : 0,
    createdAt: Number.isFinite(t.createdAt) ? t.createdAt : 0,
  }))
}

export function parseSessions(raw: unknown): FocusSession[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter(
    (s): s is FocusSession =>
      isObj(s) && typeof s.id === 'string' && typeof s.date === 'string' && typeof s.seconds === 'number',
  )
}

const clampInt = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(v))
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback
}

/** Merges stored settings over defaults and clamps everything to sane ranges. */
export function parseSettings(raw: unknown): Settings {
  const s = isObj(raw) ? raw : {}
  const d = DEFAULT_SETTINGS
  return {
    focusMinutes: clampInt(s.focusMinutes, 1, 180, d.focusMinutes),
    shortBreakMinutes: clampInt(s.shortBreakMinutes, 1, 60, d.shortBreakMinutes),
    longBreakMinutes: clampInt(s.longBreakMinutes, 1, 90, d.longBreakMinutes),
    longBreakInterval: clampInt(s.longBreakInterval, 1, 12, d.longBreakInterval),
    autoStartBreaks: typeof s.autoStartBreaks === 'boolean' ? s.autoStartBreaks : d.autoStartBreaks,
    autoStartFocus: typeof s.autoStartFocus === 'boolean' ? s.autoStartFocus : d.autoStartFocus,
    sound: typeof s.sound === 'boolean' ? s.sound : d.sound,
    volume: typeof s.volume === 'number' ? Math.min(1, Math.max(0, s.volume)) : d.volume,
    notifications: typeof s.notifications === 'boolean' ? s.notifications : d.notifications,
    dailyGoal: clampInt(s.dailyGoal, 1, 24, d.dailyGoal),
  }
}
