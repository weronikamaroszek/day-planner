import { useEffect, useState } from 'react'
import { t } from '../i18n'

export function EditableTaskTitle({
  title,
  onRename,
}: {
  title: string
  onRename?: (title: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(title)
  useEffect(() => setDraft(title), [title])
  function save() {
    const value = draft.trim()
    if (value && value !== title) onRename?.(value)
    else setDraft(title)
    setEditing(false)
  }
  if (!onRename) return <span className="task-title">{title}</span>
  return editing ? (
    <input
      className="task-title inline-task-input"
      aria-label={t.task.editName}
      autoFocus
      value={draft}
      maxLength={120}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          setDraft(title)
          setEditing(false)
        }
      }}
    />
  ) : (
    <button
      type="button"
      className="task-title task-title-editable"
      aria-label={t.task.edit(title)}
      title={t.task.clickToEdit}
      onClick={() => setEditing(true)}
    >
      {title}
    </button>
  )
}
