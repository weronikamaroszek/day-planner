import { resolveTaskEmoji } from '../planner/taskEmoji'
import type { NotebookTask } from '../planner/types'
import { EditableTaskTitle } from './EditableTaskTitle'
import { TaskDragHandle } from './TaskDragHandle'
import { t } from '../i18n'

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
          aria-label={alreadyPlanned ? t.task.alreadyPlanned : t.task.addToTomorrow}
        >
          {alreadyPlanned && <span>✓</span>}
        </button>
      )}
      <button
        type="button"
        className={'task-emoji-edit'}
        aria-label={task.emoji ? t.task.changeEmoji : t.task.addEmoji}
        title={task.emoji ? t.task.changeEmojiShort : t.task.addEmojiShort}
        onClick={onEdit}
      >
        {resolveTaskEmoji(task.emoji, defaultEmoji)}
      </button>
      <EditableTaskTitle title={task.title} onRename={onRename} />
      <div className="notebook-actions">
        {onTogglePin && (
          <button
            className={'pin-button ' + (task.pinned ? 'is-pinned' : '')}
            aria-label={task.pinned ? t.task.unpin : t.task.pin}
            title={task.pinned ? t.task.unpin : t.task.pin}
            onClick={onTogglePin}
          >
            📍
          </button>
        )}
        <div className="row-tools">
          <button
            className="delete-task-button"
            aria-label={t.task.remove(task.title)}
            title={t.task.deleteTask}
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      </div>
    </div>
  )
}
