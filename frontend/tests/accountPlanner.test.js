import { test } from 'node:test'
import assert from 'node:assert/strict'
import { loadAccountPlanner } from '../src/account/accountPlanner.ts'

const reply = (value) => ({ ok: true, json: async () => value })
const planner = { notebook: [], plans: {}, settings: {}, revision: 0 }

test('loads only the planner for the same signed-in account', async () => {
  const replies = [reply({ id: 'account-a' }), reply(planner), reply({ id: 'account-a' })]
  const calls = []
  const result = await loadAccountPlanner(async (url) => {
    calls.push(url)
    return replies.shift()
  })
  assert.equal(result.accountId, 'account-a')
  assert.deepEqual(result.planner, planner)
  assert.deepEqual(calls, ['/api/me', '/api/planner', '/api/me'])
})

test('rejects account switches and unavailable data', async () => {
  const replies = [reply({ id: 'account-a' }), reply(planner), reply({ id: 'account-b' })]
  await assert.rejects(
    loadAccountPlanner(async () => replies.shift()),
    /Account changed/,
  )
  await assert.rejects(
    loadAccountPlanner(async () => ({ ok: false })),
    /unavailable/,
  )
})

test('rejects malformed account data before it can reach the planner', async () => {
  for (const invalid of [
    { ...planner, notebook: [{ id: 'x', title: 'Task', emoji: '', pinned: 'yes' }] },
    { ...planner, plans: { '2026-11-01': 'not a task list' } },
    { ...planner, settings: [] },
    { ...planner, settings: { 'day-ahead-accent': 5 } },
    { ...planner, settings: { 'day-ahead-accent': null } },
    { ...planner, revision: -1 },
  ]) {
    const replies = [reply({ id: 'account-a' }), reply(invalid), reply({ id: 'account-a' })]
    await assert.rejects(
      loadAccountPlanner(async () => replies.shift()),
      /Invalid planner data/,
    )
  }
})
