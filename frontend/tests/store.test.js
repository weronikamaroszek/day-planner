import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readStore } from '../src/planner/store.ts'

function memoryStorage(entries) {
  const data = new Map(entries)
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
}

test('readable planner data is loaded and nothing is copied', () => {
  const saved = JSON.stringify({ notebook: [{ id: 'a', title: 'Read' }], plans: {} })
  const storage = memoryStorage([['day-ahead-v1', saved]])
  const store = readStore(storage)
  assert.deepEqual(store.notebook, [{ id: 'a', title: 'Read', emoji: '', pinned: false }])
  assert.equal(storage.data.has('day-ahead-v1-unreadable'), false)
})

test('unreadable planner data is copied before the planner starts empty', () => {
  const storage = memoryStorage([['day-ahead-v1', '{"notebook": [broken']])
  assert.deepEqual(readStore(storage), { notebook: [], plans: {} })
  assert.equal(storage.data.get('day-ahead-v1-unreadable'), '{"notebook": [broken')
})

test('a later failure does not replace the first unreadable copy', () => {
  const storage = memoryStorage([
    ['day-ahead-v1', '{"plans": "wrong shape"}'],
    ['day-ahead-v1-unreadable', 'the first broken data'],
  ])
  readStore(storage)
  assert.equal(storage.data.get('day-ahead-v1-unreadable'), 'the first broken data')
})
