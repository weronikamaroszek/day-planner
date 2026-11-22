import { useState, type FormEvent } from 'react'
import { resolveTaskEmoji } from '../planner/taskEmoji'
import type { ComposerTarget, NotebookTask, PlanTask } from '../planner/types'
import { EmojiPickerPopover } from './EmojiPickerPopover'

export type EditingTask =
  { target: 'notebook'; task: NotebookTask } | { target: 'plan'; task: PlanTask }

export type TaskChanges = { title: string; emoji: string; pinned: boolean }

/** The dialog for changing a task's name and emoji, and pinning an "All tasks" item. */
export function TaskEditDialog({
  target,
  task,
  forTomorrow,
  defaultEmoji,
  onSave,
  onClose,
}: {
  target: ComposerTarget
  task: NotebookTask | PlanTask
  forTomorrow: boolean
  defaultEmoji: string
  onSave: (changes: TaskChanges) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState(task.title)
  const [emoji, setEmoji] = useState(task.emoji)
  const [pinned, setPinned] = useState('pinned' in task ? task.pinned : false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = title.trim()
    if (trimmed) onSave({ title: trimmed, emoji, pinned })
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form className="task-modal" onSubmit={submit}>
        <div className="modal-heading">
          <div>
            <span className="note-kicker">
              {target === 'notebook'
                ? 'SAVE IT FOR WHEN IT FITS'
                : forTomorrow
                  ? 'MAKE TOMORROW YOURS'
                  : 'ADD TO TODAY'}
            </span>
            <h2>Edit this item</h2>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <label className="input-label" htmlFor="task-title">
          What would you like to remember?
        </label>
        <div className="emoji-title-row">
          <div className="emoji-control">
            <button
              type="button"
              className="emoji-trigger"
              aria-label="Choose an emoji"
              onClick={() => setShowEmojiPicker((open) => !open)}
            >
              {resolveTaskEmoji(emoji, defaultEmoji)}
            </button>
            {showEmojiPicker && (
              <EmojiPickerPopover
                onClose={() => setShowEmojiPicker(false)}
                onPick={(picked) => {
                  setEmoji(picked)
                  setShowEmojiPicker(false)
                }}
              />
            )}
          </div>
          <input
            autoFocus
            id="task-title"
            className="task-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Something small or something important…"
            maxLength={120}
          />
        </div>
        {target === 'notebook' && (
          <label className="pin-on-save">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(event) => setPinned(event.target.checked)}
            />
            <span>📍 Pin as a daily routine</span>
            <small>It will be added to each new tomorrow plan.</small>
          </label>
        )}
        <div className="modal-actions">
          <button type="button" className="cancel-button" onClick={onClose}>
            Maybe later
          </button>
          <button type="submit" className="add-button" disabled={!title.trim()}>
            Save changes <span>↗</span>
          </button>
        </div>
      </form>
    </div>
  )
}
