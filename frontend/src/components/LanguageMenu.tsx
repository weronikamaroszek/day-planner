import { useEffect, useRef, useState } from 'react'
import type { Language } from '../i18n/language'
import { language, languageChoice, setLanguageChoice, t, type LanguageChoice } from '../i18n'
import { Flag } from './Flag'

// Flags are shown; the names (each in its own language) are read by screen readers and shown on hover.
const languageOptions: { choice: Language; name: string }[] = [
  { choice: 'en', name: 'English' },
  { choice: 'pl', name: 'Polski' },
  { choice: 'sv', name: 'Svenska' },
]

function useChoices(onChange: () => void) {
  const choose = (choice: LanguageChoice) => {
    setLanguageChoice(choice)
    onChange()
  }
  return { choose }
}

/** Desktop: the current language's flag in the top bar, opening a small menu. */
export function LanguageMenu({ onChange }: { onChange: () => void }) {
  const [open, setOpen] = useState(false)
  const control = useRef<HTMLDivElement>(null)
  const { choose } = useChoices(onChange)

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

  const pick = (choice: LanguageChoice) => {
    setOpen(false)
    choose(choice)
  }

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
        <div className="account-menu language-menu" role="group" aria-label={t.header.language}>
          <button
            type="button"
            aria-pressed={languageChoice === 'auto'}
            onClick={() => pick('auto')}
          >
            <span aria-hidden="true">🌐</span> {t.header.languageAuto}
            {languageChoice === 'auto' && <span aria-hidden="true"> ✓</span>}
          </button>
          <div className="language-flags">
            {languageOptions.map(({ choice, name }) => (
              <button
                type="button"
                key={choice}
                className={'language-flag' + (languageChoice === choice ? ' selected' : '')}
                aria-label={name}
                title={name}
                aria-pressed={languageChoice === choice}
                onClick={() => pick(choice)}
              >
                <Flag language={choice} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/** Phone menu: the choices shown as one row of buttons. */
export function LanguageOptions({ onChange }: { onChange: () => void }) {
  const { choose } = useChoices(onChange)
  return (
    <div className="mobile-language-options" role="group" aria-label={t.header.language}>
      <button
        type="button"
        className={languageChoice === 'auto' ? 'selected' : ''}
        aria-pressed={languageChoice === 'auto'}
        onClick={() => choose('auto')}
      >
        <span aria-hidden="true">🌐</span> {t.header.languageAuto}
      </button>
      {languageOptions.map(({ choice, name }) => (
        <button
          type="button"
          key={choice}
          className={'language-flag' + (languageChoice === choice ? ' selected' : '')}
          aria-label={name}
          title={name}
          aria-pressed={languageChoice === choice}
          onClick={() => choose(choice)}
        >
          <Flag language={choice} />
        </button>
      ))}
    </div>
  )
}
