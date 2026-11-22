import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pickLanguage } from '../src/i18n/language.ts'

test('the first supported language from the browser list is used', () => {
  assert.equal(pickLanguage(['pl-PL', 'en-US']), 'pl')
  assert.equal(pickLanguage(['de-DE', 'sv-SE', 'pl']), 'sv')
  assert.equal(pickLanguage(['SV']), 'sv')
})

test('English is used when no language is supported or the list is empty', () => {
  assert.equal(pickLanguage(['de-DE', 'fr']), 'en')
  assert.equal(pickLanguage([]), 'en')
})
