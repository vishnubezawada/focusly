export type Priority = 'high' | 'medium' | 'low'

export interface Task {
  id: string
  title: string
  /** Day the task is planned for, as a local date key "YYYY-MM-DD". */
  date: string
  priority: Priority
  /** Planned number of pomodoros (0 = no estimate). */
  estimate: number
  done: boolean
  completedAt: number | null
  /** Manual sort position within its day. */
  order: number
  createdAt: number
}

export type TimerMode = 'focus' | 'short' | 'long'

/** One focus period that actually happened (breaks are not recorded). */
export interface FocusSession {
  id: string
  taskId: string | null
  /** Title snapshot, so history survives task deletion or renaming. */
  taskTitle: string | null
  /** Local date key of when the session started. */
  date: string
  startedAt: number
  endedAt: number
  /** Seconds of focus actually spent. */
  seconds: number
  /** true = full pomodoro, false = stopped early (reset or skipped). */
  completed: boolean
}

export interface Settings {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  /** Number of focus sessions before a long break. */
  longBreakInterval: number
  autoStartBreaks: boolean
  autoStartFocus: boolean
  sound: boolean
  /** 0..1 */
  volume: number
  notifications: boolean
  dailyGoal: number
}

export const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
  sound: true,
  volume: 0.6,
  notifications: false,
  dailyGoal: 8,
}

export const MODE_LABEL: Record<TimerMode, string> = {
  focus: 'Focus',
  short: 'Short break',
  long: 'Long break',
}
