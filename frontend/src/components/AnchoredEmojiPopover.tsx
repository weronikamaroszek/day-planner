import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { t } from '../i18n'

/** Render outside modal containers so transforms and overflow cannot clip the picker. */
export function AnchoredEmojiPopover({
  children,
  onClose,
}: {
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  const focused = useRef(false)

  // The popup starts hidden until it is placed, and a hidden element cannot take focus,
  // so keyboard focus moves in only once it is visible. preventScroll keeps the page still.
  useEffect(() => {
    if (focused.current || style.visibility === 'hidden') return
    focused.current = true
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
  }, [style])

  useLayoutEffect(() => {
    const popup = ref.current!
    const trigger = anchorRef.current!.parentElement!.querySelector('button')!
    const theme = getComputedStyle(trigger)
    for (const property of theme) {
      if (property.startsWith('--'))
        popup.style.setProperty(property, theme.getPropertyValue(property))
    }
    popup.style.fontFamily = theme.fontFamily
    const update = () => {
      const anchor = trigger.getBoundingClientRect()
      const margin = 12
      const gap = 8
      const viewportWidth = document.documentElement.clientWidth
      const viewportHeight = window.innerHeight
      const width = Math.min(320, viewportWidth - margin * 2)
      const height = Math.min(416, viewportHeight - margin * 2)
      let left = anchor.left
      let top = anchor.bottom + gap
      if (top + height > viewportHeight - margin) {
        if (anchor.right + gap + width <= viewportWidth - margin) {
          left = anchor.right + gap
          top = anchor.top
        } else if (anchor.left - gap - width >= margin) {
          left = anchor.left - gap - width
          top = anchor.top
        } else if (anchor.top - gap - height >= margin) {
          top = anchor.top - gap - height
        }
      }
      setStyle({
        position: 'fixed',
        transform: 'none',
        width,
        height,
        left: Math.max(margin, Math.min(left, viewportWidth - width - margin)),
        top: Math.max(margin, Math.min(top, viewportHeight - height - margin)),
      })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    const observer = new ResizeObserver(update)
    observer.observe(trigger)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
      observer.disconnect()
    }
  }, [])

  return (
    <>
      <span ref={anchorRef} hidden />
      {createPortal(
        <div
          ref={ref}
          className="emoji-popover anchored-page-picker"
          style={style}
          role="dialog"
          aria-label={t.emojiPicker.heading}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              onClose()
            }
          }}
        >
          {children}
        </div>,
        document.body,
      )}
    </>
  )
}
