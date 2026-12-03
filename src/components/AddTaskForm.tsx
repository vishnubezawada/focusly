import { useState, type FormEvent } from 'react'
import type { Priority } from '../lib/types'
import { PlusIcon } from './icons'
import { EstimateSelect, PrioritySelect } from './PrioritySelect'

export function AddTaskForm({ onAdd }: { onAdd: (input: { title: string; priority: Priority; estimate: number }) => void }) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [estimate, setEstimate] = useState(1)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd({ title, priority, estimate })
    setTitle('')
  }

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-bg/50 p-2">
      <div className="flex items-center gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task…"
          aria-label="New task"
          maxLength={200}
          className="h-9 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-sm placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          aria-label="Add task"
          title="Add task"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition-opacity hover:opacity-90 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <PlusIcon size={18} />
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-2 px-1 pb-0.5">
        <PrioritySelect value={priority} onChange={setPriority} />
        <EstimateSelect value={estimate} onChange={setEstimate} />
      </div>
    </form>
  )
}
