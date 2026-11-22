import { test } from 'node:test'
import assert from 'node:assert/strict'
import { syncTaskEmoji, resolveTaskEmoji } from '../src/planner/taskEmoji.ts'

test('editing a linked emoji updates Pinned and active plans without rewriting history or other tasks', () => {
  const linked = { id: 'plan', notebookTaskId: 'routine', emoji: '🌱', completed: true }
  const unrelated = { id: 'other', notebookTaskId: 'other', emoji: '🎃' }
  const store = {
    notebook: [{ id: 'routine', emoji: '🌱', pinned: true }],
    plans: {
      '2026-10-30': [linked],
      '2026-10-31': [linked, unrelated],
      '2026-11-01': [linked],
    },
  }
  const updated = syncTaskEmoji(store, 'routine', '💪', '2026-10-31')
  assert.equal(updated.notebook[0].emoji, '💪')
  assert.equal(updated.plans['2026-10-31'][0].emoji, '💪')
  assert.equal(updated.plans['2026-11-01'][0].emoji, '💪')
  assert.equal(updated.plans['2026-10-31'][0].completed, true)
  assert.equal(updated.plans['2026-10-31'][1], unrelated)
  assert.equal(updated.plans['2026-10-30'], store.plans['2026-10-30'])
  assert.equal(store.notebook[0].emoji, '🌱')
  assert.equal(syncTaskEmoji(store, undefined, '💪', '2026-10-31'), store)
})

test('inherited emoji follows the default while a custom choice stays unchanged', () => {
  assert.equal(resolveTaskEmoji('', '🌱'), '🌱')
  assert.equal(resolveTaskEmoji('', '🤹'), '🤹')
  assert.equal(resolveTaskEmoji('💪', '🤹'), '💪')
})
