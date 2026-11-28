import { useEffect } from 'react'
import { AccountButton, AccountMenu } from '../account/AccountMenu'
import type { Profile } from '../account/ProfileDialog'
import { navItems } from '../planner/constants'
import type { EmojiPage, View } from '../planner/types'
import { BrandMark } from './BrandMark'
import { LanguageFlags, LanguageMenu } from './LanguageMenu'
import { formatDate, t } from '../i18n'

type HeaderAccount = {
  profile: Profile | null
  menuOpen: boolean
  error: string
  onOpen: (fromMobile: boolean) => void
  onOpenProfile: () => void
  onSignOut: () => void
}

/**
 * The top bar: logo, page links, help, account and Personalize.
 * On phones the links and tools move into a drawer opened by the menu button.
 */
export function AppHeader({
  view,
  today,
  accent,
  pageEmojis,
  navCounts,
  account,
  menuOpen,
  onMenuOpenChange,
  onHome,
  onNavigate,
  onOpenHelp,
  personalizeOpen,
  onOpenPersonalize,
  onLanguageChange,
}: {
  view: View
  today: Date
  accent: string
  pageEmojis: Record<EmojiPage, string>
  /** Number shown next to a page link; pages without a number are left out. */
  navCounts: Partial<Record<View, number>>
  account: HeaderAccount
  menuOpen: boolean
  onMenuOpenChange: (open: boolean) => void
  onHome: () => void
  onNavigate: (view: View) => void
  onOpenHelp: () => void
  personalizeOpen: boolean
  onOpenPersonalize: () => void
  /** Called after the language changes, so the app can show the new texts. */
  onLanguageChange: () => void
}) {
  // While the phone drawer is open, Escape closes it and the page behind it does not scroll.
  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onMenuOpenChange(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen, onMenuOpenChange])

  const shortDate = formatDate(today, { weekday: 'short', month: 'short', day: 'numeric' })
  const showAccountMenu = account.menuOpen && account.profile

  return (
    <>
      <header className="topbar">
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? t.header.closeMenu : t.header.openMenu}
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => onMenuOpenChange(!menuOpen)}
        >
          <span />
          <span />
          <span />
        </button>
        <a
          className="brand"
          href="#today"
          aria-label="Day Ahead"
          onClick={(event) => {
            event.preventDefault()
            onHome()
          }}
        >
          <BrandMark />
        </a>
        <nav
          className={'main-nav ' + (menuOpen ? 'mobile-menu-open' : '')}
          id="main-navigation"
          aria-label={t.header.mainNavigation}
        >
          <div className="mobile-drawer-heading">
            <div className="drawer-date">
              <span aria-hidden="true">☼</span>
              {shortDate}
            </div>
            <button
              type="button"
              aria-label={t.header.closeMenu}
              onClick={() => onMenuOpenChange(false)}
            >
              ×
            </button>
          </div>
          <div className="topbar-tools">
            <button
              type="button"
              className="help-button"
              aria-haspopup="dialog"
              onClick={onOpenHelp}
            >
              <span aria-hidden="true">💡</span> {t.header.help}
            </button>
            <LanguageMenu onChange={onLanguageChange} />
            {/* Only the owner has an account, so guests see no Sign in button; the owner signs in at /login. */}
            {account.profile && (
              <div className="desktop-account-control">
                <AccountButton
                  className="sign-in-button"
                  profile={account.profile}
                  menuOpen={account.menuOpen}
                  onClick={() => account.onOpen(false)}
                />
                {showAccountMenu && (
                  <AccountMenu
                    className="account-menu desktop-account-menu"
                    error={account.error}
                    onProfile={account.onOpenProfile}
                    onSignOut={account.onSignOut}
                  />
                )}
              </div>
            )}
            <div className="color-control">
              <button
                className="color-button"
                aria-expanded={personalizeOpen}
                aria-label={t.header.personalizeLabel}
                onClick={onOpenPersonalize}
              >
                <span className="color-button-dot" style={{ background: accent }} />
                {t.header.personalize}
              </button>
            </div>
            <div className="date-pill">
              <span>☼</span>
              {shortDate}
            </div>
          </div>
          <div className="nav-links">
            {navItems.map((page) => (
              <button
                key={page}
                className={'nav-item ' + (view === page ? 'active' : '')}
                onClick={() => onNavigate(page)}
              >
                <span className="nav-emoji" aria-hidden="true">
                  {pageEmojis[page]}
                </span>
                <span className="nav-label">{t.nav[page]}</span>
                {navCounts[page] !== undefined && (
                  <span className="nav-count">{navCounts[page]}</span>
                )}
              </button>
            ))}
          </div>
          {account.profile && (
            <AccountButton
              className="sign-in-button mobile-drawer-sign-in"
              profile={account.profile}
              menuOpen={account.menuOpen}
              onClick={() => account.onOpen(true)}
            />
          )}
          {showAccountMenu && (
            <AccountMenu
              className="mobile-account-menu"
              error={account.error}
              onProfile={account.onOpenProfile}
              onSignOut={account.onSignOut}
            />
          )}
          <button
            type="button"
            className="help-button mobile-drawer-help"
            aria-haspopup="dialog"
            onClick={onOpenHelp}
          >
            <span aria-hidden="true">💡</span> {t.header.help}
          </button>
          <LanguageFlags className="mobile-language-options" onChange={onLanguageChange} />
        </nav>
      </header>
      {menuOpen && (
        <button
          className="mobile-menu-backdrop"
          type="button"
          aria-label={t.header.closeMenu}
          onClick={() => onMenuOpenChange(false)}
        />
      )}
    </>
  )
}
