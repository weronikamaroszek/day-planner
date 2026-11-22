import { useEffect, useRef } from 'react'
import { t } from '../i18n'

export function TaskDragHandle({
  taskId,
  onMove,
  onStart,
  onEnd,
}: {
  taskId: string
  onMove: (targetId: string) => void
  onStart?: () => void
  onEnd?: () => void
}) {
  const target = useRef<HTMLElement | null>(null)
  const active = useRef(false)
  const row = useRef<HTMLElement | null>(null)
  function clear() {
    target.current?.classList.remove('touch-drop-target')
    target.current = null
    active.current = false
    if (row.current) {
      row.current.draggable = true
      row.current = null
    }
    onEnd?.()
  }
  useEffect(
    () => () => {
      target.current?.classList.remove('touch-drop-target')
    },
    [],
  )
  return (
    <span
      className="drag-handle touch-drag-handle"
      title={t.task.dragToReorder}
      aria-label={t.task.dragToReorder}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse') return
        event.preventDefault()
        active.current = true
        // Mobile browsers start their own drag on draggable rows and cancel this touch drag, so pause it.
        row.current = event.currentTarget.closest<HTMLElement>('.task-row[draggable="true"]')
        if (row.current) row.current.draggable = false
        event.currentTarget.setPointerCapture(event.pointerId)
        onStart?.()
      }}
      onPointerMove={(event) => {
        if (!active.current) return
        const list = event.currentTarget.closest('.task-list')
        const scroller = event.currentTarget.closest('.task-scroll')
        if (scroller) {
          const bounds = scroller.getBoundingClientRect()
          if (event.clientY < bounds.top + 36) scroller.scrollTop -= 12
          else if (event.clientY > bounds.bottom - 36) scroller.scrollTop += 12
        }
        const row =
          document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest<HTMLElement>('.task-row') ?? null
        target.current?.classList.remove('touch-drop-target')
        target.current =
          row && row.closest('.task-list') === list && row.dataset.taskId !== taskId ? row : null
        target.current?.classList.add('touch-drop-target')
      }}
      onPointerUp={(event) => {
        if (!active.current) return
        const targetId = target.current?.dataset.taskId
        clear()
        if (event.currentTarget.hasPointerCapture(event.pointerId))
          event.currentTarget.releasePointerCapture(event.pointerId)
        if (targetId) onMove(targetId)
      }}
      onPointerCancel={clear}
      onLostPointerCapture={() => {
        if (active.current) clear()
      }}
    >
      ⠿
    </span>
  )
}
