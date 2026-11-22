import { Suspense, useState } from 'react'
import { EmojiPicker } from './EmojiPicker'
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
          <div className="emoji-picker-heading">
            <span>{t.emojiPicker.heading}</span>
            <button
              type="button"
              className="emoji-picker-close"
              aria-label={t.personalize.closeDefaultEmoji}
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>
          <Suspense fallback={<div className="emoji-loading">{t.emojiPicker.loading}</div>}>
            <EmojiPicker
              skinTonesDisabled
              onEmojiClick={(data) => {
                onChange(data.emoji)
                setOpen(false)
              }}
              width="100%"
              height={340}
              autoFocusSearch={false}
              previewConfig={{ showPreview: false }}
            />
          </Suspense>
        </div>
      )}
    </section>
  )
}
