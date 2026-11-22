export type View = 'today' | 'tomorrow' | 'notebook' | 'routines' | 'history'
export type CheckShape = 'circle' | 'square' | 'rounded' | 'diamond'
export type NotebookTask = { id: string; title: string; emoji: string; pinned: boolean }
export type PlanTask = {
  id: string
  title: string
  emoji: string
  completed: boolean
  notebookTaskId?: string
}
export type Store = { notebook: NotebookTask[]; plans: Record<string, PlanTask[]> }
export type ComposerTarget = 'plan' | 'notebook'
export type Palette = { name: string; color: string }
export type EmojiPage = 'today' | 'tomorrow' | 'notebook' | 'routines' | 'history'
