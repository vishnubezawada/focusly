import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { notificationsSupported, requestNotificationPermission } from '../lib/notify'
import { playChime, unlockAudio } from '../lib/sound'
import type { Settings } from '../lib/types'
import { CloseIcon } from './icons'
import { Button, IconButton, cx } from './ui'

interface Props {
  open: boolean
  onClose: () => void
  settings: Settings
  onChange: (s: Settings) => void
  onExport: () => void
  onImport: (raw: unknown) => void
  onClearAll: () => void
}

export function SettingsDialog({ open, onClose, settings, onChange, onExport, onImport, onClearAll }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  // Clear old messages each time the dialog opens.
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (open) {
      setMessage(null)
      setConfirmClear(false)
    }
  }

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value })

  const toggleNotifications = async (on: boolean) => {
    if (!on) return set('notifications', false)
    const ok = await requestNotificationPermission()
    if (ok) set('notifications', true)
    else setMessage('Notifications are blocked. Allow them in your browser’s site settings, then try again.')
  }

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      onImport(JSON.parse(await file.text()))
      setMessage('Backup restored.')
    } catch (err) {
      setMessage(err instanceof Error && err.message.includes('Focusly') ? err.message : 'Could not read that file. Is it a Focusly backup?')
    }
  }

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-line bg-surface p-0 text-ink"
    >
      <div className="max-h-[85vh] overflow-y-auto p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <IconButton label="Close settings" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </div>

        <Section title="Timer (minutes)">
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="Focus" value={settings.focusMinutes} min={1} max={180} onChange={(v) => set('focusMinutes', v)} />
            <NumberField label="Short break" value={settings.shortBreakMinutes} min={1} max={60} onChange={(v) => set('shortBreakMinutes', v)} />
            <NumberField label="Long break" value={settings.longBreakMinutes} min={1} max={90} onChange={(v) => set('longBreakMinutes', v)} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <NumberField label="Long break after" suffix="focus sessions" value={settings.longBreakInterval} min={1} max={12} onChange={(v) => set('longBreakInterval', v)} />
            <NumberField label="Daily goal" suffix="pomodoros" value={settings.dailyGoal} min={1} max={24} onChange={(v) => set('dailyGoal', v)} />
          </div>
        </Section>

        <Section title="Automation">
          <Toggle label="Start breaks automatically" checked={settings.autoStartBreaks} onChange={(v) => set('autoStartBreaks', v)} />
          <Toggle label="Start focus automatically after a break" checked={settings.autoStartFocus} onChange={(v) => set('autoStartFocus', v)} />
        </Section>

        <Section title="Alerts">
          <Toggle label="Sound when a session ends" checked={settings.sound} onChange={(v) => set('sound', v)} />
          <div className={cx('flex items-center gap-3 py-2', !settings.sound && 'opacity-40')}>
            <label htmlFor="volume" className="w-16 text-sm text-muted">
              Volume
            </label>
            <input
              id="volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              disabled={!settings.sound}
              onChange={(e) => set('volume', Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <Button
              disabled={!settings.sound}
              onClick={() => {
                unlockAudio()
                setTimeout(() => playChime(settings.volume), 50)
              }}
            >
              Test
            </Button>
          </div>
          {notificationsSupported() && (
            <Toggle
              label="Desktop notification when the tab is in the background"
              checked={settings.notifications}
              onChange={(v) => void toggleNotifications(v)}
            />
          )}
        </Section>

        <Section title="Your data">
          <p className="mb-3 text-xs text-muted">
            Everything is stored in this browser only. Export a backup to move it to another device or browser.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onExport}>Export backup</Button>
            <Button onClick={() => fileRef.current?.click()}>Import backup</Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
            {confirmClear ? (
              <Button
                variant="danger"
                onClick={() => {
                  onClearAll()
                  setConfirmClear(false)
                  setMessage('All data deleted.')
                }}
              >
                Yes, delete everything
              </Button>
            ) : (
              <Button variant="danger" onClick={() => setConfirmClear(true)}>
                Delete all data
              </Button>
            )}
          </div>
        </Section>

        {message && (
          <p role="status" className="mt-2 rounded-lg bg-bg px-3 py-2 text-sm">
            {message}
          </p>
        )}

        <p className="mt-5 text-xs text-muted">
          Shortcut: press <kbd className="rounded border border-line px-1">Space</kbd> to start or pause.
        </p>
      </div>
    </dialog>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-4 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {children}
    </section>
  )
}

function NumberField({ label, value, min, max, suffix, onChange }: {
  label: string
  value: number
  min: number
  max: number
  suffix?: string
  onChange: (v: number) => void
}) {
  // Local text state so the user can clear the box while typing; committed on blur.
  const [text, setText] = useState(String(value))
  const [prev, setPrev] = useState(value)
  if (prev !== value) {
    setPrev(value)
    setText(String(value))
  }
  const commit = () => {
    const n = Math.round(Number(text))
    if (!Number.isFinite(n) || text.trim() === '') return setText(String(value))
    const clamped = Math.min(max, Math.max(min, n))
    setText(String(clamped))
    if (clamped !== value) onChange(clamped)
  }
  return (
    <label className="block">
      <span className="text-xs text-muted">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
        className="mt-1 h-9 w-full rounded-lg border border-line bg-surface px-2 text-sm tabular-nums focus-visible:outline-2 focus-visible:outline-accent"
      />
      {suffix && <span className="mt-1 block text-[11px] text-muted">{suffix}</span>}
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span className="text-sm">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
          checked ? 'bg-accent' : 'bg-line',
        )}
      >
        <span className={cx('absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', checked && 'translate-x-4')} />
      </button>
    </label>
  )
}
