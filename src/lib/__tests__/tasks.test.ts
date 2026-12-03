import { describe, expect, it } from 'vitest'
import * as ops from '../tasks'
import type { Task } from '../types'

const add = (tasks: Task[], title: string, date = '2026-12-03', priority: Task['priority'] = 'medium') =>
  ops.addTask(tasks, { title, date, priority, estimate: 1 })

describe('tasks', () => {
  it('adds trimmed tasks in order and ignores empty titles', () => {
    let t = add([], '  Write report ')
    t = add(t, '   ')
    t = add(t, 'Email')
    expect(t.map((x) => x.title)).toEqual(['Write report', 'Email'])
    expect(t.map((x) => x.order)).toEqual([0, 1])
  })

  it('toggles done with a timestamp', () => {
    const [task] = add([], 'A')
    const done = ops.toggleDone([task], task.id, 42)[0]
    expect(done.done).toBe(true)
    expect(done.completedAt).toBe(42)
    expect(ops.toggleDone([done], task.id)[0].completedAt).toBeNull()
  })

  it('moves tasks up and down within the day', () => {
    let t = add(add(add([], 'A'), 'B'), 'C')
    const c = t[2].id
    t = ops.moveTask(t, c, -1)
    expect(ops.tasksForDay(t, '2026-12-03').map((x) => x.title)).toEqual(['A', 'C', 'B'])
    t = ops.moveTask(t, t[0].id, -1) // already first: no change
    expect(ops.tasksForDay(t, '2026-12-03').map((x) => x.title)).toEqual(['A', 'C', 'B'])
  })

  it('sorts by priority, stable within the same priority', () => {
    let t = add([], 'low1', undefined, 'low')
    t = add(t, 'high1', undefined, 'high')
    t = add(t, 'med', undefined, 'medium')
    t = add(t, 'high2', undefined, 'high')
    t = ops.sortByPriority(t, '2026-12-03')
    expect(ops.tasksForDay(t, '2026-12-03').map((x) => x.title)).toEqual(['high1', 'high2', 'med', 'low1'])
  })

  it('carries unfinished tasks from earlier days over to today', () => {
    let t = add([], 'old open', '2026-12-01')
    t = add(t, 'old done', '2026-12-01')
    t = ops.toggleDone(t, t[1].id)
    t = add(t, 'today', '2026-12-03')
    t = add(t, 'tomorrow', '2026-12-04')
    expect(ops.overdueTasks(t, '2026-12-03').map((x) => x.title)).toEqual(['old open'])
    t = ops.carryOver(t, '2026-12-03')
    expect(ops.tasksForDay(t, '2026-12-03').map((x) => x.title)).toEqual(['today', 'old open'])
    expect(t.find((x) => x.title === 'old done')!.date).toBe('2026-12-01')
    expect(t.find((x) => x.title === 'tomorrow')!.date).toBe('2026-12-04')
  })
})
