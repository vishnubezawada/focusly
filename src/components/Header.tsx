import { SettingsIcon } from './icons'
import { IconButton, SegmentedControl } from './ui'

export type View = 'focus' | 'stats'

export function Header({ view, onViewChange, onOpenSettings }: {
  view: View
  onViewChange: (v: View) => void
  onOpenSettings: () => void
}) {
  return (
    <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-4 sm:py-6">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-accent transition-colors" aria-hidden="true" />
        <span className="text-lg font-semibold tracking-tight">Focusly</span>
      </div>
      <SegmentedControl
        label="View"
        value={view}
        onChange={onViewChange}
        options={[
          { value: 'focus', label: 'Focus' },
          { value: 'stats', label: 'Stats' },
        ]}
      />
      <IconButton label="Settings" onClick={onOpenSettings}>
        <SettingsIcon size={20} />
      </IconButton>
    </header>
  )
}
