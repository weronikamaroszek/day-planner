import { useState, type SubmitEvent } from 'react'
import { t } from '../i18n'

export function QuickAdd({
  onSubmit,
  showCheckbox = true,
}: {
  onSubmit: (value: string) => void
  showCheckbox?: boolean
}) {
  const [value, setValue] = useState('')
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!value.trim()) return
    onSubmit(value)
    setValue('')
  }
  return (
    <form className="quick-add" onSubmit={submit} aria-label={t.task.quickAddLabel}>
      <span className="drag-handle" aria-hidden="true">
        ⠿
      </span>
      {showCheckbox ? (
        <span className="quick-add-checkbox" aria-hidden="true" />
      ) : (
        <span className="quick-add-checkbox task-marker" aria-hidden="true" />
      )}
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t.task.quickAddPlaceholder}
        aria-label={t.task.newTask}
        maxLength={120}
      />
      <button className="visually-hidden" type="submit">
        {t.task.addTask}
      </button>
    </form>
  )
}
