/**
 * Pure Pomodoro timer state machine.
 *
 * The timer stores an absolute end time (endAt) while running instead of
 * counting ticks. Remaining time is always computed from the clock, so it
 * stays accurate when the tab is in the background, the laptop sleeps, or
 * the page is refreshed.
 */
import type { Settings, TimerMode } from './types'

export type TimerStatus = 'idle' | 'running' | 'paused'

export interface TimerState {
  mode: TimerMode
  status: TimerStatus
  /** Full length of the current session. */
  durationMs: number
  /** Absolute end time while running, otherwise null. */
  endAt: number | null
  /** Remaining time while idle or paused. */
  remainingMs: number
  /** When the current session was first started (for history), null if never started. */
  startedAt: number | null
  /** Focus sessions finished in the current long-break cycle. */
  cycleCount: number
}

export function durationFor(mode: TimerMode, s: Settings): number {
  const minutes = mode === 'focus' ? s.focusMinutes : mode === 'short' ? s.shortBreakMinutes : s.longBreakMinutes
  return minutes * 60_000
}

export function createTimer(settings: Settings, mode: TimerMode = 'focus', cycleCount = 0): TimerState {
  const durationMs = durationFor(mode, settings)
  return { mode, status: 'idle', durationMs, endAt: null, remainingMs: durationMs, startedAt: null, cycleCount }
}

export function remainingMs(t: TimerState, now: number): number {
  return t.status === 'running' && t.endAt != null ? Math.max(0, t.endAt - now) : t.remainingMs
}

export function elapsedMs(t: TimerState, now: number): number {
  return Math.max(0, t.durationMs - remainingMs(t, now))
}

export function isFinished(t: TimerState, now: number): boolean {
  return t.status === 'running' && remainingMs(t, now) <= 0
}

export function start(t: TimerState, now: number): TimerState {
  if (t.status === 'running') return t
  return { ...t, status: 'running', endAt: now + t.remainingMs, startedAt: t.startedAt ?? now }
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.status !== 'running') return t
  return { ...t, status: 'paused', remainingMs: remainingMs(t, now), endAt: null }
}

export function reset(t: TimerState, settings: Settings): TimerState {
  return createTimer(settings, t.mode, t.cycleCount)
}

export function switchMode(t: TimerState, mode: TimerMode, settings: Settings): TimerState {
  return createTimer(settings, mode, t.cycleCount)
}

/** Which mode follows the current one. */
export function nextMode(t: TimerState, settings: Settings): TimerMode {
  if (t.mode !== 'focus') return 'focus'
  return (t.cycleCount + 1) % settings.longBreakInterval === 0 ? 'long' : 'short'
}

/**
 * Moves to the next session. Used both when a session ends naturally and when
 * the user skips. `autoStartAt` starts the next session immediately at that time.
 */
export function advance(t: TimerState, settings: Settings, autoStartAt: number | null): TimerState {
  const mode = nextMode(t, settings)
  let cycleCount = t.cycleCount
  if (t.mode === 'focus') cycleCount += 1
  if (t.mode === 'long') cycleCount = 0
  const next = createTimer(settings, mode, cycleCount)
  return autoStartAt != null ? start(next, autoStartAt) : next
}

export function shouldAutoStart(mode: TimerMode, settings: Settings): boolean {
  return mode === 'focus' ? settings.autoStartFocus : settings.autoStartBreaks
}

/** Applies changed durations to an idle timer (a running session keeps its length). */
export function applySettings(t: TimerState, settings: Settings): TimerState {
  if (t.status !== 'idle') return t
  const durationMs = durationFor(t.mode, settings)
  if (durationMs === t.durationMs) return t
  return { ...t, durationMs, remainingMs: durationMs }
}

export function parseTimer(raw: unknown): TimerState | null {
  if (typeof raw !== 'object' || raw === null) return null
  const t = raw as TimerState
  const modes = ['focus', 'short', 'long']
  const statuses = ['idle', 'running', 'paused']
  if (!modes.includes(t.mode) || !statuses.includes(t.status)) return null
  if (typeof t.durationMs !== 'number' || typeof t.remainingMs !== 'number') return null
  if (t.status === 'running' && typeof t.endAt !== 'number') return null
  return { ...t, cycleCount: Number.isFinite(t.cycleCount) ? t.cycleCount : 0, startedAt: t.startedAt ?? null }
}
