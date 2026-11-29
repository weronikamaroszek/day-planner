import { test } from 'node:test'
import assert from 'node:assert/strict'
import { syncTaskTitle } from '../src/planner/taskTitle.ts'

const today = '2026-11-29'
const store = {
  notebook: [{ id: 'yoga', title: 'Yoga' }],
  plans: {
    '2026-11-28': [{ id: 'past', notebookTaskId: 'yoga', title: 'Yoga', completed: false }],
    '2026-11-29': [
      { id: 'today', notebookTaskId: 'yoga', title: 'Yoga', completed: false },
      { id: 'other', title: 'Read', completed: false },
    ],
    '2026-11-30': [{ id: 'tomorrow', notebookTaskId: 'yoga', title: 'Yoga', completed: false }],
  },
}

test('renaming a Pinned item renames its copies today and tomorrow', () => {
  const updated = syncTaskTitle(store, 'yoga', 'Yoga 20 min', today)
  assert.equal(updated.notebook[0].title, 'Yoga 20 min')
  assert.equal(updated.plans['2026-11-29'][0].title, 'Yoga 20 min')
  assert.equal(updated.plans['2026-11-30'][0].title, 'Yoga 20 min')
})

test('renaming leaves History, done copies and other tasks unchanged', () => {
  const withDone = {
    ...store,
    plans: {
      ...store.plans,
      '2026-11-29': [{ id: 'today', notebookTaskId: 'yoga', title: 'Yoga', completed: true }],
    },
  }
  const updated = syncTaskTitle(withDone, 'yoga', 'Yoga 20 min', today)
  assert.equal(updated.plans['2026-11-28'], withDone.plans['2026-11-28'])
  assert.equal(updated.plans['2026-11-29'][0].title, 'Yoga')
  assert.equal(syncTaskTitle(store, 'yoga', 'X', today).plans['2026-11-29'][1].title, 'Read')
  assert.equal(store.notebook[0].title, 'Yoga')
})
