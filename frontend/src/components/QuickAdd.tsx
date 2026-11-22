import { useState, type FormEvent } from 'react'

export function QuickAdd({
  onSubmit,
  showCheckbox = true,
}: {
  onSubmit: (value: string) => void
  showCheckbox?: boolean
}) {
  const [value, setValue] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!value.trim()) return
    onSubmit(value)
    setValue('')
  }
  return (
    <form className="quick-add" onSubmit={submit} aria-label="Add a task">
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
        placeholder="Tap here…"
        aria-label="New task"
        maxLength={120}
      />
      <button className="visually-hidden" type="submit">
        Add task
      </button>
    </form>
  )
}
