import { addDays } from './date'
import type { FocusSession, Task } from './types'

export interface TaskTime {
  taskId: string | null
  title: string
  pomodoros: number
  seconds: number
}

export interface DayStats {
  date: string
  pomodoros: number
  focusSeconds: number
  tasksTotal: number
  tasksDone: number
  perTask: TaskTime[]
}

/** Pomodoros and focus time per task id, across all history. */
export function totalsByTask(sessions: FocusSession[]): Map<string, { pomodoros: number; seconds: number }> {
  const map = new Map<string, { pomodoros: number; seconds: number }>()
  for (const s of sessions) {
    if (!s.taskId) continue
    const cur = map.get(s.taskId) ?? { pomodoros: 0, seconds: 0 }
    cur.seconds += s.seconds
    if (s.completed) cur.pomodoros += 1
    map.set(s.taskId, cur)
  }
  return map
}

export function dayStats(date: string, tasks: Task[], sessions: FocusSession[]): DayStats {
  const daySessions = sessions.filter((s) => s.date === date)
  const dayTasks = tasks.filter((t) => t.date === date)
  const titles = new Map(tasks.map((t) => [t.id, t.title]))

  const perTaskMap = new Map<string, TaskTime>()
  for (const s of daySessions) {
    const key = s.taskId ?? '__none__'
    const title = s.taskId ? (titles.get(s.taskId) ?? s.taskTitle ?? 'Deleted task') : 'No task'
    const cur = perTaskMap.get(key) ?? { taskId: s.taskId, title, pomodoros: 0, seconds: 0 }
    cur.seconds += s.seconds
    if (s.completed) cur.pomodoros += 1
    perTaskMap.set(key, cur)
  }

  return {
    date,
    pomodoros: daySessions.filter((s) => s.completed).length,
    focusSeconds: daySessions.reduce((sum, s) => sum + s.seconds, 0),
    tasksTotal: dayTasks.length,
    tasksDone: dayTasks.filter((t) => t.done).length,
    perTask: [...perTaskMap.values()].sort((a, b) => b.seconds - a.seconds),
  }
}

/** Focus seconds for each of the `days` days ending on `endDate` (oldest first). */
export function focusHistory(sessions: FocusSession[], endDate: string, days = 7): { date: string; seconds: number; pomodoros: number }[] {
  const out = []
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(endDate, -i)
    const list = sessions.filter((s) => s.date === date)
    out.push({
      date,
      seconds: list.reduce((sum, s) => sum + s.seconds, 0),
      pomodoros: list.filter((s) => s.completed).length,
    })
  }
  return out
}
