import type { PlannerStorage } from './plannerStorage'
// The ".ts" ending lets the Node tests load this file directly (tsconfig allows it).
import { STORAGE_KEY, UNREADABLE_STORAGE_KEY } from './constants.ts'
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

/**
 * Copies saved planner data that could not be read to its own key before the planner
 * starts empty, so the next save does not erase it and it can still be recovered.
 * The first copy is kept: a later failure must not replace the oldest data.
 */
function keepUnreadableCopy(storage: PlannerStorage, saved: string) {
  try {
    if (storage.getItem(UNREADABLE_STORAGE_KEY) === null)
      storage.setItem(UNREADABLE_STORAGE_KEY, saved)
  } catch {
    /* Storage is full or blocked; nothing more can be kept. */
  }
}

export function readStore(storage: PlannerStorage): Store {
  let saved: string | null = null
  try {
    saved = storage.getItem(STORAGE_KEY)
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
    // Start fresh if storage is unavailable or the saved data cannot be read.
    if (saved) keepUnreadableCopy(storage, saved)
  }
  return starterStore()
}
