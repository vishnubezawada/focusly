import { addDays, formatDayLabel, formatDuration, formatLongDate, fromDayKey } from '../lib/date'
import { dayStats, focusHistory } from '../lib/stats'
import type { FocusSession, Task } from '../lib/types'
import { PriorityDot } from './PrioritySelect'
import { Card, DayNav, cx } from './ui'

interface Props {
  tasks: Task[]
  sessions: FocusSession[]
  today: string
  date: string
  dailyGoal: number
  onDateChange: (d: string) => void
}

export function StatsView({ tasks, sessions, today, date, dailyGoal, onDateChange }: Props) {
  const stats = dayStats(date, tasks, sessions)
  const history = focusHistory(sessions, date, 7)
  const maxHistory = Math.max(1, ...history.map((h) => h.seconds))
  const maxTask = Math.max(1, ...stats.perTask.map((t) => t.seconds))
  const dayTasks = tasks.filter((t) => t.date === date).sort((a, b) => a.order - b.order)
  const done = dayTasks.filter((t) => t.done)
  const pending = dayTasks.filter((t) => !t.done)

  return (
    <div className="space-y-4">
      <div className="flex justify-center">
        <DayNav
          label={formatDayLabel(date, today)}
          sub={formatLongDate(date)}
          isToday={date === today}
          onPrev={() => onDateChange(addDays(date, -1))}
          onNext={() => onDateChange(addDays(date, 1))}
          onToday={() => onDateChange(today)}
        />
      </div>

      <Card className="p-5">
        <p className="text-sm leading-relaxed text-ink">{summarySentence(stats, dailyGoal, date === today)}</p>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Focus time" value={formatDuration(stats.focusSeconds)} />
        <Stat label="Pomodoros" value={`${stats.pomodoros}`} sub={`goal ${dailyGoal}`} progress={stats.pomodoros / dailyGoal} />
        <Stat
          label="Tasks done"
          value={`${stats.tasksDone}/${stats.tasksTotal}`}
          progress={stats.tasksTotal ? stats.tasksDone / stats.tasksTotal : 0}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold">Time per task</h3>
          {stats.perTask.length === 0 ? (
            <p className="text-sm text-muted">No focus sessions on this day.</p>
          ) : (
            <ul className="space-y-3">
              {stats.perTask.map((t) => (
                <li key={t.taskId ?? 'none'}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className={cx('truncate', !t.taskId && 'text-muted')}>{t.title}</span>
                    <span className="shrink-0 tabular-nums text-muted">
                      {formatDuration(t.seconds)} · {t.pomodoros}
                      <span className="sr-only"> pomodoros</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-bg">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(t.seconds / maxTask) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-4 text-sm font-semibold">Last 7 days</h3>
          <div className="flex h-36 items-end gap-2" role="img" aria-label="Focus time over the last 7 days">
            {history.map((h) => (
              <div key={h.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                <span className="text-[10px] tabular-nums text-muted">{h.seconds >= 60 ? formatDuration(h.seconds) : ''}</span>
                <button
                  type="button"
                  onClick={() => onDateChange(h.date)}
                  title={`${formatLongDate(h.date)}: ${formatDuration(h.seconds)}, ${h.pomodoros} pomodoros`}
                  className={cx('w-full max-w-8 rounded-md transition-colors', h.date === date ? 'bg-accent' : 'bg-line hover:bg-muted/40')}
                  style={{ height: `${Math.max(4, (h.seconds / maxHistory) * 100)}%` }}
                />
                <span className={cx('text-xs', h.date === date ? 'font-semibold text-ink' : 'text-muted')}>
                  {fromDayKey(h.date).toLocaleDateString(undefined, { weekday: 'narrow' })}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <TaskList title="Completed" tasks={done} empty="No tasks completed." />
        <TaskList title="Pending" tasks={pending} empty="Nothing pending." />
      </div>
    </div>
  )
}

function Stat({ label, value, sub, progress }: { label: string; value: string; sub?: string; progress?: number }) {
  return (
    <Card className="p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
        {sub && <span className="hidden text-xs text-muted sm:inline">{sub}</span>}
      </div>
      {progress !== undefined && (
        <div className="mt-2 h-1 rounded-full bg-bg">
          <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(1, progress) * 100}%` }} />
        </div>
      )}
    </Card>
  )
}

function TaskList({ title, tasks, empty }: { title: string; tasks: Task[]; empty: string }) {
  return (
    <Card className="p-5">
      <h3 className="mb-3 text-sm font-semibold">
        {title} <span className="font-normal text-muted">{tasks.length}</span>
      </h3>
      {tasks.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-2 text-sm">
              <PriorityDot priority={t.priority} />
              <span className={cx('truncate', t.done && 'text-muted')}>{t.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function summarySentence(s: ReturnType<typeof dayStats>, goal: number, isToday: boolean): string {
  if (s.focusSeconds === 0 && s.tasksTotal === 0) {
    return isToday ? 'A fresh day. Plan a few tasks and start your first pomodoro.' : 'No activity recorded on this day.'
  }
  const parts = [
    `${isToday ? 'Today you have' : 'You'} focused for ${formatDuration(s.focusSeconds)} across ${s.pomodoros} ${s.pomodoros === 1 ? 'pomodoro' : 'pomodoros'}`,
  ]
  if (s.tasksTotal > 0) parts.push(`finished ${s.tasksDone} of ${s.tasksTotal} planned tasks`)
  let text = parts.join(' and ') + '.'
  if (s.pomodoros >= goal) text += ' Daily goal reached.'
  else if (isToday) text += ` ${goal - s.pomodoros} more to reach your goal of ${goal}.`
  return text
}
