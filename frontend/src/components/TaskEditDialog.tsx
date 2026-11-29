import { useState, type SubmitEvent } from 'react'
import { resolveTaskEmoji } from '../planner/taskEmoji'
import type { ComposerTarget, NotebookTask, PlanTask } from '../planner/types'
import { EmojiPickerPopover } from './EmojiPickerPopover'
import { t } from '../i18n'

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

  function submit(event: SubmitEvent<HTMLFormElement>) {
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
      <form
        className="task-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-edit-title"
        onSubmit={submit}
      >
        <div className="modal-heading">
          <div>
            <span className="note-kicker">
              {target === 'notebook'
                ? t.editDialog.kickerNotebook
                : forTomorrow
                  ? t.editDialog.kickerTomorrow
                  : t.editDialog.kickerToday}
            </span>
            <h2 id="task-edit-title">{t.editDialog.title}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label={t.editDialog.close}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <label className="input-label" htmlFor="task-title">
          {t.editDialog.question}
        </label>
        <div className="emoji-title-row">
          <div className="emoji-control">
            <button
              type="button"
              className="emoji-trigger"
              aria-label={t.editDialog.chooseEmoji}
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
            placeholder={t.editDialog.placeholder}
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
            <span>📍 {t.editDialog.pin}</span>
            <small>{t.editDialog.pinHint}</small>
          </label>
        )}
        <div className="modal-actions">
          <button type="button" className="cancel-button" onClick={onClose}>
            {t.editDialog.cancel}
          </button>
          <button type="submit" className="add-button" disabled={!title.trim()}>
            {t.editDialog.save} <span>↗</span>
          </button>
        </div>
      </form>
    </div>
  )
}
