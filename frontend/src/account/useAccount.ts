import { useEffect, useState } from 'react'
import { csrfHeaders } from './csrf'
import type { Profile } from './ProfileDialog'

type AccountOptions = {
  /** Saves pending changes; returns false if they could not be saved. */
  beforeSignOut?: () => Promise<boolean>
  /** Called after sign-out so the workspace can reload as a guest. */
  onSessionChanged?: () => void
  /** Called after sign-out so the page can close its own menus. */
  onSignedOut?: () => void
}

/**
 * The signed-in user's profile, the account menu and sign-out.
 * The profile is null for guests.
 */
export function useAccount({ beforeSignOut, onSessionChanged, onSignedOut }: AccountOptions) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [accountMenu, setAccountMenu] = useState(false)
  useEffect(() => {
    if (!accountMenu) return
    const closeOutside = (event: PointerEvent) => {
      const target = event.target
      if (
        !(target instanceof Element) ||
        !target.closest('.desktop-account-control, .mobile-drawer-sign-in, .mobile-account-menu')
      ) {
        setAccountMenu(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenu(false)
    }
    document.addEventListener('pointerdown', closeOutside, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [accountMenu])
  const [accountError, setAccountError] = useState('')
  async function refreshProfile() {
    try {
      const response = await fetch('/api/profile', { credentials: 'same-origin' })
      if (response.ok) setProfile((await response.json()) as Profile)
      else setProfile(null)
    } catch {
      setProfile(null)
    }
  }
  useEffect(() => {
    void refreshProfile()
  }, [])
  async function signOut() {
    try {
      if (beforeSignOut && !(await beforeSignOut())) {
        setAccountError(
          'Your changes are not saved yet. Please resolve the save error before signing out.',
        )
        return
      }
      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: await csrfHeaders(),
      })
      if (!response.ok) throw new Error('logout failed')
      setProfile(null)
      setAccountMenu(false)
      onSignedOut?.()
      setAccountError('')
      onSessionChanged?.()
    } catch {
      setAccountError('Could not sign out. Please try again.')
    }
  }

  return { profile, setProfile, refreshProfile, accountMenu, setAccountMenu, accountError, signOut }
}
