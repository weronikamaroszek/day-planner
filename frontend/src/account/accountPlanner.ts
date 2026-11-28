/** The planner as the server sends it for a signed-in account. */
export type AccountPlannerSnapshot = {
  notebook: unknown[]
  plans: Record<string, unknown[]>
  settings: Record<string, string>
  revision: number
}

type JsonObject = Record<string, unknown>

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isTask = (task: unknown, completionKey: 'pinned' | 'completed'): task is JsonObject =>
  isObject(task) &&
  typeof task.id === 'string' &&
  typeof task.title === 'string' &&
  typeof task.emoji === 'string' &&
  typeof task[completionKey] === 'boolean'

function isPlannerSnapshot(planner: unknown): planner is AccountPlannerSnapshot {
  if (
    !isObject(planner) ||
    !Array.isArray(planner.notebook) ||
    !isObject(planner.plans) ||
    !isObject(planner.settings) ||
    !Object.values(planner.settings).every((value) => typeof value === 'string') ||
    !Number.isSafeInteger(planner.revision) ||
    (planner.revision as number) < 0
  )
    return false
  return (
    planner.notebook.every((task) => isTask(task, 'pinned')) &&
    Object.entries(planner.plans).every(
      ([date, items]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Array.isArray(items) &&
        items.every(
          (item) =>
            isTask(item, 'completed') &&
            (item.notebookTaskId == null || typeof item.notebookTaskId === 'string'),
        ),
    )
  )
}

/**
 * Reads the signed-in account's planner without changing guest storage.
 * The account is checked before and after, so a sign-in as someone else in another
 * tab during the request cannot mix two accounts' data.
 */
export async function loadAccountPlanner(
  request: typeof fetch = fetch,
): Promise<{ accountId: string; planner: AccountPlannerSnapshot }> {
  async function read(url: string): Promise<unknown> {
    const response = await request(url, { credentials: 'same-origin', cache: 'no-store' })
    if (!response.ok) throw new Error('Account data is unavailable')
    return response.json()
  }
  const before = await read('/api/me')
  const planner = await read('/api/planner')
  const after = await read('/api/me')
  const accountId = isObject(before) ? before.id : undefined
  if (typeof accountId !== 'string' || !isObject(after) || accountId !== after.id)
    throw new Error('Account changed while loading')
  if (!isPlannerSnapshot(planner)) throw new Error('Invalid planner data')
  return { accountId, planner }
}
