import type { EmojiPage, Palette, View } from './types'

export const STORAGE_KEY = 'day-ahead-v1'
/** A copy of planner data that could not be read, kept so it can be recovered by hand. */
export const UNREADABLE_STORAGE_KEY = 'day-ahead-v1-unreadable'
export const THEME_KEY = 'day-ahead-cool-color'
export const SHAPE_KEY = 'day-ahead-check-shape'
export const PAGE_EMOJI_KEY = 'day-ahead-page-emojis'
export const FAVORITE_PALETTES_KEY = 'day-ahead-favorite-palettes'
export const HIDDEN_PALETTES_KEY = 'day-ahead-hidden-palettes'
export const DEFAULT_TASK_EMOJI_KEY = 'day-ahead-default-task-emoji'
export const MOBILE_TEXT_SIZE_KEY = 'day-ahead-mobile-text-size'
// The names are also ids: hidden built-in colours are stored by name. Translations live in t.personalize.paletteNames.
export const palettes: Palette[] = [
  { name: 'Lavender', color: '#a596cc' },
  { name: 'Morning sky', color: '#86aed4' },
  { name: 'Evergreen', color: '#3e6b58' },
  { name: 'Sunshine', color: '#ffc852' },
  { name: 'Midnight', color: '#2f3e5c' },
]
export const DEFAULT_ACCENT = palettes[3].color
/** Emoji for new tasks until the user picks their own default in Personalize. */
export const DEFAULT_TASK_EMOJI = '🌞'

export const defaultPageEmojis: Record<EmojiPage, string> = {
  today: '🌅',
  tomorrow: '🌇',
  notebook: '📋',
  routines: '📍',
  history: '🗓️',
}

/** The pages in menu order. Their names come from the language files (t.nav). */
export const navItems: View[] = ['today', 'tomorrow', 'notebook', 'routines', 'history']

export const HELP_SEEN_KEY = 'day-ahead-help-seen'
