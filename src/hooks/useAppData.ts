import { useCallback } from 'react'
import * as taskOps from '../lib/tasks'
import { STORAGE_KEYS } from '../lib/storage'
import { DEFAULT_SETTINGS, type FocusSession, type Priority, type Settings, type Task } from '../lib/types'
import { parseSessions, parseSettings, parseTasks } from '../lib/validate'
import { useStoredState } from './useStoredState'

const parseActive = (v: unknown) => (typeof v === 'string' ? v : null)

export interface BackupFile {
  app: 'focusly'
  version: 1
  exportedAt: string
  tasks: Task[]
  sessions: FocusSession[]
  settings: Settings
}

/** All persistent app data plus the operations that change it. */
export function useAppData() {
  const [tasks, setTasks] = useStoredState<Task[]>(STORAGE_KEYS.tasks, [], parseTasks)
  const [sessions, setSessions] = useStoredState<FocusSession[]>(STORAGE_KEYS.sessions, [], parseSessions)
  const [settings, setSettings] = useStoredState<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS, parseSettings)
  const [activeTaskId, setActiveTaskId] = useStoredState<string | null>(STORAGE_KEYS.activeTask, null, parseActive)

  const addTask = useCallback(
    (input: { title: string; date: string; priority: Priority; estimate: number }) => setTasks((t) => taskOps.addTask(t, input)),
    [setTasks],
  )
  const updateTask = useCallback(
    (id: string, patch: Partial<Omit<Task, 'id'>>) => setTasks((t) => taskOps.updateTask(t, id, patch)),
    [setTasks],
  )
  const toggleTask = useCallback(
    (id: string) => {
      setTasks((t) => taskOps.toggleDone(t, id))
      // Finishing the task you're focusing on clears the selection.
      setActiveTaskId((cur) => (cur === id ? null : cur))
    },
    [setTasks, setActiveTaskId],
  )
  const deleteTask = useCallback(
    (id: string) => {
      setTasks((t) => taskOps.deleteTask(t, id))
      setActiveTaskId((cur) => (cur === id ? null : cur))
    },
    [setTasks, setActiveTaskId],
  )
  const moveTask = useCallback((id: string, dir: -1 | 1) => setTasks((t) => taskOps.moveTask(t, id, dir)), [setTasks])
  const sortByPriority = useCallback((date: string) => setTasks((t) => taskOps.sortByPriority(t, date)), [setTasks])
  const carryOver = useCallback((today: string) => setTasks((t) => taskOps.carryOver(t, today)), [setTasks])

  const addSession = useCallback(
    (s: FocusSession) => setSessions((list) => (list.some((x) => x.id === s.id) ? list : [...list, s])),
    [setSessions],
  )

  const exportData = useCallback((): BackupFile => {
    return { app: 'focusly', version: 1, exportedAt: new Date().toISOString(), tasks, sessions, settings }
  }, [tasks, sessions, settings])

  /** Replaces all data with a backup. Throws with a readable message if the file is not valid. */
  const importData = useCallback(
    (raw: unknown) => {
      const data = raw as Partial<BackupFile>
      if (!data || data.app !== 'focusly') throw new Error('This file is not a Focusly backup.')
      const t = parseTasks(data.tasks)
      const s = parseSessions(data.sessions)
      if (!t || !s) throw new Error('The backup file is damaged.')
      setTasks(t)
      setSessions(s)
      setSettings(parseSettings(data.settings))
      setActiveTaskId(null)
    },
    [setTasks, setSessions, setSettings, setActiveTaskId],
  )

  return {
    tasks,
    sessions,
    settings,
    setSettings,
    activeTaskId,
    setActiveTaskId,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    moveTask,
    sortByPriority,
    carryOver,
    addSession,
    exportData,
    importData,
  }
}
