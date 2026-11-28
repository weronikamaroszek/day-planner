import { Suspense } from 'react'
import { EmojiPicker } from './EmojiPicker'
import { t } from '../i18n'

/**
 * The inside of every emoji picker in the app: a heading with a close button and the picker.
 * The caller decides where it is shown (in a dialog, in Personalize, or anchored to a button).
 */
export function EmojiPickerPanel({
  onPick,
  onClose,
  closeLabel = t.emojiPicker.close,
  height = 360,
}: {
  onPick: (emoji: string) => void
  onClose: () => void
  closeLabel?: string
  height?: number
}) {
  return (
    <>
      <div className="emoji-picker-heading">
        <span>{t.emojiPicker.heading}</span>
        {/* data-autofocus: AnchoredEmojiPopover moves keyboard focus here once it is visible. */}
        <button
          type="button"
          data-autofocus
          className="emoji-picker-close"
          aria-label={closeLabel}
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
          height={height}
          autoFocusSearch={false}
          previewConfig={{ showPreview: false }}
        />
      </Suspense>
    </>
  )
}
