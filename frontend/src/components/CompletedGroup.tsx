import type { ReactNode } from 'react'
import type { PlanTask } from '../planner/types'

export function CompletedGroup({
  tasks,
  open,
  onToggle,
  renderTask,
}: {
  tasks: PlanTask[]
  open: boolean
  onToggle: () => void
  renderTask: (task: PlanTask) => ReactNode
}) {
  return (
    <div className="completed-group">
      <button className="completed-toggle" aria-expanded={open} onClick={onToggle}>
        <span className={'completed-chevron ' + (open ? 'open' : '')}>›</span>
        <span>
          {tasks.length} completed {tasks.length === 1 ? 'item' : 'items'}
        </span>
      </button>
      {open && <div className="task-list completed-list">{tasks.map(renderTask)}</div>}
    </div>
  )
}
