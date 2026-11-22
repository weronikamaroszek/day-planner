import type { View } from '../planner/types'
import { EmojiPickerPopover } from './EmojiPickerPopover'

const pageText: Record<View, { title: string; subtitle: string }> = {
  today: { title: 'Today’s plan', subtitle: 'You made this plan yesterday.' },
  tomorrow: { title: 'Tomorrow’s plan', subtitle: 'Start each day with a plan.' },
  notebook: { title: 'All tasks', subtitle: 'Capture it now. Find time for it later.' },
  routines: { title: 'Pinned', subtitle: 'Habits that stay with you.' },
  history: { title: 'History', subtitle: 'Completed tasks and plans from previous days.' },
}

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
            aria-label="Choose a page emoji"
            title="Choose a page emoji"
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
          <h1>{pageText[view].title}</h1>
          <p>{pageText[view].subtitle}</p>
        </div>
      </div>
    </section>
  )
}
