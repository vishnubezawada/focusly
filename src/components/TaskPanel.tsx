import { useState } from 'react'
import { addDays, formatDayLabel, formatLongDate } from '../lib/date'
import { tasksForDay } from '../lib/tasks'
import type { Priority, Task } from '../lib/types'
import { AddTaskForm } from './AddTaskForm'
import { ChevronDownIcon, SortIcon } from './icons'
import { TaskItem } from './TaskItem'
import { Card, DayNav, IconButton, cx } from './ui'

interface Props {
  tasks: Task[]
  totals: Map<string, { pomodoros: number; seconds: number }>
  today: string
  date: string
  onDateChange: (d: string) => void
  activeTaskId: string | null
  overdueCount: number
  onSelect: (id: string | null) => void
  onAdd: (input: { title: string; date: string; priority: Priority; estimate: number }) => void
  onToggle: (id: string) => void
  onUpdate: (id: string, patch: Partial<Task>) => void
  onDelete: (id: string) => void
  onMove: (id: string, dir: -1 | 1) => void
  onSortByPriority: (date: string) => void
  onCarryOver: () => void
}

export function TaskPanel(p: Props) {
  const [showDone, setShowDone] = useState(true)
  const dayTasks = tasksForDay(p.tasks, p.date)
  const open = dayTasks.filter((t) => !t.done)
  const done = dayTasks.filter((t) => t.done).sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0))
  const plannedPomodoros = open.reduce((n, t) => n + Math.max(0, t.estimate - (p.totals.get(t.id)?.pomodoros ?? 0)), 0)
  const isToday = p.date === p.today
  const isPast = p.date < p.today

  const renderItem = (t: Task, i: number, list: Task[]) => {
    const totals = p.totals.get(t.id) ?? { pomodoros: 0, seconds: 0 }
    return (
      <TaskItem
        key={t.id}
        task={t}
        pomodoros={totals.pomodoros}
        seconds={totals.seconds}
        active={t.id === p.activeTaskId}
        canMoveUp={i > 0}
        canMoveDown={i < list.length - 1}
        onSelect={() => p.onSelect(t.id === p.activeTaskId ? null : t.id)}
        onToggle={() => p.onToggle(t.id)}
        onUpdate={(patch) => p.onUpdate(t.id, patch)}
        onDelete={() => p.onDelete(t.id)}
        onMove={(dir) => p.onMove(t.id, dir)}
      />
    )
  }

  return (
    <Card className="flex flex-col p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <DayNav
          label={formatDayLabel(p.date, p.today)}
          sub={formatLongDate(p.date)}
          isToday={isToday}
          onPrev={() => p.onDateChange(addDays(p.date, -1))}
          onNext={() => p.onDateChange(addDays(p.date, 1))}
          onToday={() => p.onDateChange(p.today)}
        />
        <IconButton label="Sort by priority" onClick={() => p.onSortByPriority(p.date)} disabled={open.length < 2}>
          <SortIcon />
        </IconButton>
      </div>

      {isToday && p.overdueCount > 0 && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-xl bg-accent-soft px-3 py-2 text-sm">
          <span>
            {p.overdueCount} unfinished {p.overdueCount === 1 ? 'task' : 'tasks'} from earlier days
          </span>
          <button type="button" onClick={p.onCarryOver} className="shrink-0 font-medium text-accent hover:underline">
            Move to today
          </button>
        </div>
      )}

      {!isPast && <AddTaskForm onAdd={(input) => p.onAdd({ ...input, date: p.date })} />}

      <div className="mt-4">
        <SectionTitle>
          To do <span className="text-muted">{open.length}</span>
          {plannedPomodoros > 0 && <span className="ml-auto font-normal normal-case text-muted">{plannedPomodoros} {plannedPomodoros === 1 ? 'pomodoro' : 'pomodoros'} left</span>}
        </SectionTitle>
        {open.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted">
            {dayTasks.length === 0
              ? isPast
                ? 'No tasks were planned for this day.'
                : 'Nothing planned yet. Add what you want to get done.'
              : 'All done. Nice work.'}
          </p>
        ) : (
          <ul className="space-y-1">{open.map(renderItem)}</ul>
        )}
      </div>

      {done.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            aria-expanded={showDone}
            className="flex w-full items-center gap-1 px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted hover:text-ink"
          >
            Done <span>{done.length}</span>
            <ChevronDownIcon size={14} className={cx('ml-1 transition-transform', !showDone && '-rotate-90')} />
          </button>
          {showDone && <ul className="space-y-1">{done.map(renderItem)}</ul>}
        </div>
      )}
    </Card>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="flex items-center gap-1 px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-ink">{children}</h3>
}
