import { formatClock } from '../lib/date'
import type { TimerState } from '../lib/timer'
import { MODE_LABEL, type Task, type TimerMode } from '../lib/types'
import { PauseIcon, PlayIcon, ResetIcon, SkipIcon } from './icons'
import { Card, IconButton, SegmentedControl, cx } from './ui'

const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface Props {
  timer: TimerState
  remainingMs: number
  progress: number
  nextMode: TimerMode
  activeTask: Task | null
  pomodorosToday: number
  dailyGoal: number
  longBreakInterval: number
  onToggle: () => void
  onReset: () => void
  onSkip: () => void
  onModeChange: (m: TimerMode) => void
  onClearTask: () => void
}

export function TimerPanel(p: Props) {
  const { timer } = p
  const running = timer.status === 'running'
  const statusText = running ? (timer.mode === 'focus' ? 'Focusing' : 'On a break') : timer.status === 'paused' ? 'Paused' : 'Ready'
  const startLabel = running ? 'Pause' : timer.status === 'paused' ? 'Resume' : 'Start'
  const cyclePos = timer.mode === 'long' ? p.longBreakInterval : timer.cycleCount % p.longBreakInterval

  return (
    <Card className="flex flex-col items-center px-4 py-6 sm:px-8 sm:py-10">
      <SegmentedControl
        label="Timer mode"
        value={timer.mode}
        onChange={p.onModeChange}
        options={(['focus', 'short', 'long'] as const).map((m) => ({ value: m, label: MODE_LABEL[m] }))}
      />

      {/* Progress ring with the clock in the middle */}
      <div className="relative my-8 aspect-square w-full max-w-[18rem]">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="2.5" className="stroke-line" />
          <circle
            cx="50"
            cy="50"
            r={RADIUS}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="stroke-accent transition-[stroke-dashoffset] duration-300 ease-linear"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, p.progress)))}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            className="text-6xl font-light tabular-nums tracking-tight sm:text-7xl"
            role="timer"
            aria-live="off"
            aria-label={`${formatClock(p.remainingMs)} remaining`}
          >
            {formatClock(p.remainingMs)}
          </div>
          <div className={cx('mt-2 text-sm font-medium', running ? 'text-accent' : 'text-muted')}>{statusText}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <IconButton label="Reset" onClick={p.onReset} className="h-11 w-11 rounded-full" disabled={timer.status === 'idle'}>
          <ResetIcon size={20} />
        </IconButton>
        <button
          type="button"
          onClick={p.onToggle}
          className="inline-flex h-14 min-w-36 items-center justify-center gap-2 rounded-full bg-accent px-8 text-base font-semibold text-white transition-colors hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-keyshortcuts="Space"
        >
          {running ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          {startLabel}
        </button>
        <IconButton label={`Skip to ${MODE_LABEL[p.nextMode].toLowerCase()}`} onClick={p.onSkip} className="h-11 w-11 rounded-full">
          <SkipIcon size={20} />
        </IconButton>
      </div>

      {/* Current task */}
      <div className="mt-8 w-full max-w-sm text-center">
        {timer.mode === 'focus' ? (
          p.activeTask ? (
            <div className="text-sm">
              <span className="text-muted">Working on</span>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="truncate font-medium">{p.activeTask.title}</span>
                <button type="button" onClick={p.onClearTask} className="shrink-0 text-xs text-muted underline-offset-2 hover:text-ink hover:underline">
                  clear
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted">Pick a task from your list to track time against it.</p>
          )
        ) : (
          <p className="text-sm text-muted">Step away from the screen for a moment.</p>
        )}
      </div>

      {/* Today's count */}
      <div className="mt-6 flex flex-col items-center gap-2 text-xs text-muted">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: p.longBreakInterval }, (_, i) => (
            <span key={i} className={cx('h-1.5 w-6 rounded-full', i < cyclePos ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>
        <span>
          {p.pomodorosToday} of {p.dailyGoal} pomodoros today
        </span>
      </div>
    </Card>
  )
}
