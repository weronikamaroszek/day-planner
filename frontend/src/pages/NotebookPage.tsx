import { useState } from 'react'
import { NotebookRow } from '../components/NotebookRow'
import { QuickAdd } from '../components/QuickAdd'
import type { NotebookTask } from '../planner/types'
import type { Planner } from '../planner/usePlannerStore'
import { t } from '../i18n'

/** "All tasks": ideas saved for later that are not yet in tomorrow's plan. */
export function NotebookPage({
  planner,
  defaultEmoji,
  onEdit,
}: {
  planner: Planner
  defaultEmoji: string
  onEdit: (task: NotebookTask) => void
}) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const tasks = planner.unplannedNotebook

  return (
    <section className="list-section">
      <div className="section-title-row">
        <div>
          <h2>{t.notebook.heading}</h2>
        </div>
        <span className="task-total">{tasks.length}</span>
      </div>
      <div className="task-scroll" role="region" aria-label={t.notebook.regionLabel} tabIndex={0}>
        {tasks.length ? (
          <div className="task-list">
            {tasks.map((task) => (
              <NotebookRow
                defaultEmoji={defaultEmoji}
                key={task.id}
                task={task}
                onEdit={() => onEdit(task)}
                onRename={(title) => planner.renameNotebookTask(task.id, title)}
                onDelete={() => planner.removeNotebookTask(task)}
                dragging={draggedTaskId === task.id}
                onDragStart={() => setDraggedTaskId(task.id)}
                onDragEnd={() => setDraggedTaskId(null)}
                onReorder={(sourceId, targetId = task.id) =>
                  planner.reorderNotebook(sourceId, targetId)
                }
              />
            ))}
          </div>
        ) : (
          <div className="empty-inline">{t.notebook.empty}</div>
        )}
      </div>
      <QuickAdd onSubmit={(title) => planner.addNotebookItem(title, false)} showCheckbox={false} />
    </section>
  )
}
