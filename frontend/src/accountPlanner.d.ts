export type AccountPlannerSnapshot = {
  notebook: unknown[]
  plans: Record<string, unknown[]>
  settings: Record<string, string>
  revision: number
}
export function loadAccountPlanner(
  request?: typeof fetch,
): Promise<{ accountId: string; planner: AccountPlannerSnapshot }>
