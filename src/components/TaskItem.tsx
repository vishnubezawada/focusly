import { useState, type FormEvent } from 'react'
import { formatDuration } from '../lib/date'
import type { Task } from '../lib/types'
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CloseIcon, PencilIcon, TrashIcon } from './icons'
import { EstimateSelect, PriorityDot, PrioritySelect } from './PrioritySelect'
import { IconButton, cx } from './ui'

interface Props {
  task: Task
  pomodoros: number
  seconds: number
  active: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onSelect: () => void
  onToggle: () => void
  onUpdate: (patch: Partial<Task>) => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
}

export function TaskItem(p: Props) {
  const { task } = p
  const [editing, setEditing] = useState(false)

  if (editing) return <EditRow task={task} onSave={(patch) => { p.onUpdate(patch); setEditing(false) }} onCancel={() => setEditing(false)} />

  const meta: string[] = []
  if (task.estimate > 0 || p.pomodoros > 0) meta.push(task.estimate > 0 ? `${p.pomodoros}/${task.estimate} pomodoros` : `${p.pomodoros} ${p.pomodoros === 1 ? 'pomodoro' : 'pomodoros'}`)
  if (p.seconds >= 60) meta.push(formatDuration(p.seconds))

  return (
    <li
      className={cx(
        'group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
        p.active ? 'border-accent bg-accent-soft' : 'border-transparent hover:bg-bg',
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={task.done}
        aria-label={task.done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        onClick={p.onToggle}
        className={cx(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          task.done ? 'border-accent bg-accent text-white' : 'border-muted/50 hover:border-accent',
        )}
      >
        {task.done && <CheckIcon size={12} strokeWidth={3} />}
      </button>

      <button
        type="button"
        onClick={p.onSelect}
        disabled={task.done}
        aria-pressed={p.active}
        title={task.done ? undefined : p.active ? 'Selected for focus' : 'Select for focus'}
        className="min-w-0 flex-1 text-left focus-visible:outline-none disabled:cursor-default"
      >
        <div className={cx('truncate text-sm', task.done ? 'text-muted line-through' : 'text-ink')}>{task.title}</div>
        {meta.length > 0 && <div className="mt-0.5 text-xs text-muted">{meta.join(' · ')}</div>}
      </button>

      <PriorityDot priority={task.priority} />

      <div className="flex items-center sm:hidden sm:group-focus-within:flex sm:group-hover:flex">
        {!task.done && (
          <>
            <IconButton label="Move up" onClick={() => p.onMove(-1)} disabled={!p.canMoveUp} className="hidden h-7 w-7 sm:inline-flex">
              <ArrowUpIcon size={15} />
            </IconButton>
            <IconButton label="Move down" onClick={() => p.onMove(1)} disabled={!p.canMoveDown} className="hidden h-7 w-7 sm:inline-flex">
              <ArrowDownIcon size={15} />
            </IconButton>
          </>
        )}
        <IconButton label="Edit task" onClick={() => setEditing(true)} className="h-7 w-7">
          <PencilIcon size={15} />
        </IconButton>
        <IconButton label="Delete task" onClick={p.onDelete} className="h-7 w-7 hover:text-red-600">
          <TrashIcon size={15} />
        </IconButton>
      </div>
    </li>
  )
}

function EditRow({ task, onSave, onCancel }: { task: Task; onSave: (patch: Partial<Task>) => void; onCancel: () => void }) {
  const [title, setTitle] = useState(task.title)
  const [priority, setPriority] = useState(task.priority)
  const [estimate, setEstimate] = useState(task.estimate)
  const [date, setDate] = useState(task.date)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onSave({ title: title.trim(), priority, estimate, date })
  }

  return (
    <li className="rounded-xl border border-line bg-bg/50 p-2">
      <form onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Task title"
          maxLength={200}
          className="h-9 w-full rounded-lg border border-line bg-surface px-2 text-sm focus-visible:outline-2 focus-visible:outline-accent"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <PrioritySelect value={priority} onChange={setPriority} />
          <EstimateSelect value={estimate} onChange={setEstimate} />
          <input
            type="date"
            aria-label="Planned day"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-8 rounded-lg border border-line bg-surface px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-accent"
          />
          <div className="ml-auto flex gap-1">
            <IconButton label="Cancel" onClick={onCancel}>
              <CloseIcon size={16} />
            </IconButton>
            <button
              type="submit"
              aria-label="Save task"
              title="Save"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white hover:opacity-90"
            >
              <CheckIcon size={16} />
            </button>
          </div>
        </div>
      </form>
    </li>
  )
}
