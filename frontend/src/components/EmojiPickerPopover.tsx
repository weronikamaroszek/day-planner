import { Suspense } from 'react'
import { AnchoredEmojiPopover } from './AnchoredEmojiPopover'
import { EmojiPicker } from './EmojiPicker'
import { t } from '../i18n'

/** An emoji picker that opens next to the button placed just before it. */
export function EmojiPickerPopover({
  onPick,
  onClose,
}: {
  onPick: (emoji: string) => void
  onClose: () => void
}) {
  return (
    <AnchoredEmojiPopover onClose={onClose}>
      <div className="emoji-picker-heading">
        <span>{t.emojiPicker.heading}</span>
        <button
          type="button"
          autoFocus
          className="emoji-picker-close"
          aria-label={t.emojiPicker.close}
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <Suspense fallback={<div className="emoji-loading">{t.emojiPicker.loading}</div>}>
        <EmojiPicker
          skinTonesDisabled
          onEmojiClick={(data) => onPick(data.emoji)}
          width="100%"
          height={360}
          autoFocusSearch={false}
          previewConfig={{ showPreview: false }}
        />
      </Suspense>
    </AnchoredEmojiPopover>
  )
}
