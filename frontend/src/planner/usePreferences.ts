import { useEffect, useState } from 'react'
import type { PlannerStorage } from './plannerStorage'
import {
  DEFAULT_ACCENT,
  DEFAULT_TASK_EMOJI,
  DEFAULT_TASK_EMOJI_KEY,
  FAVORITE_PALETTES_KEY,
  HIDDEN_PALETTES_KEY,
  MOBILE_TEXT_SIZE_KEY,
  PAGE_EMOJI_KEY,
  SHAPE_KEY,
  THEME_KEY,
  defaultPageEmojis,
} from './constants'
import type { CheckShape, EmojiPage, Palette } from './types'

/**
 * The look-and-feel settings from Personalize. Each one is read from storage
 * on start and written back whenever it changes, so it survives a reload.
 * For a guest the storage is this browser; for an account it is synced to the server.
 */
export function usePreferences(storage: PlannerStorage) {
  const [mobileTextSize, setMobileTextSize] = useState<'small' | 'medium' | 'large'>(() => {
    try {
      const saved = storage.getItem(MOBILE_TEXT_SIZE_KEY)
      // Small is the default; medium and large can be chosen in Personalize.
      return saved === 'medium' || saved === 'large' ? saved : 'small'
    } catch {
      return 'small'
    }
  })
  useEffect(() => {
    storage.setItem(MOBILE_TEXT_SIZE_KEY, mobileTextSize)
  }, [storage, mobileTextSize])
  const [defaultTaskEmoji, setDefaultTaskEmoji] = useState(() => {
    try {
      return storage.getItem(DEFAULT_TASK_EMOJI_KEY) || DEFAULT_TASK_EMOJI
    } catch {
      return DEFAULT_TASK_EMOJI
    }
  })
  useEffect(() => {
    storage.setItem(DEFAULT_TASK_EMOJI_KEY, defaultTaskEmoji)
  }, [storage, defaultTaskEmoji])
  // An empty saved value means "no colour chosen" (after a reset), the same as no value at all.
  const [accent, setAccent] = useState(() => {
    try {
      return storage.getItem(THEME_KEY) || DEFAULT_ACCENT
    } catch {
      return DEFAULT_ACCENT
    }
  })
  // Until a colour is chosen in Personalize, the background stays neutral cream.
  const [colorChosen, setColorChosen] = useState(() => {
    try {
      return Boolean(storage.getItem(THEME_KEY))
    } catch {
      return false
    }
  })
  const chooseAccent = (color: string) => {
    setAccent(color)
    setColorChosen(true)
  }
  const [favoritePalettes, setFavoritePalettes] = useState<Palette[]>(() => {
    try {
      const saved = JSON.parse(storage.getItem(FAVORITE_PALETTES_KEY) ?? '[]') as Palette[]
      return Array.isArray(saved)
        ? saved.filter(
            (item) => typeof item?.name === 'string' && /^#[0-9a-f]{6}$/i.test(item.color),
          )
        : []
    } catch {
      return []
    }
  })
  const [hiddenPaletteNames, setHiddenPaletteNames] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(storage.getItem(HIDDEN_PALETTES_KEY) ?? '[]')
      return Array.isArray(saved)
        ? saved.filter((name): name is string => typeof name === 'string')
        : []
    } catch {
      return []
    }
  })
  useEffect(() => {
    storage.setItem(HIDDEN_PALETTES_KEY, JSON.stringify(hiddenPaletteNames))
  }, [storage, hiddenPaletteNames])
  const [pageEmojis, setPageEmojis] = useState<Record<EmojiPage, string>>(() => {
    try {
      return { ...defaultPageEmojis, ...JSON.parse(storage.getItem(PAGE_EMOJI_KEY) ?? '{}') }
    } catch {
      return defaultPageEmojis
    }
  })
  const [checkShape, setCheckShape] = useState<CheckShape>(() => {
    try {
      const saved = storage.getItem(SHAPE_KEY)
      return saved === 'square' || saved === 'rounded' || saved === 'diamond' ? saved : 'circle'
    } catch {
      return 'circle'
    }
  })
  useEffect(() => {
    if (colorChosen) storage.setItem(THEME_KEY, accent)
  }, [storage, accent, colorChosen])
  useEffect(() => {
    storage.setItem(FAVORITE_PALETTES_KEY, JSON.stringify(favoritePalettes))
  }, [storage, favoritePalettes])
  useEffect(() => {
    storage.setItem(PAGE_EMOJI_KEY, JSON.stringify(pageEmojis))
  }, [storage, pageEmojis])
  useEffect(() => {
    storage.setItem(SHAPE_KEY, checkShape)
  }, [storage, checkShape])

  /** Back to the defaults. Favourite colours and page emojis stay. */
  function resetToDefaults() {
    setDefaultTaskEmoji(DEFAULT_TASK_EMOJI)
    setAccent(DEFAULT_ACCENT)
    setColorChosen(false)
    // Storage has no remove, so an empty value marks "no colour chosen".
    storage.setItem(THEME_KEY, '')
    setHiddenPaletteNames([])
    setCheckShape('circle')
    setMobileTextSize('small')
  }

  return {
    resetToDefaults,
    mobileTextSize,
    setMobileTextSize,
    defaultTaskEmoji,
    setDefaultTaskEmoji,
    accent,
    colorChosen,
    chooseAccent,
    favoritePalettes,
    setFavoritePalettes,
    hiddenPaletteNames,
    setHiddenPaletteNames,
    pageEmojis,
    setPageEmojis,
    checkShape,
    setCheckShape,
  }
}

export type Preferences = ReturnType<typeof usePreferences>
