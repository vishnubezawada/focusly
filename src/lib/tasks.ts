/** Pure task-list operations. Each returns a new array (no mutation). */
import { createId } from './id'
import type { Priority, Task } from './types'

export const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

export function tasksForDay(tasks: Task[], date: string): Task[] {
  return tasks.filter((t) => t.date === date).sort((a, b) => a.order - b.order)
}

export function addTask(
  tasks: Task[],
  input: { title: string; date: string; priority: Priority; estimate: number },
  now = Date.now(),
): Task[] {
  const title = input.title.trim()
  if (!title) return tasks
  const sameDay = tasks.filter((t) => t.date === input.date)
  const order = sameDay.length ? Math.max(...sameDay.map((t) => t.order)) + 1 : 0
  const task: Task = {
    id: createId(),
    title,
    date: input.date,
    priority: input.priority,
    estimate: Math.max(0, Math.round(input.estimate)),
    done: false,
    completedAt: null,
    order,
    createdAt: now,
  }
  return [...tasks, task]
}

export function updateTask(tasks: Task[], id: string, patch: Partial<Omit<Task, 'id'>>): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
}

export function toggleDone(tasks: Task[], id: string, now = Date.now()): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, done: !t.done, completedAt: t.done ? null : now } : t))
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id)
}

/** Swaps a task with its neighbour among the open tasks of the same day. */
export function moveTask(tasks: Task[], id: string, direction: -1 | 1): Task[] {
  const task = tasks.find((t) => t.id === id)
  if (!task) return tasks
  const list = tasksForDay(tasks, task.date).filter((t) => t.done === task.done)
  const i = list.findIndex((t) => t.id === id)
  const j = i + direction
  if (j < 0 || j >= list.length) return tasks
  const other = list[j]
  return tasks.map((t) => {
    if (t.id === task.id) return { ...t, order: other.order }
    if (t.id === other.id) return { ...t, order: task.order }
    return t
  })
}

/** Re-orders a day's tasks by priority (stable: keeps current order within a priority). */
export function sortByPriority(tasks: Task[], date: string): Task[] {
  const sorted = tasksForDay(tasks, date).sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
  const newOrder = new Map(sorted.map((t, i) => [t.id, i]))
  return tasks.map((t) => (newOrder.has(t.id) ? { ...t, order: newOrder.get(t.id)! } : t))
}

/** Unfinished tasks planned for days before `today`. */
export function overdueTasks(tasks: Task[], today: string): Task[] {
  return tasks.filter((t) => !t.done && t.date < today)
}

/** Moves every unfinished task from earlier days to `today`, appended after today's tasks. */
export function carryOver(tasks: Task[], today: string): Task[] {
  const moving = overdueTasks(tasks, today).sort((a, b) => a.date.localeCompare(b.date) || a.order - b.order)
  if (!moving.length) return tasks
  const todays = tasks.filter((t) => t.date === today)
  let order = todays.length ? Math.max(...todays.map((t) => t.order)) + 1 : 0
  const newOrder = new Map(moving.map((t) => [t.id, order++]))
  return tasks.map((t) => (newOrder.has(t.id) ? { ...t, date: today, order: newOrder.get(t.id)! } : t))
}
