import type { Profile } from '../ProfileDialog'

/** "Sign in" for guests, or "Hello, name ▾" that opens the account menu. */
export function AccountButton({
  className,
  profile,
  menuOpen,
  onClick,
}: {
  className: string
  profile: Profile | null
  menuOpen: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={className}
      aria-expanded={profile ? menuOpen : undefined}
      onClick={onClick}
    >
      <span aria-hidden="true">{profile?.avatar ?? '👋'}</span>{' '}
      {profile ? `Hello${profile.name ? ', ' + profile.name : '!'} ▾` : 'Sign in'}
    </button>
  )
}

export function AccountMenu({
  className,
  error,
  onProfile,
  onSignOut,
}: {
  className: string
  error: string
  onProfile: () => void
  onSignOut: () => void
}) {
  return (
    <div className={className} role="group" aria-label="Account">
      <button type="button" onClick={onProfile}>
        Profile
      </button>
      <button type="button" onClick={onSignOut}>
        Sign out
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
