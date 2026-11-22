import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Language } from '../i18n/language'
import { language, languageChoice, setLanguageChoice, t, type LanguageChoice } from '../i18n'
import { Flag } from './Flag'

// Flags are shown; the names (each in its own language) are read by screen readers and shown on hover.
const languageOptions: { choice: Language; name: string }[] = [
  { choice: 'en', name: 'English' },
  { choice: 'pl', name: 'Polski' },
  { choice: 'sv', name: 'Svenska' },
]

/**
 * 🌐 (follow the browser) and one flag per language. Used in the desktop menu,
 * the phone side menu and the help dialog.
 */
export function LanguageFlags({
  className = '',
  onChange,
}: {
  className?: string
  onChange: () => void
}) {
  const choose = (choice: LanguageChoice) => {
    setLanguageChoice(choice)
    onChange()
  }
  const button = (choice: LanguageChoice, label: string, content: ReactNode) => (
    <button
      type="button"
      key={choice}
      className={languageChoice === choice ? 'selected' : ''}
      aria-label={label}
      title={label}
      aria-pressed={languageChoice === choice}
      onClick={() => choose(choice)}
    >
      {content}
    </button>
  )
  return (
    <div className={'language-flags ' + className} role="group" aria-label={t.header.language}>
      {button(
        'auto',
        t.header.languageAuto,
        <span className="language-auto" aria-hidden="true">
          🌐
        </span>,
      )}
      {languageOptions.map(({ choice, name }) => button(choice, name, <Flag language={choice} />))}
    </div>
  )
}

/** Desktop: the current language's flag in the top bar, opening the choices. */
export function LanguageMenu({ onChange }: { onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const control = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!control.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="desktop-language-control" ref={control}>
      <button
        type="button"
        className="help-button language-button"
        aria-label={t.header.language}
        title={t.header.language}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Flag language={language} />
        <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="account-menu language-menu">
          <LanguageFlags
            onChange={() => {
              setOpen(false)
              onChange()
            }}
          />
        </div>
      )}
    </div>
  )
}
