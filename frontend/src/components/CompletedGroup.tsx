import type { ReactNode } from 'react'
import type { PlanTask } from '../planner/types'
import { t } from '../i18n'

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
        <span>{t.task.completedCount(tasks.length)}</span>
      </button>
      {open && <div className="task-list completed-list">{tasks.map(renderTask)}</div>}
    </div>
  )
}
