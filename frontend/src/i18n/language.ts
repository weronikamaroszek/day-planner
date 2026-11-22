export const languages = ['en', 'pl', 'sv'] as const
export type Language = (typeof languages)[number]

/**
 * The first language from the browser's preferred list that the app supports,
 * matched on the main part of the tag ("pl-PL" → "pl"). English otherwise.
 */
export function pickLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0]
    const match = languages.find((language) => language === base)
    if (match) return match
  }
  return 'en'
}
