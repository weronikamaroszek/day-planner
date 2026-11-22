export interface PlannerStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}
export function createPlannerStorage(
  storage: PlannerStorage,
  accountId?: string | null,
): PlannerStorage
export const guestStorage: PlannerStorage
