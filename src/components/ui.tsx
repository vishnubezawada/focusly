/** Small shared building blocks so every screen uses the same styles. */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx('rounded-2xl border border-line bg-surface', className)}>{children}</section>
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string }

export function IconButton({ label, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-ink',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-30',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Button({
  variant = 'secondary',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-40',
        variant === 'primary' && 'bg-accent text-white hover:opacity-90',
        variant === 'secondary' && 'border border-line bg-surface text-ink hover:bg-bg',
        variant === 'danger' && 'border border-line bg-surface text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30',
        className,
      )}
      {...rest}
    />
  )
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="tablist" aria-label={label} className={cx('inline-flex rounded-xl bg-ink/5 p-1', className)}>
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(o.value)}
            className={cx(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent',
              selected ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function DayNav({ label, sub, onPrev, onNext, onToday, isToday }: {
  label: string
  sub?: string
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  isToday: boolean
}) {
  return (
    <div className="flex items-center gap-1">
      <IconButton label="Previous day" onClick={onPrev}>
        <ChevronLeftIcon />
      </IconButton>
      <div className="min-w-0 px-1 text-center">
        <div className="text-sm font-semibold">{label}</div>
        {sub && <div className="truncate text-xs text-muted">{sub}</div>}
      </div>
      <IconButton label="Next day" onClick={onNext}>
        <ChevronRightIcon />
      </IconButton>
      {!isToday && (
        <button type="button" onClick={onToday} className="ml-1 rounded-md px-2 py-1 text-xs font-medium text-accent hover:bg-accent-soft">
          Today
        </button>
      )}
    </div>
  )
}
