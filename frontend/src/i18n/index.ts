import { en, type Messages } from './en'
import { pickLanguage, type Language } from './language'
import { pl } from './pl'
import { sv } from './sv'

const dictionaries: Record<Language, Messages> = { en, pl, sv }
const locales: Record<Language, string> = { en: 'en-US', pl: 'pl-PL', sv: 'sv-SE' }

/** "auto" follows the browser; a language picked in the header overrides it on this device. */
export type LanguageChoice = 'auto' | Language
const CHOICE_KEY = 'day-ahead-language'

function readChoice(): LanguageChoice {
  try {
    const saved = window.localStorage.getItem(CHOICE_KEY)
    return saved === 'en' || saved === 'pl' || saved === 'sv' ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

function resolve(choice: LanguageChoice): Language {
  if (choice !== 'auto') return choice
  return pickLanguage(
    typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language]),
  )
}

// Live bindings: every module that imports these sees the new values after a change.
export let languageChoice: LanguageChoice = readChoice()
export let language: Language = resolve(languageChoice)
/** The texts in the chosen language, for example `t.nav.today`. */
export let t: Messages = dictionaries[language]

/** Sets the page language for screen readers and the title of the browser tab. */
export function applyLanguageToDocument(): void {
  document.documentElement.lang = language
  document.title = t.appTitle
}

/**
 * Remembers the choice in this browser and switches the texts. The caller then
 * re-renders the app so that every component reads the new texts.
 */
export function setLanguageChoice(choice: LanguageChoice): void {
  languageChoice = choice
  try {
    if (choice === 'auto') window.localStorage.removeItem(CHOICE_KEY)
    else window.localStorage.setItem(CHOICE_KEY, choice)
  } catch {
    /* Without storage the choice lasts until the page is reloaded. */
  }
  language = resolve(choice)
  t = dictionaries[language]
  applyLanguageToDocument()
}

/** A readable date in the chosen language, such as "Sunday, November 22" or "niedziela, 22 listopada". */
export function formatDate(
  date: Date,
  options: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' },
): string {
  return new Intl.DateTimeFormat(locales[language], options).format(date)
}
