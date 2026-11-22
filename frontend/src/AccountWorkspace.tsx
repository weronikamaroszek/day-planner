import { useEffect, useRef, useState } from 'react'
import App from './App'
import { guestStorage, type PlannerStorage } from './planner/plannerStorage'
import { csrfHeaders } from './account/csrf'
import { loadAccountPlanner } from './account/accountPlanner'

type Workspace = { id: string; storage: PlannerStorage; flush: () => Promise<boolean> }

export default function AccountWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null)
  const [status, setStatus] = useState('Loading your planner…')
  const [error, setError] = useState(false)
  const [conflict, setConflict] = useState(false)
  const retry = useRef<() => Promise<boolean>>(async () => false)
  const resolve = useRef<{ useServer: () => void; keepLocal: () => Promise<void> } | null>(null)
  const generation = useRef(0)
  const stopWatching = useRef<() => void>(() => {})

  async function load() {
    const current = ++generation.current
    stopWatching.current()
    setWorkspace(null)
    setStatus('Loading your planner…')
    setError(false)
    setConflict(false)
    resolve.current = null
    try {
      const me = await fetch('/api/me', { cache: 'no-store' })
      if (current !== generation.current) return
      if (me.status === 401 || me.status === 403) {
        setWorkspace({ id: 'guest', storage: guestStorage, flush: async () => true })
        setStatus('Guest planner · saved in this browser')
        return
      }
      if (!me.ok) throw new Error('session')
      const { id } = (await me.json()) as { id: string }
      const loaded = await loadAccountPlanner()
      if (loaded.accountId !== id) throw new Error('account changed')
      const remote = loaded.planner
      if (current !== generation.current) return
      const draftKey = `day-ahead-pending:${id}`
      let revision = remote.revision
      let values: Record<string, string> = {
        ...remote.settings,
        'day-ahead-v1': JSON.stringify(
          { notebook: remote.notebook, plans: remote.plans },
          (key, value) => (key === 'notebookTaskId' && value === null ? undefined : value),
        ),
      }
      let dirty = false
      let blocked = false
      const pending = localStorage.getItem(draftKey)
      if (pending) {
        const saved = JSON.parse(pending) as { revision: number; values: Record<string, string> }
        values = saved.values
        dirty = true
        blocked = saved.revision !== revision
      }
      let timer: ReturnType<typeof setTimeout> | undefined
      let active: Promise<boolean> | null = null
      const persist = () => localStorage.setItem(draftKey, JSON.stringify({ revision, values }))
      const publish = (message: string, failed = false) => {
        if (current === generation.current) {
          setStatus(message)
          setError(failed)
        }
      }
      const markConflict = (message: string) => {
        blocked = true
        if (current === generation.current) setConflict(true)
        publish(message, true)
      }
      resolve.current = {
        // Discard this browser's unsaved draft and reload the account data.
        useServer: () => {
          localStorage.removeItem(draftKey)
          void load()
        },
        // Overwrite the server with this browser's draft, based on the latest server revision.
        keepLocal: async () => {
          try {
            const latest = await loadAccountPlanner()
            if (current !== generation.current || latest.accountId !== id) return
            revision = latest.planner.revision
            blocked = false
            dirty = true
            setConflict(false)
            persist()
            await save()
          } catch {
            publish(
              'Could not reach the server. Your local changes are preserved. Try again when connected.',
              true,
            )
          }
        },
      }
      async function save(): Promise<boolean> {
        if (timer) clearTimeout(timer)
        if (active) {
          const ok = await active
          return ok && dirty ? save() : ok
        }
        if (blocked) {
          markConflict(
            'Conflict: your local changes are preserved. Sign out or reload will not discard them.',
          )
          return false
        }
        if (!dirty) return true
        const sent = JSON.stringify(values)
        active = (async () => {
          try {
            publish('Saving…')
            const identity = await fetch('/api/me', { cache: 'no-store' })
            if (!identity.ok || (await identity.json()).id !== id)
              throw new Error('session changed')
            const settings = { ...values }
            delete settings['day-ahead-v1']
            const data = { ...JSON.parse(values['day-ahead-v1']), settings, revision }
            const notebookIds = new Set(data.notebook.map((task: { id: string }) => task.id))
            for (const items of Object.values(data.plans) as Array<
              Array<{ notebookTaskId?: string | null }>
            >) {
              for (const item of items)
                if (item.notebookTaskId && !notebookIds.has(item.notebookTaskId))
                  delete item.notebookTaskId
            }
            const result = await fetch(revision === 0 ? '/api/planner/import' : '/api/planner', {
              method: revision === 0 ? 'POST' : 'PUT',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', ...(await csrfHeaders()) },
              body: JSON.stringify(data),
            })
            if (result.status === 409) {
              markConflict(
                'Conflict: another device saved newer data. Your local changes are preserved.',
              )
              return false
            }
            if (!result.ok) throw new Error('save')
            revision++
            dirty = sent !== JSON.stringify(values)
            if (dirty) persist()
            else localStorage.removeItem(draftKey)
            publish(dirty ? 'Changes waiting to save…' : 'Saved to your account')
            return true
          } catch {
            publish(
              'Not saved to your account. Your changes remain on this device. Retry when connected.',
              true,
            )
            return false
          }
        })()
        const ok = await active
        active = null
        return ok && dirty ? save() : ok
      }
      const storage: PlannerStorage = {
        getItem: (key) => values[key] ?? null,
        setItem: (key, value) => {
          if (current !== generation.current || values[key] === value) return
          values = { ...values, [key]: value }
          dirty = true
          try {
            persist()
          } catch {
            blocked = true
            publish(
              'Local storage is full. Keep this page open; changes have not been saved.',
              true,
            )
            return
          }
          publish('Changes waiting to save…')
          if (timer) clearTimeout(timer)
          timer = setTimeout(() => {
            void save()
          }, 600)
        },
      }
      retry.current = save
      // Returning to the app reloads newer data from other devices, but never while local changes are unsaved.
      let lastCheck = 0
      const refreshIfNewer = async () => {
        if (document.visibilityState !== 'visible' || Date.now() - lastCheck < 5000) return
        if (dirty || blocked || active || current !== generation.current) return
        lastCheck = Date.now()
        try {
          const latest = await loadAccountPlanner()
          if (
            current === generation.current &&
            latest.accountId === id &&
            latest.planner.revision !== revision &&
            !dirty &&
            !blocked &&
            !active
          )
            void load()
        } catch {
          /* Offline: keep showing the current data. */
        }
      }
      const onReturn = () => {
        void refreshIfNewer()
      }
      document.addEventListener('visibilitychange', onReturn)
      window.addEventListener('focus', onReturn)
      stopWatching.current = () => {
        document.removeEventListener('visibilitychange', onReturn)
        window.removeEventListener('focus', onReturn)
      }
      setWorkspace({ id, storage, flush: save })
      if (blocked)
        markConflict(
          'Conflict: a saved local draft differs from the server. Your draft is preserved.',
        )
      else publish(dirty ? 'Local changes waiting to save…' : 'Account planner')
      if (dirty && !blocked) void save()
    } catch {
      if (current === generation.current) {
        setStatus('Could not load your planner. Check the connection and retry.')
        setError(true)
        retry.current = async () => {
          await load()
          return true
        }
      }
    }
  }
  useEffect(() => {
    void load()
    return () => {
      generation.current++
      stopWatching.current()
    }
  }, [])
  return (
    <>
      {(!workspace || error) && (
        <div className="workspace-status" role={error ? 'alert' : 'status'}>
          {status}
          {conflict ? (
            <>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Load the version saved on the server? Changes saved only in this browser will be discarded.',
                    )
                  )
                    resolve.current?.useServer()
                }}
              >
                Use server version
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Replace the server version with this browser's version? Changes made on other devices since then will be overwritten.",
                    )
                  )
                    void resolve.current?.keepLocal()
                }}
              >
                Keep this device's version
              </button>
            </>
          ) : (
            error && (
              <button type="button" onClick={() => void retry.current()}>
                Retry
              </button>
            )
          )}
        </div>
      )}
      {workspace && (
        <App
          key={workspace.id}
          storage={workspace.storage}
          isGuest={workspace.id === 'guest'}
          onSessionChanged={() => void load()}
          beforeSignOut={workspace.flush}
        />
      )}
    </>
  )
}
