type EmojiStore = {
  notebook: Array<{ id: string; emoji: string }>
  plans: Record<string, Array<{ notebookTaskId?: string; emoji: string }>>
}
export function syncTaskEmoji<T extends EmojiStore>(
  store: T,
  notebookId: string | undefined,
  emoji: string,
  todayKey: string,
): T
export function resolveTaskEmoji(emoji: string, defaultEmoji: string): string
