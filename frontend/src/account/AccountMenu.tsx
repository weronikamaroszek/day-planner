import type { Profile } from './ProfileDialog'
import { t } from '../i18n'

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
      <span aria-hidden="true">{profile?.profileEmoji ?? '👋'}</span>{' '}
      {profile ? `${t.account.hello(profile.name)} ▾` : t.account.signIn}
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
    <div className={className} role="group" aria-label={t.account.menuLabel}>
      <button type="button" onClick={onProfile}>
        {t.account.profile}
      </button>
      <button type="button" onClick={onSignOut}>
        {t.account.signOut}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
