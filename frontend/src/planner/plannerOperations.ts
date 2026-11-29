import type { NotebookTask, PlanTask, Store } from './types'

// Pure functions: each takes the newest planner and returns a new one, without React.
// They check that newest planner first, so a quick double click cannot add a task twice.
// New ids are passed in, because creating them is not part of the rule.

const sameTitle = (a: string, b: string) =>
  a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase()

/**
 * Puts an "All tasks" item into a day's plan. A pinned item stays in the list and is
 * linked to its copy; any other item moves out of the list into the plan.
 */
export function addNotebookTaskToPlan(
  store: Store,
  templateId: string,
  dayKey: string,
  newTaskId: string,
): Store {
  const template = store.notebook.find((task) => task.id === templateId)
  const dayTasks = store.plans[dayKey] ?? []
  if (!template || dayTasks.some((task) => task.notebookTaskId === templateId)) return store
  const planTask: PlanTask = {
    id: newTaskId,
    title: template.title,
    emoji: template.emoji,
    completed: false,
    ...(template.pinned ? { notebookTaskId: template.id } : {}),
  }
  return {
    ...store,
    notebook: template.pinned
      ? store.notebook
      : store.notebook.filter((task) => task.id !== templateId),
    plans: { ...store.plans, [dayKey]: [...dayTasks, planTask] },
  }
}

/**
 * Makes a plan task a pinned routine and links it in each of the given days' plans:
 * a copy with the same name and emoji is linked, otherwise a new copy is added.
 * A task that already belongs to a pinned routine is left as it is.
 */
export function pinPlanTask(
  store: Store,
  taskId: string,
  dayKeys: string[],
  newRoutineId: string,
): Store {
  const task = dayKeys.flatMap((key) => store.plans[key] ?? []).find((item) => item.id === taskId)
  if (!task) return store
  const linked = task.notebookTaskId
    ? store.notebook.find((item) => item.id === task.notebookTaskId)
    : undefined
  if (linked?.pinned) return store
  const routine: NotebookTask = {
    ...(linked ?? { id: newRoutineId }),
    title: task.title,
    emoji: task.emoji,
    pinned: true,
  }
  const notebook = linked
    ? store.notebook.map((item) => (item.id === routine.id ? routine : item))
    : [routine, ...store.notebook]
  const plans = { ...store.plans }
  for (const key of dayKeys) {
    const items = [...(plans[key] ?? [])]
    if (items.some((item) => item.notebookTaskId === routine.id)) continue
    const matchingIndex = items.findIndex(
      (item) => sameTitle(item.title, task.title) && item.emoji === task.emoji,
    )
    if (matchingIndex >= 0) {
      items[matchingIndex] = { ...items[matchingIndex], notebookTaskId: routine.id }
    } else {
      // One new id per day, made from the routine's id so the function stays pure.
      items.push({
        ...task,
        id: `${newRoutineId}-${key}`,
        completed: false,
        notebookTaskId: routine.id,
      })
    }
    plans[key] = items
  }
  return { ...store, notebook, plans }
}

/**
 * Moves an unfinished task from a past day back to "All tasks". If a task with the same
 * name is already there, it is only removed from that day.
 */
export function moveHistoryTaskToAllTasks(
  store: Store,
  taskId: string,
  historyKey: string,
  newNotebookId: string,
): Store {
  const dayTasks = store.plans[historyKey] ?? []
  const task = dayTasks.find((item) => item.id === taskId)
  if (!task) return store
  const alreadyInAllTasks = store.notebook.some((item) => sameTitle(item.title, task.title))
  const plans = { ...store.plans }
  const remaining = dayTasks.filter((item) => item.id !== taskId)
  if (remaining.length) plans[historyKey] = remaining
  else delete plans[historyKey]
  return {
    ...store,
    notebook: alreadyInAllTasks
      ? store.notebook
      : [
          { id: newNotebookId, title: task.title, emoji: task.emoji, pinned: false },
          ...store.notebook,
        ],
    plans,
  }
}
