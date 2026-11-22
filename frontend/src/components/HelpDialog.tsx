import { useEffect, useRef } from 'react'
import { BrandMark } from './BrandMark'

const guestStorageHelpStep = [
  '💾',
  'Your data',
  'As a guest, your plans are saved only in this browser. They do not appear on other devices, and clearing browser data deletes them.',
]

export function HelpDialog({ isGuest, onClose }: { isGuest: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="help-dialog"
      aria-labelledby="help-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="help-content">
        <div className="help-heading">
          <div className="help-logo" role="img" aria-label="Day Ahead">
            <BrandMark />
          </div>
          <h2 id="help-title">How to use</h2>
          <button
            type="button"
            className="modal-close"
            aria-label="Close help"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="help-body">
          <ul className="help-steps">
            {[
              ...(isGuest ? [guestStorageHelpStep] : []),
              [
                '🌇',
                'Tomorrow',
                'Start each day with your plan ready. Plan tomorrow tonight. It becomes Today at midnight.',
              ],
              [
                '🎨',
                'Personalize',
                'Choose a color and checkbox shape. Name your own color and tap Add to favorites to keep it.',
              ],
              [
                '🌱',
                'Default emoji',
                'Choose your default task emoji in Personalize. New tasks use it automatically. You can change it for each task.',
              ],
              [
                '📋',
                'All tasks',
                'Save tasks for later. Choose them when planning Today or Tomorrow.',
              ],
              ['📍', 'Pins', 'Tap a pin to repeat a task every day.'],
              ['😊', 'Emojis', 'Tap a page or task emoji to change it.'],
              ['✏️', 'Edit tasks', 'Tap the text to edit. Use × to delete.'],
              ['↕️', 'Move tasks', 'Drag the dots to change the order.'],
              ['🗓️', 'History', 'Tap a colored date to see your past plan.'],
            ].map(([emoji, title, description]) => (
              <li key={title}>
                <span className="help-step-emoji" aria-hidden="true">
                  {emoji}
                </span>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  )
}
