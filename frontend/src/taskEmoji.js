// Historical plans remain snapshots; active linked tasks share their chosen emoji.
export function syncTaskEmoji(store, notebookId, emoji, todayKey) {
  if (!notebookId) return store
  return {
    ...store,
    notebook: store.notebook.map((task) => (task.id === notebookId ? { ...task, emoji } : task)),
    plans: Object.fromEntries(
      Object.entries(store.plans).map(([date, tasks]) => [
        date,
        date < todayKey
          ? tasks
          : tasks.map((task) => (task.notebookTaskId === notebookId ? { ...task, emoji } : task)),
      ]),
    ),
  }
}

export function resolveTaskEmoji(emoji, defaultEmoji) {
  return emoji || defaultEmoji
}
