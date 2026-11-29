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
  /** Keyboard alternative to dragging: swap with the row above or below in the same list. */
  function moveByKey(handle: HTMLElement, step: -1 | 1) {
    const list = handle.closest('.task-list')
    if (!list) return
    const rows = [...list.querySelectorAll<HTMLElement>('.task-row[data-task-id]')].filter(
      (candidate) => candidate.closest('.task-list') === list,
    )
    const index = rows.findIndex((candidate) => candidate.dataset.taskId === taskId)
    const neighbour = rows[index + step]?.dataset.taskId
    if (index < 0 || !neighbour) return
    onMove(neighbour)
    // The row is moved in the page, which can drop focus, so put it back on this handle.
    requestAnimationFrame(() => {
      const moved = [...list.querySelectorAll<HTMLElement>('.task-row[data-task-id]')].find(
        (candidate) => candidate.dataset.taskId === taskId,
      )
      moved?.querySelector<HTMLElement>('.touch-drag-handle')?.focus()
    })
  }
  return (
    // A span with role="button", not a <button>, so dragging the row with a mouse still starts here.
    <span
      className="drag-handle touch-drag-handle"
      role="button"
      tabIndex={0}
      title={t.task.dragToReorder}
      aria-label={t.task.reorderLabel}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
        event.preventDefault()
        moveByKey(event.currentTarget, event.key === 'ArrowUp' ? -1 : 1)
      }}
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
        const hovered =
          document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest<HTMLElement>('.task-row') ?? null
        target.current?.classList.remove('touch-drop-target')
        target.current =
          hovered && hovered.closest('.task-list') === list && hovered.dataset.taskId !== taskId
            ? hovered
            : null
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
