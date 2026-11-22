import { lazy, Suspense, useState, type FormEvent } from 'react'

export type Profile = { name: string; avatar: string }
const EmojiPicker = lazy(() => import('emoji-picker-react'))

export async function csrfHeaders(): Promise<Record<string, string>> {
  const response = await fetch('/api/csrf', { credentials: 'same-origin' })
  if (!response.ok) throw new Error('CSRF unavailable')
  const csrf = (await response.json()) as { headerName: string; token: string }
  return { [csrf.headerName]: csrf.token }
}

export function ProfileDialog({
  profile,
  onClose,
  onSaved,
}: {
  profile: Profile
  onClose: () => void
  onSaved: (profile: Profile) => void
}) {
  const [name, setName] = useState(profile.name)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [choosingEmoji, setChoosingEmoji] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(await csrfHeaders()) },
        body: JSON.stringify({ name, avatar }),
      })
      if (!response.ok) throw new Error('save failed')
      onSaved((await response.json()) as Profile)
      onClose()
    } catch {
      setError('Could not save your profile. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <form
        className={
          'task-modal profile-dialog' + (choosingEmoji ? ' profile-dialog--emoji-open' : '')
        }
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-title"
        onSubmit={save}
      >
        <div className="modal-heading">
          <h2 id="profile-title">Your profile</h2>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        <label htmlFor="profile-name">
          Display name <small>(optional)</small>
        </label>
        <input
          id="profile-name"
          className="task-input"
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="What should we call you?"
        />
        <p>Choose your emoji</p>
        <div className="profile-emoji-control">
          <button
            className="profile-emoji-trigger"
            type="button"
            aria-label="Choose your profile emoji"
            aria-expanded={choosingEmoji}
            onClick={() => setChoosingEmoji((open) => !open)}
          >
            {avatar} <span>Change emoji</span>
          </button>
          {choosingEmoji && (
            <div
              className="emoji-popover"
              role="dialog"
              aria-label="Choose your profile emoji"
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation()
                  setChoosingEmoji(false)
                }
              }}
            >
              <div className="emoji-picker-heading">
                <span>Choose an emoji</span>
                <button
                  type="button"
                  className="emoji-picker-close"
                  aria-label="Close emoji picker"
                  onClick={() => setChoosingEmoji(false)}
                >
                  ×
                </button>
              </div>
              <Suspense fallback={<div className="emoji-loading">Loading emojis…</div>}>
                <EmojiPicker
                  skinTonesDisabled
                  onEmojiClick={(data) => {
                    setAvatar(data.emoji)
                    setChoosingEmoji(false)
                  }}
                  width="100%"
                  height={360}
                  autoFocusSearch={false}
                  previewConfig={{ showPreview: false }}
                />
              </Suspense>
            </div>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="cancel-button" onClick={onClose}>
            Cancel
          </button>
          <button className="add-button" disabled={busy}>
            Save profile
          </button>
        </div>
      </form>
    </div>
  )
}
