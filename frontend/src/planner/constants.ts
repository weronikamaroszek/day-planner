import type { EmojiPage, Palette, View } from './types'

export const STORAGE_KEY = 'day-ahead-v1'
export const THEME_KEY = 'day-ahead-cool-color'
export const SHAPE_KEY = 'day-ahead-check-shape'
export const PAGE_EMOJI_KEY = 'day-ahead-page-emojis'
export const FAVORITE_PALETTES_KEY = 'day-ahead-favorite-palettes'
export const palettes: Palette[] = [
  { name: 'Lavender', color: '#a596cc' },
  { name: 'Morning sky', color: '#86aed4' },
  { name: 'Evergreen', color: '#3e6b58' },
  { name: 'Sunshine', color: '#ffc852' },
  { name: 'Midnight', color: '#2f3e5c' },
]
export const DEFAULT_ACCENT = palettes[3].color

export const defaultPageEmojis: Record<EmojiPage, string> = {
  today: '🌅',
  tomorrow: '🌇',
  notebook: '📋',
  routines: '📍',
  history: '🗓️',
}

export const navItems: { id: View; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'notebook', label: 'All tasks' },
  { id: 'routines', label: 'Pinned' },
  { id: 'history', label: 'History' },
]

export const HELP_SEEN_KEY = 'day-ahead-help-seen'
