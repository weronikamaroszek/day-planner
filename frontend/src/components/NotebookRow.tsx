import { resolveTaskEmoji } from '../planner/taskEmoji'
import type { NotebookTask } from '../planner/types'
import { EditableTaskTitle } from './EditableTaskTitle'
import { TaskDragHandle } from './TaskDragHandle'

export function NotebookRow({
  defaultEmoji,
  task,
  onAdd,
  onTogglePin,
  onEdit,
  onRename,
  onDelete,
  alreadyPlanned,
  onReorder,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  defaultEmoji: string
  task: NotebookTask
  onAdd?: () => void
  onTogglePin?: () => void
  onEdit: () => void
  onRename: (title: string) => void
  onDelete: () => void
  alreadyPlanned?: boolean
  onReorder: (sourceId: string, targetId?: string) => void
  onDragStart: () => void
  onDragEnd: () => void
  dragging: boolean
}) {
  return (
    <div
      data-task-id={task.id}
      className={'task-row notebook-row ' + (dragging ? 'is-dragging' : '')}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
        onDragStart()
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }}
      onDrop={(event) => {
        event.preventDefault()
        const sourceId = event.dataTransfer.getData('text/plain')
        if (sourceId) onReorder(sourceId)
      }}
      onDragEnd={onDragEnd}
    >
      <TaskDragHandle
        taskId={task.id}
        onMove={(targetId) => onReorder?.(task.id, targetId)}
        onStart={onDragStart}
        onEnd={onDragEnd}
      />
      {!onAdd && <span className="task-marker" aria-hidden="true" />}
      {onAdd && (
        <button
          className={'check-button ' + (alreadyPlanned ? 'checked' : '')}
          disabled={alreadyPlanned}
          onClick={onAdd}
          aria-label={alreadyPlanned ? 'Already planned for tomorrow' : 'Add to tomorrow’s plan'}
        >
          {alreadyPlanned && <span>✓</span>}
        </button>
      )}
      <button
        type="button"
        className={'task-emoji-edit'}
        aria-label={task.emoji ? 'Change task emoji' : 'Add task emoji'}
        title={task.emoji ? 'Change emoji' : 'Add emoji'}
        onClick={onEdit}
      >
        {resolveTaskEmoji(task.emoji, defaultEmoji)}
      </button>
      <EditableTaskTitle title={task.title} onRename={onRename} />
      <div className="notebook-actions">
        {onTogglePin && (
          <button
            className={'pin-button ' + (task.pinned ? 'is-pinned' : '')}
            aria-label={task.pinned ? 'Unpin daily routine' : 'Pin for every day'}
            title={task.pinned ? 'Unpin daily routine' : 'Pin for every day'}
            onClick={onTogglePin}
          >
            📍
          </button>
        )}
        <div className="row-tools">
          <button
            className="delete-task-button"
            aria-label={'Delete ' + task.title}
            title="Delete task"
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      </div>
    </div>
  )
}
