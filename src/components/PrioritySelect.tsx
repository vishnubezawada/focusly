import type { Priority } from '../lib/types'
import { cx } from './ui'

export const PRIORITY_LABEL: Record<Priority, string> = { high: 'High', medium: 'Medium', low: 'Low' }
export const PRIORITY_DOT: Record<Priority, string> = {
  high: 'bg-red-500',
  medium: 'bg-amber-400',
  low: 'bg-stone-300 dark:bg-stone-600',
}

const selectClass =
  'h-8 rounded-lg border border-line bg-surface px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-accent'

export function PrioritySelect({ value, onChange, className }: { value: Priority; onChange: (p: Priority) => void; className?: string }) {
  return (
    <select aria-label="Priority" value={value} onChange={(e) => onChange(e.target.value as Priority)} className={cx(selectClass, className)}>
      <option value="high">High priority</option>
      <option value="medium">Medium priority</option>
      <option value="low">Low priority</option>
    </select>
  )
}

export function EstimateSelect({ value, onChange, className }: { value: number; onChange: (n: number) => void; className?: string }) {
  return (
    <select
      aria-label="Estimated pomodoros"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cx(selectClass, className)}
    >
      <option value={0}>No estimate</option>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <option key={n} value={n}>
          {n} {n === 1 ? 'pomodoro' : 'pomodoros'}
        </option>
      ))}
    </select>
  )
}

export function PriorityDot({ priority }: { priority: Priority }) {
  return (
    <span className="inline-flex items-center" title={`${PRIORITY_LABEL[priority]} priority`}>
      <span className={cx('h-2 w-2 rounded-full', PRIORITY_DOT[priority])} aria-hidden="true" />
      <span className="sr-only">{PRIORITY_LABEL[priority]} priority</span>
    </span>
  )
}
