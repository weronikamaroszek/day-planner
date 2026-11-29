import { useEffect, useMemo, useState } from 'react'
import type { PlannerStorage } from './plannerStorage'
import { STORAGE_KEY } from './constants'
import { syncTaskEmoji } from './taskEmoji'
import { syncTaskTitle } from './taskTitle'
import { createTaskId, readStore } from './store'
import type { NotebookTask, PlanTask, Store } from './types'
import { t } from '../i18n'

type PlannerStoreOptions = {
  storage: PlannerStorage
  todayKey: string
  tomorrowKey: string
  /** Shows a short message to the user, for example "Pinned for each new day". */
  notify: (message: string) => void
}

/**
 * All saved tasks: the "All tasks" list (notebook) and the plan for each day.
 * Changes are saved to storage automatically. Pinned routines are added to
 * today's and tomorrow's plan whenever those plans are missing them.
 */
export function usePlannerStore({ storage, todayKey, tomorrowKey, notify }: PlannerStoreOptions) {
  const [store, setStore] = useState<Store>(() => readStore(storage))
  const pinnedIds = new Set(store.notebook.filter((task) => task.pinned).map((task) => task.id))
  /** A daily task is a plan task that comes from a pinned "All tasks" item. */
  const isDailyTask = (task: PlanTask) =>
    Boolean(task.notebookTaskId && pinnedIds.has(task.notebookTaskId))
  const pinnedTasks = store.notebook.filter((task) => task.pinned)
  const tomorrowTasks = store.plans[tomorrowKey] ?? []
  const isPlannedForTomorrow = (template: NotebookTask) =>
    tomorrowTasks.some((task) => task.notebookTaskId === template.id)
  /** "All tasks" items that are not pinned and not yet in tomorrow's plan. */
  const unplannedNotebook = store.notebook.filter(
    (template) => !template.pinned && !isPlannedForTomorrow(template),
  )
  /** Days to show in History: past days with tasks, and today once something is done. Newest first. */
  const historyDates = useMemo(
    () =>
      Object.keys(store.plans)
        .filter(
          (key) =>
            store.plans[key].length > 0 &&
            (key < todayKey ||
              (key === todayKey && store.plans[key].some((task) => task.completed))),
        )
        .sort((a, b) => b.localeCompare(a)),
    [store.plans, todayKey],
  )
  useEffect(() => {
    storage.setItem(STORAGE_KEY, JSON.stringify(store))
  }, [storage, store])
  useEffect(() => {
    setStore((current) => {
      let changed = false
      const plans = { ...current.plans }
      for (const key of [todayKey, tomorrowKey]) {
        const items = plans[key] ?? []
        const alreadyPlanned = new Set(items.map((task) => task.notebookTaskId).filter(Boolean))
        const additions = current.notebook
          .filter((task) => task.pinned && !alreadyPlanned.has(task.id))
          .map((task) => ({
            id: createTaskId(),
            title: task.title,
            emoji: task.emoji,
            completed: false,
            notebookTaskId: task.id,
          }))
        if (additions.length) {
          plans[key] = [...items, ...additions]
          changed = true
        }
      }
      return changed ? { ...current, plans } : current
    })
  }, [todayKey, tomorrowKey, store.notebook])
  function updatePlan(key: string, update: (items: PlanTask[]) => PlanTask[]) {
    setStore((current) => ({
      ...current,
      plans: { ...current.plans, [key]: update(current.plans[key] ?? []) },
    }))
  }
  function addNotebookTask(template: NotebookTask, targetKey = tomorrowKey) {
    const targetTasks = store.plans[targetKey] ?? []
    if (targetTasks.some((task) => task.notebookTaskId === template.id)) {
      notify(t.toast.alreadyInPlan)
      return
    }
    const newPlanTask: PlanTask = {
      id: createTaskId(),
      title: template.title,
      emoji: template.emoji,
      completed: false,
      ...(template.pinned ? { notebookTaskId: template.id } : {}),
    }
    setStore((current) => ({
      ...current,
      notebook: template.pinned
        ? current.notebook
        : current.notebook.filter((task) => task.id !== template.id),
      plans: { ...current.plans, [targetKey]: [...(current.plans[targetKey] ?? []), newPlanTask] },
    }))
    const forToday = targetKey === todayKey
    if (template.pinned)
      notify(forToday ? t.toast.routineAddedToToday : t.toast.routineAddedToTomorrow)
    else notify(forToday ? t.toast.movedToToday : t.toast.movedToTomorrow)
  }
  function togglePinned(task: NotebookTask) {
    const nextPinned = !task.pinned
    setStore((current) => ({
      ...current,
      notebook: current.notebook.map((item) =>
        item.id === task.id ? { ...item, pinned: nextPinned } : item,
      ),
    }))
    notify(nextPinned ? t.toast.pinned : t.toast.unpinned)
  }
  function togglePlanPin(task: PlanTask) {
    const linkedTask = task.notebookTaskId
      ? store.notebook.find((item) => item.id === task.notebookTaskId)
      : undefined
    if (linkedTask?.pinned) {
      togglePinned(linkedTask)
      return
    }
    const routine: NotebookTask = {
      ...(linkedTask ?? { id: createTaskId() }),
      title: task.title,
      emoji: task.emoji,
      pinned: true,
    }
    setStore((current) => {
      const notebook = current.notebook.some((item) => item.id === routine.id)
        ? current.notebook.map((item) => (item.id === routine.id ? routine : item))
        : [routine, ...current.notebook]
      const plans = { ...current.plans }
      for (const key of [todayKey, tomorrowKey]) {
        const items = [...(plans[key] ?? [])]
        const linkedIndex = items.findIndex((item) => item.notebookTaskId === routine.id)
        if (linkedIndex >= 0) continue
        const matchingIndex = items.findIndex(
          (item) =>
            item.title.trim().toLowerCase() === task.title.trim().toLowerCase() &&
            item.emoji === task.emoji,
        )
        if (matchingIndex >= 0) {
          items[matchingIndex] = { ...items[matchingIndex], notebookTaskId: routine.id }
        } else {
          items.push({ ...task, id: createTaskId(), completed: false, notebookTaskId: routine.id })
        }
        plans[key] = items
      }
      return { ...current, notebook, plans }
    })
    notify(t.toast.pinnedFromPlan)
  }
  function removeNotebookTask(task: NotebookTask) {
    setStore((current) => ({
      ...current,
      notebook: current.notebook.filter((item) => item.id !== task.id),
      plans: {
        ...current.plans,
        [tomorrowKey]: (current.plans[tomorrowKey] ?? []).filter(
          (item) => item.notebookTaskId !== task.id,
        ),
      },
    }))
    notify(t.toast.removedFromAllTasks)
  }
  /** Also renames its not-done copies in today's and future plans. */
  function renameNotebookTask(taskId: string, title: string) {
    setStore((current) => syncTaskTitle(current, taskId, title, todayKey))
  }
  function reorderTask(sourceId: string, targetId: string, key: string) {
    updatePlan(key, (items) => {
      const sourceIndex = items.findIndex((task) => task.id === sourceId)
      const targetIndex = items.findIndex((task) => task.id === targetId)
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return items
      if (
        isDailyTask(items[sourceIndex]) !== isDailyTask(items[targetIndex]) ||
        items[sourceIndex].completed !== items[targetIndex].completed
      )
        return items
      const next = [...items]
      const [moved] = next.splice(sourceIndex, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }
  function reorderNotebook(sourceId: string, targetId: string) {
    setStore((current) => {
      const source = current.notebook.find((task) => task.id === sourceId)
      const target = current.notebook.find((task) => task.id === targetId)
      if (!source || !target || source.pinned !== target.pinned || sourceId === targetId)
        return current
      const next = [...current.notebook]
      const sourceIndex = next.findIndex((task) => task.id === sourceId)
      const targetIndex = next.findIndex((task) => task.id === targetId)
      const [moved] = next.splice(sourceIndex, 1)
      next.splice(targetIndex, 0, moved)
      return { ...current, notebook: next }
    })
  }
  function addHistoryTaskToAllTasks(task: PlanTask, historyKey: string) {
    const alreadyInAllTasks = store.notebook.some(
      (item) => item.title.trim().toLocaleLowerCase() === task.title.trim().toLocaleLowerCase(),
    )
    const notebookTask: NotebookTask = {
      id: createTaskId(),
      title: task.title,
      emoji: task.emoji,
      pinned: false,
    }
    setStore((current) => {
      const plans = { ...current.plans }
      const remaining = (plans[historyKey] ?? []).filter((item) => item.id !== task.id)
      if (remaining.length) plans[historyKey] = remaining
      else delete plans[historyKey]
      return {
        ...current,
        notebook: alreadyInAllTasks ? current.notebook : [notebookTask, ...current.notebook],
        plans,
      }
    })
    notify(alreadyInAllTasks ? t.toast.movedToAllTasks : t.toast.addedToAllTasks)
  }

  function addNotebookItem(title: string, pinned: boolean) {
    const text = title.trim()
    if (!text) return
    setStore((current) => ({
      ...current,
      notebook: [{ id: createTaskId(), title: text, emoji: '', pinned }, ...current.notebook],
    }))
    notify(pinned ? t.toast.addedToRoutines : t.toast.savedToList)
  }
  function addPlanTask(key: string, title: string) {
    const text = title.trim()
    if (!text) return
    updatePlan(key, (items) => [
      ...items,
      { id: createTaskId(), title: text, emoji: '', completed: false },
    ])
    notify(key === tomorrowKey ? t.toast.addedToTomorrow : t.toast.addedToToday)
  }
  function togglePlanTask(key: string, id: string) {
    updatePlan(key, (items) =>
      items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)),
    )
  }
  function removePlanTask(key: string, id: string) {
    updatePlan(key, (items) => items.filter((item) => item.id !== id))
  }
  function renamePlanTask(key: string, id: string, title: string) {
    updatePlan(key, (items) => items.map((item) => (item.id === id ? { ...item, title } : item)))
  }

  /**
   * Saves an edited "All tasks" item. The name goes to its not-done copies in today's and
   * future plans, and the emoji to all of today's and future copies.
   */
  function updateNotebookTask(
    id: string,
    { title, emoji, pinned }: { title: string; emoji: string; pinned: boolean },
  ) {
    setStore((current) => {
      const withPin = {
        ...current,
        notebook: current.notebook.map((task) => (task.id === id ? { ...task, pinned } : task)),
      }
      return syncTaskEmoji(syncTaskTitle(withPin, id, title, todayKey), id, emoji, todayKey)
    })
    notify(t.toast.taskUpdated)
  }
  /**
   * Saves an edited plan task. The name stays in this day only, because a day can mean
   * something different; the emoji is also copied to the linked "All tasks" item and its copies.
   */
  function updatePlanTask(
    key: string,
    id: string,
    { title, emoji }: { title: string; emoji: string },
  ) {
    setStore((current) => {
      const items = current.plans[key] ?? []
      const editedTask = items.find((task) => task.id === id)
      const updated = {
        ...current,
        plans: {
          ...current.plans,
          [key]: items.map((task) => (task.id === id ? { ...task, title, emoji } : task)),
        },
      }
      return syncTaskEmoji(updated, editedTask?.notebookTaskId, emoji, todayKey)
    })
    notify(t.toast.planUpdated)
  }

  return {
    store,
    pinnedTasks,
    unplannedNotebook,
    historyDates,
    isDailyTask,
    isPlannedForTomorrow,
    addNotebookItem,
    addPlanTask,
    togglePlanTask,
    removePlanTask,
    renamePlanTask,
    addNotebookTask,
    togglePinned,
    togglePlanPin,
    removeNotebookTask,
    renameNotebookTask,
    reorderTask,
    reorderNotebook,
    addHistoryTaskToAllTasks,
    updateNotebookTask,
    updatePlanTask,
  }
}

export type Planner = ReturnType<typeof usePlannerStore>
