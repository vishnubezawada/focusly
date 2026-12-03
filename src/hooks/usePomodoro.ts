import { useCallback, useEffect, useRef, useState } from 'react'
import { toDayKey } from '../lib/date'
import { showNotification } from '../lib/notify'
import { playChime, scheduleChime, unlockAudio } from '../lib/sound'
import { STORAGE_KEYS } from '../lib/storage'
import * as T from '../lib/timer'
import { MODE_LABEL, type FocusSession, type Settings, type Task, type TimerMode } from '../lib/types'
import { useStoredState } from './useStoredState'

/** A session that ended longer ago than this (e.g. while the tab was closed) finishes silently. */
const OVERDUE_MS = 5_000
/** Focus stopped early is recorded only if at least this long. */
const MIN_PARTIAL_MS = 60_000

interface Options {
  settings: Settings
  activeTask: Task | null
  onFocusRecorded: (session: FocusSession) => void
}

/** Runs the Pomodoro timer: ticking, finishing sessions, sound, notifications and history. */
export function usePomodoro({ settings, activeTask, onFocusRecorded }: Options) {
  const [timer, setTimer] = useStoredState<T.TimerState>(STORAGE_KEYS.timer, () => T.createTimer(settings), T.parseTimer)
  const [now, setNow] = useState(() => Date.now())

  // Latest values for use inside interval callbacks.
  const timerRef = useRef(timer)
  const settingsRef = useRef(settings)
  const taskRef = useRef(activeTask)
  const recordRef = useRef(onFocusRecorded)
  useEffect(() => {
    timerRef.current = timer
    settingsRef.current = settings
    taskRef.current = activeTask
    recordRef.current = onFocusRecorded
  })

  const handledEndRef = useRef<number | null>(null)
  const chimeForRef = useRef<number | null>(null)

  const record = useCallback((t: T.TimerState, endedAt: number, completed: boolean) => {
    if (t.mode !== 'focus' || t.startedAt == null) return
    const ms = completed ? t.durationMs : T.elapsedMs(t, endedAt)
    if (!completed && ms < MIN_PARTIAL_MS) return
    const task = taskRef.current
    recordRef.current({
      // Deterministic id: two open tabs finishing the same session won't double count it.
      id: `focus-${t.startedAt}`,
      taskId: task?.id ?? null,
      taskTitle: task?.title ?? null,
      date: toDayKey(t.startedAt),
      startedAt: t.startedAt,
      endedAt,
      seconds: Math.round(ms / 1000),
      completed,
    })
  }, [])

  const finish = useCallback(
    (nowMs: number) => {
      const t = timerRef.current
      if (!T.isFinished(t, nowMs) || t.endAt == null || handledEndRef.current === t.endAt) return
      handledEndRef.current = t.endAt
      const s = settingsRef.current
      const overdue = nowMs - t.endAt > OVERDUE_MS
      record(t, t.endAt, true)

      const upcoming = T.nextMode(t, s)
      if (!overdue) {
        if (s.sound && chimeForRef.current !== t.endAt) playChime(s.volume)
        if (s.notifications && document.hidden) {
          const body = t.mode === 'focus' ? `Time for a ${MODE_LABEL[upcoming].toLowerCase()}.` : 'Break is over. Ready to focus?'
          showNotification(`${MODE_LABEL[t.mode]} complete`, body)
        }
      }
      const autoStart = !overdue && T.shouldAutoStart(upcoming, s)
      setTimer(T.advance(t, s, autoStart ? nowMs : null))
    },
    [record, setTimer],
  )

  // Tick while running.
  useEffect(() => {
    if (timer.status !== 'running') return
    const tick = () => {
      const n = Date.now()
      setNow(n)
      finish(n)
    }
    tick()
    const id = window.setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [timer.status, timer.endAt, finish])

  // Pre-schedule the end-of-session chime on the audio clock.
  useEffect(() => {
    if (timer.status !== 'running' || timer.endAt == null || !settings.sound) return
    const endAt = timer.endAt
    const cancel = scheduleChime(endAt - Date.now(), settings.volume)
    chimeForRef.current = cancel ? endAt : null
    return () => {
      // Don't cut off a chime that is already due/playing.
      if (cancel && Date.now() < endAt - 100) cancel()
      if (chimeForRef.current === endAt && Date.now() < endAt - 100) chimeForRef.current = null
    }
  }, [timer.status, timer.endAt, settings.sound, settings.volume])

  // New durations apply right away to an idle timer.
  useEffect(() => {
    setTimer((t) => T.applySettings(t, settings))
  }, [settings, setTimer])

  const toggle = useCallback(() => {
    unlockAudio()
    const n = Date.now()
    setNow(n)
    setTimer((t) => (t.status === 'running' ? T.pause(t, n) : T.start(t, n)))
  }, [setTimer])

  const reset = useCallback(() => {
    const t = timerRef.current
    record(t, Date.now(), false)
    setTimer(T.reset(t, settingsRef.current))
  }, [record, setTimer])

  const skip = useCallback(() => {
    const t = timerRef.current
    record(t, Date.now(), false)
    setTimer(T.advance(t, settingsRef.current, null))
  }, [record, setTimer])

  const setMode = useCallback(
    (mode: TimerMode) => {
      const t = timerRef.current
      if (t.mode === mode) return
      record(t, Date.now(), false)
      setTimer(T.switchMode(t, mode, settingsRef.current))
    },
    [record, setTimer],
  )

  const remaining = T.remainingMs(timer, now)

  return {
    timer,
    remainingMs: remaining,
    progress: timer.durationMs > 0 ? 1 - remaining / timer.durationMs : 0,
    nextMode: T.nextMode(timer, settings),
    toggle,
    reset,
    skip,
    setMode,
  }
}
