import type { View } from '../planner/types'
import { EmojiPickerPopover } from './EmojiPickerPopover'
import { t } from '../i18n'

/** The page title and subtitle, with the page's emoji that opens an emoji picker. */
export function PageHeading({
  view,
  emoji,
  pickerOpen,
  onTogglePicker,
  onPickEmoji,
}: {
  view: View
  emoji: string
  pickerOpen: boolean
  onTogglePicker: (open: boolean) => void
  onPickEmoji: (emoji: string) => void
}) {
  return (
    <section className="page-heading">
      <div className="page-title-group">
        <div className="page-emoji-control">
          <button
            className="page-emoji-trigger"
            aria-label={t.header.choosePageEmoji}
            title={t.header.choosePageEmoji}
            aria-expanded={pickerOpen}
            onClick={() => onTogglePicker(!pickerOpen)}
          >
            {emoji}
          </button>
          {pickerOpen && (
            <EmojiPickerPopover
              onClose={() => onTogglePicker(false)}
              onPick={(picked) => {
                onPickEmoji(picked)
                onTogglePicker(false)
              }}
            />
          )}
        </div>
        <div>
          <h1>{t.pages[view].title}</h1>
          <p>{t.pages[view].subtitle}</p>
        </div>
      </div>
    </section>
  )
}
