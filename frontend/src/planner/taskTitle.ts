type TitleStore = {
  notebook: Array<{ id: string; title: string }>
  plans: Record<string, Array<{ notebookTaskId?: string; title: string; completed: boolean }>>
}

/**
 * Renames an "All tasks" or Pinned item and its copies in today's and future plans.
 * Copies already marked done keep their name, and past days are left as they were,
 * so History shows what the day looked like.
 *
 * Only this direction is synced: renaming a task inside one day's plan changes that day only.
 */
export function syncTaskTitle<T extends TitleStore>(
  store: T,
  notebookId: string,
  title: string,
  todayKey: string,
): T {
  return {
    ...store,
    notebook: store.notebook.map((task) => (task.id === notebookId ? { ...task, title } : task)),
    plans: Object.fromEntries(
      Object.entries(store.plans).map(([date, tasks]) => [
        date,
        date < todayKey
          ? tasks
          : tasks.map((task) =>
              task.notebookTaskId === notebookId && !task.completed ? { ...task, title } : task,
            ),
      ]),
    ),
  }
}
