type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

/**
 * Picks the right word form for a number, for example in Polish
 * "1 zadanie", "2 zadania", "5 zadań". "#" in the form is replaced with the number.
 */
export function plural(locale: string, count: number, forms: PluralForms): string {
  const rule = new Intl.PluralRules(locale).select(count)
  return (forms[rule] ?? forms.other).replace('#', String(count))
}
