import { useEffect, useRef, type ReactNode } from 'react'
import { t } from '../i18n'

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
            <span className="personalize-kicker">{t.personalize.kicker}</span>
            <h2 id="personalize-title">{t.personalize.title}</h2>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label={t.personalize.close}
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
