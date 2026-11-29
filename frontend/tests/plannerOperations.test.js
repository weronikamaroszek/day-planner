import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addNotebookTaskToPlan,
  moveHistoryTaskToAllTasks,
  pinPlanTask,
} from '../src/planner/plannerOperations.ts'

const today = '2026-11-29'
const tomorrow = '2026-11-30'

test('adding an All tasks item to a plan twice adds it once', () => {
  const store = {
    notebook: [
      { id: 'read', title: 'Read', emoji: '', pinned: false },
      { id: 'yoga', title: 'Yoga', emoji: '🧘', pinned: true },
    ],
    plans: {},
  }
  const once = addNotebookTaskToPlan(store, 'read', tomorrow, 'p1')
  assert.deepEqual(once.plans[tomorrow], [{ id: 'p1', title: 'Read', emoji: '', completed: false }])
  assert.deepEqual(
    once.notebook.map((task) => task.id),
    ['yoga'],
  )
  assert.equal(addNotebookTaskToPlan(once, 'read', tomorrow, 'p2'), once)

  const pinned = addNotebookTaskToPlan(once, 'yoga', tomorrow, 'p3')
  assert.equal(pinned.plans[tomorrow][1].notebookTaskId, 'yoga')
  assert.equal(pinned.notebook.length, 1)
  assert.equal(addNotebookTaskToPlan(pinned, 'yoga', tomorrow, 'p4'), pinned)
})

test('pinning a plan task twice creates one routine linked in today and tomorrow', () => {
  const store = {
    notebook: [],
    plans: { [today]: [{ id: 'walk', title: 'Walk', emoji: '🚶', completed: true }] },
  }
  const once = pinPlanTask(store, 'walk', [today, tomorrow], 'r1')
  assert.deepEqual(once.notebook, [{ id: 'r1', title: 'Walk', emoji: '🚶', pinned: true }])
  assert.equal(once.plans[today][0].notebookTaskId, 'r1')
  assert.equal(once.plans[today][0].completed, true)
  assert.deepEqual(once.plans[tomorrow], [
    { id: 'r1-2026-11-30', title: 'Walk', emoji: '🚶', completed: false, notebookTaskId: 'r1' },
  ])
  assert.equal(pinPlanTask(once, 'walk', [today, tomorrow], 'r2'), once)
})

test('moving a History task to All tasks twice moves it once', () => {
  const past = '2026-11-20'
  const store = {
    notebook: [],
    plans: { [past]: [{ id: 'call', title: 'Call mum', emoji: '', completed: false }] },
  }
  const once = moveHistoryTaskToAllTasks(store, 'call', past, 'n1')
  assert.deepEqual(once.notebook, [{ id: 'n1', title: 'Call mum', emoji: '', pinned: false }])
  assert.equal(past in once.plans, false)
  assert.equal(moveHistoryTaskToAllTasks(once, 'call', past, 'n2'), once)
})

test('a History task whose name is already in All tasks only leaves that day', () => {
  const past = '2026-11-20'
  const store = {
    notebook: [{ id: 'old', title: 'call MUM ', emoji: '', pinned: false }],
    plans: {
      [past]: [
        { id: 'call', title: 'Call mum', emoji: '', completed: false },
        { id: 'done', title: 'Shop', emoji: '', completed: true },
      ],
    },
  }
  const updated = moveHistoryTaskToAllTasks(store, 'call', past, 'n1')
  assert.equal(updated.notebook, store.notebook)
  assert.deepEqual(
    updated.plans[past].map((task) => task.id),
    ['done'],
  )
})
