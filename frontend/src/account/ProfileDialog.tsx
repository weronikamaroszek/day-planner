import { Suspense, useState, type SubmitEvent } from 'react'
import { EmojiPicker } from '../components/EmojiPicker'
import { csrfHeaders } from './csrf'
import { t } from '../i18n'

export type Profile = { name: string; profileEmoji: string }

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
  const [profileEmoji, setProfileEmoji] = useState(profile.profileEmoji)
  const [choosingEmoji, setChoosingEmoji] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(await csrfHeaders()) },
        body: JSON.stringify({ name, profileEmoji }),
      })
      if (!response.ok) throw new Error('save failed')
      onSaved((await response.json()) as Profile)
      onClose()
    } catch {
      setError(t.profile.saveFailed)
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
          <h2 id="profile-title">{t.profile.title}</h2>
          <button
            type="button"
            className="modal-close"
            aria-label={t.profile.close}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        <label htmlFor="profile-name">
          {t.profile.displayName} <small>{t.profile.optional}</small>
        </label>
        <input
          id="profile-name"
          className="task-input"
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.profile.namePlaceholder}
        />
        <p>{t.profile.chooseEmoji}</p>
        <div className="profile-emoji-control">
          <button
            className="profile-emoji-trigger"
            type="button"
            aria-label={t.profile.chooseProfileEmoji}
            aria-expanded={choosingEmoji}
            onClick={() => setChoosingEmoji((open) => !open)}
          >
            {profileEmoji} <span>{t.profile.changeEmoji}</span>
          </button>
          {choosingEmoji && (
            <div
              className="emoji-popover"
              role="dialog"
              aria-label={t.profile.chooseProfileEmoji}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation()
                  setChoosingEmoji(false)
                }
              }}
            >
              <div className="emoji-picker-heading">
                <span>{t.emojiPicker.heading}</span>
                <button
                  type="button"
                  className="emoji-picker-close"
                  aria-label={t.emojiPicker.close}
                  onClick={() => setChoosingEmoji(false)}
                >
                  ×
                </button>
              </div>
              <Suspense fallback={<div className="emoji-loading">{t.emojiPicker.loading}</div>}>
                <EmojiPicker
                  skinTonesDisabled
                  onEmojiClick={(data) => {
                    setProfileEmoji(data.emoji)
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
            {t.profile.cancel}
          </button>
          <button className="add-button" disabled={busy}>
            {t.profile.save}
          </button>
        </div>
      </form>
    </div>
  )
}
