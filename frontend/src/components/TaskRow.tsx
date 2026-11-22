import { resolveTaskEmoji } from '../planner/taskEmoji'
import type { PlanTask } from '../planner/types'
import { EditableTaskTitle } from './EditableTaskTitle'
import { TaskDragHandle } from './TaskDragHandle'
import { t } from '../i18n'

export function TaskRow({
  defaultEmoji,
  task,
  onToggle,
  onTogglePin,
  isPinned = false,
  onDelete,
  onEdit,
  onRename,
  history,
  onRestore,
  onReorder,
  onDragStart,
  onDragEnd,
  dragging,
}: {
  defaultEmoji: string
  task: PlanTask
  onToggle?: () => void
  onTogglePin?: () => void
  isPinned?: boolean
  onDelete?: () => void
  onEdit?: () => void
  onRename?: (title: string) => void
  history?: boolean
  onRestore?: () => void
  onReorder?: (sourceId: string, targetId?: string) => void
  onDragStart?: () => void
  onDragEnd?: () => void
  dragging?: boolean
}) {
  return (
    <div
      data-task-id={task.id}
      className={
        'task-row ' +
        (task.completed ? 'is-complete ' : '') +
        (dragging ? 'is-dragging ' : '') +
        (onTogglePin && !history ? 'has-pin' : '')
      }
      draggable={!history && Boolean(onReorder)}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', task.id)
        onDragStart?.()
      }}
      onDragOver={(event) => {
        if (onReorder) {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        const sourceId = event.dataTransfer.getData('text/plain')
        if (sourceId) onReorder?.(sourceId)
      }}
      onDragEnd={onDragEnd}
    >
      {!history && (
        <TaskDragHandle
          taskId={task.id}
          onMove={(targetId) => onReorder?.(task.id, targetId)}
          onStart={onDragStart}
          onEnd={onDragEnd}
        />
      )}
      <button
        className={'check-button ' + (task.completed ? 'checked' : '')}
        aria-label={task.completed ? t.task.markNotDone : t.task.markDone}
        onClick={onToggle}
        disabled={history}
      >
        {task.completed && <span>✓</span>}
      </button>
      {!history && (
        <button
          type="button"
          className={'task-emoji-edit'}
          aria-label={task.emoji ? t.task.changeEmoji : t.task.addEmoji}
          title={task.emoji ? t.task.changeEmojiShort : t.task.addEmojiShort}
          onClick={onEdit}
        >
          {resolveTaskEmoji(task.emoji, defaultEmoji)}
        </button>
      )}
      <EditableTaskTitle title={task.title} onRename={history ? undefined : onRename} />
      {history ? (
        <>
          {task.completed && <span className="history-status status-done">{t.task.done}</span>}
          {!task.completed && (
            <button className="restore-button" onClick={onRestore}>
              {t.task.addToAllTasks} <span>+</span>
            </button>
          )}
        </>
      ) : (
        <div className="row-tools">
          {onTogglePin && (
            <button
              className={'pin-task-button ' + (isPinned ? 'is-pinned' : '')}
              aria-label={isPinned ? t.task.unpin : t.task.pin}
              title={isPinned ? t.task.unpin : t.task.pin}
              onClick={onTogglePin}
            >
              📍
            </button>
          )}
          <button
            className="delete-task-button"
            aria-label={t.task.remove(task.title)}
            title={t.task.deleteTask}
            onClick={onDelete}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
