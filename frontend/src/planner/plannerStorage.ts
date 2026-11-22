/** Key-value storage for the planner. localStorage matches it, and so does the account sync. */
export interface PlannerStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/**
 * Storage that keeps each account's data under its own key prefix.
 * Guest keys stay unchanged for compatibility with existing browser data.
 */
export function createPlannerStorage(
  storage: PlannerStorage,
  accountId: string | null = null,
): PlannerStorage {
  if (accountId !== null && (typeof accountId !== 'string' || !accountId.trim())) {
    throw new Error('An account id is required')
  }
  const keyFor = (key: string) =>
    accountId === null ? key : `day-ahead-account:${encodeURIComponent(accountId)}:${key}`
  return {
    getItem(key) {
      return storage.getItem(keyFor(key))
    },
    setItem(key, value) {
      storage.setItem(keyFor(key), value)
    },
  }
}

// Access localStorage lazily so browser privacy restrictions remain catchable by callers.
export const guestStorage: PlannerStorage = {
  getItem(key) {
    return createPlannerStorage(window.localStorage).getItem(key)
  },
  setItem(key, value) {
    createPlannerStorage(window.localStorage).setItem(key, value)
  },
}
