type EmojiStore = {
  notebook: Array<{ id: string; emoji: string }>
  plans: Record<string, Array<{ notebookTaskId?: string; emoji: string }>>
}

/**
 * Gives an "All tasks" item a new emoji and copies it to the plan tasks linked to it.
 * Plans from past days are left as they were, so History shows what the day looked like.
 */
export function syncTaskEmoji<T extends EmojiStore>(
  store: T,
  notebookId: string | undefined,
  emoji: string,
  todayKey: string,
): T {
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

/** A task without its own emoji shows the default one from Personalize. */
export function resolveTaskEmoji(emoji: string, defaultEmoji: string): string {
  return emoji || defaultEmoji
}
