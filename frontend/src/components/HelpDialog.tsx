import { useEffect, useRef } from 'react'
import { BrandMark } from './BrandMark'
import { LanguageFlags } from './LanguageMenu'
import { t } from '../i18n'

// The app name stands out in bold wherever it appears in a sentence.
function withAppName(text: string) {
  return text
    .split('Day Ahead')
    .flatMap((part, index) =>
      index === 0 ? [part] : [<strong key={index}>Day Ahead</strong>, part],
    )
}

export function HelpDialog({
  onClose,
  onLanguageChange,
}: {
  onClose: () => void
  /** Called after the language changes, so the app can show the new texts. */
  onLanguageChange: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="help-dialog"
      aria-labelledby="help-title"
      onClose={onClose}
      // Only the list scrolls; a wheel or touchpad gesture over the heading scrolls the list too.
      onWheel={(event) => {
        if (body.current && !body.current.contains(event.target as Node))
          body.current.scrollBy({ top: event.deltaY })
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className="help-content">
        <div className="help-heading">
          <LanguageFlags className="help-language" onChange={onLanguageChange} />
          <div className="help-logo" role="img" aria-label="Day Ahead">
            <BrandMark />
          </div>
          <h2 id="help-title">{t.help.title}</h2>
          <button
            type="button"
            className="modal-close"
            aria-label={t.help.close}
            autoFocus
            onClick={() => dialog.current?.close()}
          >
            ×
          </button>
        </div>
        <div className="help-body" ref={body}>
          <ul className="help-steps">
            {[
              // "Tomorrow" explains the main idea, so it stays first; where data is saved comes second.
              t.help.steps[0],
              { emoji: '💾', ...t.help.guestData },
              ...t.help.steps.slice(1),
            ].map((step) => (
              <li key={step.title}>
                <span className="help-step-emoji" aria-hidden="true">
                  {step.emoji}
                </span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <footer className="help-about">
            <h3>{t.help.aboutTitle}</h3>
            {/* Each sentence on its own line, so the text never breaks in an odd place. */}
            <p>
              {t.help.about.map((line) => (
                <span className="help-about-line" key={line}>
                  {withAppName(line)}
                </span>
              ))}
            </p>
            <p className="help-about-links">
              <span className="help-about-line">{t.help.contactQuestion}</span>
              {t.help.contactAction}{' '}
              <a
                href="https://www.linkedin.com/in/wmaroszek/"
                target="_blank"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
            </p>
          </footer>
        </div>
      </div>
    </dialog>
  )
}
