import { en, type Messages } from './en'
import { pickLanguage, type Language } from './language'
import { pl } from './pl'
import { sv } from './sv'

const dictionaries: Record<Language, Messages> = { en, pl, sv }
const locales: Record<Language, string> = { en: 'en-US', pl: 'pl-PL', sv: 'sv-SE' }

/** Chosen once when the app starts, from the browser's language settings. */
export const language: Language = pickLanguage(
  typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language]),
)

/** The texts in the chosen language, for example `t.nav.today`. */
export const t: Messages = dictionaries[language]

/** A readable date in the chosen language, such as "Sunday, November 22" or "niedziela, 22 listopada". */
export function formatDate(
  date: Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
): string {
  return new Intl.DateTimeFormat(locales[language], options).format(date)
}
