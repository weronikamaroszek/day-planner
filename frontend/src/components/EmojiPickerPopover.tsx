import { AnchoredEmojiPopover } from './AnchoredEmojiPopover'
import { EmojiPickerPanel } from './EmojiPickerPanel'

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
      <EmojiPickerPanel onPick={onPick} onClose={onClose} />
    </AnchoredEmojiPopover>
  )
}
