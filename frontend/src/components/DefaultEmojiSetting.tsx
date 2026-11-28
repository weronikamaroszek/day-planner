import { useState } from 'react'
import { EmojiPickerPanel } from './EmojiPickerPanel'
import { t } from '../i18n'

export function DefaultEmojiSetting({
  emoji,
  onChange,
}: {
  emoji: string
  onChange: (emoji: string) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <section className="default-emoji-setting">
      <button
        type="button"
        className="default-emoji-button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="default-emoji-preview" aria-hidden="true">
          {emoji}
        </span>
        <span>{t.personalize.defaultEmoji}</span>
      </button>
      {open && (
        <div
          className="default-emoji-picker"
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation()
              setOpen(false)
            }
          }}
        >
          <EmojiPickerPanel
            onPick={(picked) => {
              onChange(picked)
              setOpen(false)
            }}
            onClose={() => setOpen(false)}
            closeLabel={t.personalize.closeDefaultEmoji}
            height={340}
          />
        </div>
      )}
    </section>
  )
}
