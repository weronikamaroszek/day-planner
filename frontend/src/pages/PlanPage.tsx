import { useState } from 'react'
import { CompletedGroup } from '../components/CompletedGroup'
import { EmptyState } from '../components/EmptyState'
import { QuickAdd } from '../components/QuickAdd'
import { TaskRow } from '../components/TaskRow'
import { prettyDate } from '../planner/dates'
import type { PlanTask } from '../planner/types'
import type { Planner } from '../planner/usePlannerStore'
import { resolveTaskEmoji } from '../planner/taskEmoji'

/** The plan for one day (Today or Tomorrow), with a picker for "All tasks" items. */
export function PlanPage({
  planner,
  date,
  dayKey,
  isToday,
  defaultEmoji,
  notebookEmoji,
  onEdit,
}: {
  planner: Planner
  date: Date
  dayKey: string
  isToday: boolean
  defaultEmoji: string
  notebookEmoji: string
  onEdit: (task: PlanTask) => void
}) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [showCompleted, setShowCompleted] = useState(true)
  const [showNotebookPicker, setShowNotebookPicker] = useState(false)

  const tasks = planner.store.plans[dayKey] ?? []
  // Daily routines stay at the top of each group.
  const dailyFirst = (a: PlanTask, b: PlanTask) =>
    Number(planner.isDailyTask(b)) - Number(planner.isDailyTask(a))
  const openTasks = tasks.filter((task) => !task.completed).sort(dailyFirst)
  const completedTasks = tasks.filter((task) => task.completed).sort(dailyFirst)

  const renderTask = (task: PlanTask) => (
    <TaskRow
      defaultEmoji={defaultEmoji}
      key={task.id}
      task={task}
      isPinned={planner.isDailyTask(task)}
      onTogglePin={() => planner.togglePlanPin(task)}
      dragging={draggedTaskId === task.id}
      onDragStart={() => setDraggedTaskId(task.id)}
      onDragEnd={() => setDraggedTaskId(null)}
      onReorder={(sourceId, targetId = task.id) => planner.reorderTask(sourceId, targetId, dayKey)}
      onToggle={() => planner.togglePlanTask(dayKey, task.id)}
      onDelete={() => planner.removePlanTask(dayKey, task.id)}
      onRename={(title) => planner.renamePlanTask(dayKey, task.id, title)}
      onEdit={() => onEdit(task)}
    />
  )

  return (
    <section className="list-section plan-section">
      <div className="section-title-row">
        <div>
          <span className="section-hint">
            {prettyDate(date)} <span className="muted-separator">·</span> {tasks.length}{' '}
            {tasks.length === 1 ? 'item' : 'items'}
          </span>
        </div>
        <span className="simple-progress">
          {completedTasks.length}/{tasks.length} done
        </span>
      </div>
      <div className="task-scroll" role="region" aria-label="Planned tasks" tabIndex={0}>
        {openTasks.length > 0 && <div className="task-list">{openTasks.map(renderTask)}</div>}
        {tasks.length === 0 && (
          <EmptyState
            title="Nothing planned yet"
            body={
              isToday ? 'Your plan will show up here.' : 'Choose a task below or add a new one.'
            }
          />
        )}
        <QuickAdd onSubmit={(title) => planner.addPlanTask(dayKey, title)} />
        {completedTasks.length > 0 && (
          <CompletedGroup
            tasks={completedTasks}
            open={showCompleted}
            onToggle={() => setShowCompleted((value) => !value)}
            renderTask={renderTask}
          />
        )}
      </div>
      <div className="choose-notebook">
        <button
          className="choose-notebook-button"
          aria-expanded={showNotebookPicker}
          onClick={() => setShowNotebookPicker((open) => !open)}
        >
          <span aria-hidden="true">{showNotebookPicker ? '−' : '+'}</span>
          <span className="choose-notebook-label">
            {showNotebookPicker ? 'Close' : 'Choose from'}{' '}
            <span aria-hidden="true">{notebookEmoji}</span> All tasks
          </span>
        </button>
        {showNotebookPicker && (
          <div className="notebook-picker">
            {planner.unplannedNotebook.length ? (
              planner.unplannedNotebook.map((task) => (
                <div className="picker-row" key={task.id}>
                  <span className="task-emoji">{resolveTaskEmoji(task.emoji, defaultEmoji)}</span>
                  <span>{task.title}</span>
                  <button
                    className="plan-button"
                    onClick={() => planner.addNotebookTask(task, dayKey)}
                  >
                    Add to plan <span>+</span>
                  </button>
                </div>
              ))
            ) : (
              <p className="picker-empty">No unplanned tasks. Add one in All tasks.</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
