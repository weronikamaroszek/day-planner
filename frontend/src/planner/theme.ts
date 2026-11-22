import type { CSSProperties } from 'react'
import type { CheckShape } from './types'

const checkRadius: Record<CheckShape, string> = {
  circle: '50%',
  square: '1px',
  rounded: '5px',
  diamond: '2px',
}

/**
 * Text colour that stays readable on the accent colour: dark on light colours,
 * white on dark ones. Uses the relative luminance formula from WCAG.
 */
function readableInkFor(accent: string): string {
  const [red, green, blue] = [1, 3, 5]
    .map((start) => parseInt(accent.slice(start, start + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722
  return luminance > 0.179 ? '#17211c' : '#ffffff'
}

/** CSS variables that styles.css uses for the chosen colour and checkbox shape. */
export function themeStyle(accent: string, checkShape: CheckShape): CSSProperties {
  return {
    '--accent': accent,
    '--accent-ink': readableInkFor(accent),
    '--check-radius': checkRadius[checkShape],
  } as CSSProperties
}
