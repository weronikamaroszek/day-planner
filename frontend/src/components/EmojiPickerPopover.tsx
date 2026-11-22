import { Suspense } from 'react'
import { AnchoredEmojiPopover } from '../AnchoredEmojiPopover'
import { EmojiPicker } from './EmojiPicker'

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
        <span>Choose an emoji</span>
        <button
          type="button"
          autoFocus
          className="emoji-picker-close"
          aria-label="Close emoji picker"
          onClick={onClose}
        >
          ×
        </button>
      </div>
      <Suspense fallback={<div className="emoji-loading">Loading emojis…</div>}>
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
