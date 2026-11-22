/** Guest keys stay unchanged for compatibility with existing browser data. */
export function createPlannerStorage(storage, accountId = null) {
  if (accountId !== null && (typeof accountId !== 'string' || !accountId.trim())) {
    throw new Error('An account id is required')
  }
  const keyFor = (key) =>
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
export const guestStorage = {
  getItem(key) {
    return createPlannerStorage(window.localStorage).getItem(key)
  },
  setItem(key, value) {
    createPlannerStorage(window.localStorage).setItem(key, value)
  },
}
