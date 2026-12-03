import { describe, expect, it } from 'vitest'
import { addDays, formatClock, formatDuration, toDayKey } from '../date'
import { dayStats, focusHistory, totalsByTask } from '../stats'
import type { FocusSession, Task } from '../types'
import { parseSettings } from '../validate'

const session = (p: Partial<FocusSession>): FocusSession => ({
  id: Math.random().toString(),
  taskId: 'a',
  taskTitle: 'A',
  date: '2026-12-03',
  startedAt: 0,
  endedAt: 0,
  seconds: 1500,
  completed: true,
  ...p,
})
const task = (p: Partial<Task>): Task => ({
  id: 'a', title: 'A', date: '2026-12-03', priority: 'medium', estimate: 2, done: false, completedAt: null, order: 0, createdAt: 0, ...p,
})

describe('dates', () => {
  it('uses local dates and handles month/year boundaries', () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('formats clock and durations', () => {
    expect(formatClock(25 * 60_000)).toBe('25:00')
    expect(formatClock(59_001)).toBe('01:00')
    expect(formatClock(-5)).toBe('00:00')
    expect(formatDuration(0)).toBe('0m')
    expect(formatDuration(3900)).toBe('1h 5m')
    expect(formatDuration(7200)).toBe('2h')
  })
})

describe('stats', () => {
  const tasks = [task({}), task({ id: 'b', title: 'B', done: true })]
  const sessions = [
    session({}),
    session({ completed: false, seconds: 600 }),
    session({ taskId: 'b', taskTitle: 'B' }),
    session({ taskId: null, taskTitle: null, seconds: 300, completed: false }),
    session({ taskId: 'gone', taskTitle: 'Old name' }),
    session({ date: '2026-12-02' }),
  ]

  it('summarises a day', () => {
    const s = dayStats('2026-12-03', tasks, sessions)
    expect(s.pomodoros).toBe(3)
    expect(s.focusSeconds).toBe(1500 + 600 + 1500 + 300 + 1500)
    expect(s.tasksTotal).toBe(2)
    expect(s.tasksDone).toBe(1)
    expect(s.perTask.find((t) => t.taskId === 'a')).toMatchObject({ pomodoros: 1, seconds: 2100 })
    expect(s.perTask.find((t) => t.taskId === null)!.title).toBe('No task')
    expect(s.perTask.find((t) => t.taskId === 'gone')!.title).toBe('Old name')
  })

  it('totals per task across days', () => {
    expect(totalsByTask(sessions).get('a')).toEqual({ pomodoros: 2, seconds: 3600 })
  })

  it('builds a 7-day history ending on the date', () => {
    const h = focusHistory(sessions, '2026-12-03', 7)
    expect(h).toHaveLength(7)
    expect(h[0].date).toBe('2026-11-27')
    expect(h[6].pomodoros).toBe(3)
    expect(h[5].seconds).toBe(1500)
  })

  it('clamps and defaults settings', () => {
    const s = parseSettings({ focusMinutes: 0, longBreakInterval: 'x', volume: 4 })
    expect(s.focusMinutes).toBe(1)
    expect(s.longBreakInterval).toBe(4)
    expect(s.volume).toBe(1)
    expect(parseSettings(null).focusMinutes).toBe(25)
  })
})
