import type { PlannerStorage } from '../plannerStorage.js'
import { STORAGE_KEY } from './constants'
import type { Store } from './types'

export function createTaskId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Local Wi-Fi previews use HTTP, where randomUUID is unavailable.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function starterStore(): Store {
  return { notebook: [], plans: {} }
}

export function readStore(storage: PlannerStorage): Store {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    if (saved) {
      const data = JSON.parse(saved) as {
        notebook?: Array<{ id: string; title: string; emoji?: string; pinned?: boolean }>
        inbox?: Array<{ id: string; title: string; emoji?: string; pinned?: boolean }>
        plans?: Record<
          string,
          Array<{
            id: string
            title: string
            emoji?: string
            completed?: boolean
            notebookTaskId?: string
          }>
        >
      }
      const notebook = (data.notebook ?? data.inbox ?? []).map((task) => ({
        id: task.id,
        title: task.title,
        emoji: task.emoji ?? '',
        pinned: Boolean(task.pinned),
      }))
      const plans = Object.fromEntries(
        Object.entries(data.plans ?? {}).map(([key, tasks]) => [
          key,
          tasks.map((task) => ({
            id: task.id,
            title: task.title,
            emoji: task.emoji ?? '',
            completed: Boolean(task.completed),
            ...(task.notebookTaskId ? { notebookTaskId: task.notebookTaskId } : {}),
          })),
        ]),
      )
      return { notebook, plans }
    }
  } catch {
    /* Start fresh if local browser storage is unavailable. */
  }
  return starterStore()
}
