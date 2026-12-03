import { describe, expect, it } from 'vitest'
import * as T from '../timer'
import { DEFAULT_SETTINGS } from '../types'

const s = { ...DEFAULT_SETTINGS, focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, longBreakInterval: 4 }
const MIN = 60_000

describe('timer', () => {
  it('starts idle with the focus duration', () => {
    const t = T.createTimer(s)
    expect(t.status).toBe('idle')
    expect(T.remainingMs(t, 0)).toBe(25 * MIN)
  })

  it('counts down from the clock, pauses and resumes', () => {
    let t = T.start(T.createTimer(s), 1000)
    expect(T.remainingMs(t, 1000 + 5 * MIN)).toBe(20 * MIN)
    t = T.pause(t, 1000 + 5 * MIN)
    expect(t.status).toBe('paused')
    // time passing while paused changes nothing
    expect(T.remainingMs(t, 1000 + 60 * MIN)).toBe(20 * MIN)
    t = T.start(t, 100 * MIN)
    expect(t.startedAt).toBe(1000)
    expect(T.remainingMs(t, 110 * MIN)).toBe(10 * MIN)
    expect(T.isFinished(t, 120 * MIN)).toBe(true)
    expect(T.elapsedMs(t, 110 * MIN)).toBe(15 * MIN)
  })

  it('never reports negative remaining time', () => {
    const t = T.start(T.createTimer(s), 0)
    expect(T.remainingMs(t, 999 * MIN)).toBe(0)
  })

  it('cycles focus → short ×3 → long after 4 focus sessions', () => {
    let t = T.createTimer(s)
    const modes: string[] = []
    for (let i = 0; i < 8; i++) {
      t = T.advance(t, s, null)
      modes.push(t.mode)
    }
    expect(modes).toEqual(['short', 'focus', 'short', 'focus', 'short', 'focus', 'long', 'focus'])
    expect(t.cycleCount).toBe(0)
  })

  it('auto-starts the next session when asked', () => {
    const t = T.advance(T.createTimer(s), s, 5000)
    expect(t.status).toBe('running')
    expect(t.endAt).toBe(5000 + 5 * MIN)
  })

  it('applies new durations only to an idle timer', () => {
    const idle = T.createTimer(s)
    expect(T.applySettings(idle, { ...s, focusMinutes: 50 }).remainingMs).toBe(50 * MIN)
    const running = T.start(idle, 0)
    expect(T.applySettings(running, { ...s, focusMinutes: 50 })).toBe(running)
  })

  it('switching mode keeps the cycle count', () => {
    const t = T.switchMode({ ...T.createTimer(s), cycleCount: 2 }, 'short', s)
    expect(t.mode).toBe('short')
    expect(t.cycleCount).toBe(2)
    expect(t.remainingMs).toBe(5 * MIN)
  })

  it('rejects corrupt saved state', () => {
    expect(T.parseTimer(null)).toBeNull()
    expect(T.parseTimer({ mode: 'nap', status: 'idle' })).toBeNull()
    expect(T.parseTimer({ ...T.createTimer(s), status: 'running', endAt: null })).toBeNull()
    expect(T.parseTimer(T.createTimer(s))).not.toBeNull()
  })
})
