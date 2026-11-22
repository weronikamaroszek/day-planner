import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDays, dateKey } from '../src/planner/dates.ts'

test('a plan for tomorrow is selected as today on the next day', () => {
  for (const [year, month, day] of [
    [2026, 9, 31],
    [2026, 11, 31],
    [2028, 1, 28],
  ]) {
    const today = new Date(year, month, day, 12)
    const planDate = dateKey(addDays(today, 1))
    const nextDay = new Date(year, month, day + 1, 12)
    const plans = { [planDate]: ['A planned task'] }
    assert.deepEqual(plans[dateKey(nextDay)], ['A planned task'])
    assert.equal(dateKey(today), dateKey(new Date(year, month, day, 12)))
  }
})

test('calendar addition handles daylight saving time', () => {
  const previous = process.env.TZ
  process.env.TZ = 'Europe/Stockholm'
  try {
    assert.equal(dateKey(addDays(new Date(2026, 2, 28, 12), 1)), '2026-03-29')
    assert.equal(dateKey(addDays(new Date(2026, 9, 24, 12), 1)), '2026-10-25')
  } finally {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  }
})
