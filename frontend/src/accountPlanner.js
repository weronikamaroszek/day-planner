/** Read account data without changing guest storage. Reject an account switch mid-request. */
export async function loadAccountPlanner(request = fetch) {
  async function read(url) {
    const response = await request(url, { credentials: 'same-origin', cache: 'no-store' })
    if (!response.ok) throw new Error('Account data is unavailable')
    return response.json()
  }
  const before = await read('/api/me')
  const planner = await read('/api/planner')
  const after = await read('/api/me')
  if (typeof before.id !== 'string' || before.id !== after.id)
    throw new Error('Account changed while loading')
  if (
    !planner ||
    !Array.isArray(planner.notebook) ||
    !planner.plans ||
    typeof planner.plans !== 'object' ||
    Array.isArray(planner.plans) ||
    !planner.settings ||
    typeof planner.settings !== 'object' ||
    Array.isArray(planner.settings) ||
    !Number.isSafeInteger(planner.revision) ||
    planner.revision < 0
  )
    throw new Error('Invalid planner data')
  const validTask = (task, completionKey) =>
    task &&
    typeof task === 'object' &&
    !Array.isArray(task) &&
    typeof task.id === 'string' &&
    typeof task.title === 'string' &&
    typeof task.emoji === 'string' &&
    typeof task[completionKey] === 'boolean'
  if (
    !planner.notebook.every((task) => validTask(task, 'pinned')) ||
    !Object.entries(planner.plans).every(
      ([date, items]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Array.isArray(items) &&
        items.every(
          (item) =>
            validTask(item, 'completed') &&
            (item.notebookTaskId == null || typeof item.notebookTaskId === 'string'),
        ),
    )
  ) {
    throw new Error('Invalid planner data')
  }
  return { accountId: before.id, planner }
}
