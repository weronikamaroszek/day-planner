import { useState } from 'react'
import { NotebookRow } from '../components/NotebookRow'
import { QuickAdd } from '../components/QuickAdd'
import type { NotebookTask } from '../planner/types'
import type { Planner } from '../planner/usePlannerStore'

/** "Pinned": daily routines that are added to every new day's plan. */
export function RoutinesPage({
  planner,
  defaultEmoji,
  onEdit,
}: {
  planner: Planner
  defaultEmoji: string
  onEdit: (task: NotebookTask) => void
}) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const tasks = planner.pinnedTasks

  return (
    <section className="list-section routine-section">
      <div className="section-title-row">
        <div>
          <h2>Daily routines</h2>
        </div>
        <span className="task-total">{tasks.length}</span>
      </div>
      <div className="task-scroll" role="region" aria-label="Tasks" tabIndex={0}>
        {tasks.length ? (
          <div className="task-list">
            {tasks.map((task) => (
              <NotebookRow
                defaultEmoji={defaultEmoji}
                key={task.id}
                task={task}
                onAdd={() => planner.addNotebookTask(task)}
                onTogglePin={() => planner.togglePinned(task)}
                onEdit={() => onEdit(task)}
                onRename={(title) => planner.renameNotebookTask(task.id, title)}
                onDelete={() => planner.removeNotebookTask(task)}
                alreadyPlanned={planner.isPlannedForTomorrow(task)}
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
          <div className="empty-inline">
            Pin a task from All tasks to make it part of each new day.
          </div>
        )}
      </div>
      <QuickAdd onSubmit={(title) => planner.addNotebookItem(title, true)} />
    </section>
  )
}
