import { useCallback, useEffect, useMemo, useState } from 'react'
import { Header, type View } from './components/Header'
import { SettingsDialog } from './components/SettingsDialog'
import { StatsView } from './components/StatsView'
import { TaskPanel } from './components/TaskPanel'
import { TimerPanel } from './components/TimerPanel'
import { useAppData } from './hooks/useAppData'
import { usePomodoro } from './hooks/usePomodoro'
import { useToday } from './hooks/useToday'
import { formatClock } from './lib/date'
import { totalsByTask } from './lib/stats'
import { clearAll } from './lib/storage'
import { overdueTasks } from './lib/tasks'
import { MODE_LABEL } from './lib/types'

export default function App() {
  const data = useAppData()
  const today = useToday()
  const [view, setView] = useState<View>('focus')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [planDate, setPlanDate] = useState(today)
  const [statsDate, setStatsDate] = useState(today)

  // When midnight passes, move the views to the new day.
  const [prevToday, setPrevToday] = useState(today)
  if (prevToday !== today) {
    setPrevToday(today)
    setPlanDate(today)
    setStatsDate(today)
  }

  const activeTask = useMemo(
    () => data.tasks.find((t) => t.id === data.activeTaskId && !t.done) ?? null,
    [data.tasks, data.activeTaskId],
  )

  const pomodoro = usePomodoro({ settings: data.settings, activeTask, onFocusRecorded: data.addSession })
  const { timer, remainingMs, toggle } = pomodoro

  const totals = useMemo(() => totalsByTask(data.sessions), [data.sessions])
  const pomodorosToday = useMemo(
    () => data.sessions.filter((s) => s.date === today && s.completed).length,
    [data.sessions, today],
  )

  // Show the countdown in the browser tab.
  useEffect(() => {
    document.title = timer.status === 'idle' ? 'Focusly' : `${formatClock(remainingMs)} · ${MODE_LABEL[timer.mode]} — Focusly`
  }, [timer.status, timer.mode, remainingMs])

  // Space bar starts/pauses, unless typing or a dialog is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || settingsOpen) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, button, [contenteditable="true"], dialog')) return
      e.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, settingsOpen])

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(data.exportData(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `focusly-backup-${today}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [data, today])

  const clearEverything = useCallback(() => {
    clearAll()
    window.location.reload()
  }, [])

  return (
    <div className="mode-scope min-h-full" data-mode={timer.mode}>
      <Header view={view} onViewChange={setView} onOpenSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto max-w-5xl px-4 pb-16">
        {view === 'focus' ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6">
            <TimerPanel
              timer={timer}
              remainingMs={remainingMs}
              progress={pomodoro.progress}
              nextMode={pomodoro.nextMode}
              activeTask={activeTask}
              pomodorosToday={pomodorosToday}
              dailyGoal={data.settings.dailyGoal}
              longBreakInterval={data.settings.longBreakInterval}
              onToggle={toggle}
              onReset={pomodoro.reset}
              onSkip={pomodoro.skip}
              onModeChange={pomodoro.setMode}
              onClearTask={() => data.setActiveTaskId(null)}
            />
            <TaskPanel
              tasks={data.tasks}
              totals={totals}
              today={today}
              date={planDate}
              onDateChange={setPlanDate}
              activeTaskId={activeTask?.id ?? null}
              overdueCount={overdueTasks(data.tasks, today).length}
              onSelect={data.setActiveTaskId}
              onAdd={data.addTask}
              onToggle={data.toggleTask}
              onUpdate={data.updateTask}
              onDelete={data.deleteTask}
              onMove={data.moveTask}
              onSortByPriority={data.sortByPriority}
              onCarryOver={() => data.carryOver(today)}
            />
          </div>
        ) : (
          <StatsView
            tasks={data.tasks}
            sessions={data.sessions}
            today={today}
            date={statsDate}
            dailyGoal={data.settings.dailyGoal}
            onDateChange={setStatsDate}
          />
        )}
      </main>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={data.settings}
        onChange={data.setSettings}
        onExport={exportBackup}
        onImport={data.importData}
        onClearAll={clearEverything}
      />
    </div>
  )
}
