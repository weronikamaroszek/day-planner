import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createPlannerStorage } from '../src/planner/plannerStorage.ts'

test('guest data and settings survive writes from two distinct accounts', () => {
  const data = new Map([
    ['day-ahead-v1', 'existing guest tasks'],
    ['day-ahead-cool-color', 'pink'],
  ])
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
  const guest = createPlannerStorage(storage)
  const first = createPlannerStorage(storage, 'first')
  const second = createPlannerStorage(storage, 'second')
  assert.equal(first.getItem('day-ahead-v1'), null)
  first.setItem('day-ahead-v1', 'first account tasks')
  second.setItem('day-ahead-v1', 'second account tasks')
  first.setItem('day-ahead-cool-color', 'blue')
  assert.equal(guest.getItem('day-ahead-v1'), 'existing guest tasks')
  assert.equal(guest.getItem('day-ahead-cool-color'), 'pink')
  assert.equal(first.getItem('day-ahead-v1'), 'first account tasks')
  assert.equal(second.getItem('day-ahead-v1'), 'second account tasks')
  assert.equal(second.getItem('day-ahead-cool-color'), null)
})
