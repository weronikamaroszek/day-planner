import { useEffect, useRef, type ReactNode } from 'react'

export function PersonalizeDialog({
  onClose,
  children,
}: {
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="personalize-dialog"
      aria-labelledby="personalize-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="personalize-content">
        <div className="personalize-heading">
          <div>
            <span className="personalize-kicker">MAKE IT FEEL LIKE YOU</span>
            <h2 id="personalize-title">Personalize</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close personalization"
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="personalize-body">{children}</div>
      </div>
    </dialog>
  )
}
