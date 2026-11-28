import { useEffect, useState, type SubmitEvent } from 'react'
import { csrfHeaders } from './csrf'
import { t } from '../i18n'

export type AuthMode = 'login' | 'register'

export function AuthScreen({
  mode,
  onModeChange,
  onBack,
  onSignedIn,
}: {
  mode: AuthMode
  onModeChange: (mode: AuthMode) => void
  onBack: () => void
  onSignedIn: () => void
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [registrationOpen, setRegistrationOpen] = useState(false)
  useEffect(() => {
    let active = true
    fetch('/api/me', { credentials: 'same-origin' })
      .then((response) => {
        if (active && response.ok) setSignedIn(true)
      })
      .catch(() => {})
    // Registration stays closed unless the server confirms it is open.
    fetch('/api/registration', { credentials: 'same-origin', cache: 'no-store' })
      .then((response) =>
        response.ok ? (response.json() as Promise<{ open?: unknown }>) : { open: false },
      )
      .then((status) => {
        if (!active) return
        setRegistrationOpen(status.open === true)
        if (status.open !== true && mode === 'register') onModeChange('login')
      })
      .catch(() => {
        if (active && mode === 'register') onModeChange('login')
      })
    return () => {
      active = false
    }
  }, [])
  async function logout() {
    setBusy(true)
    setSuccess(false)
    try {
      const result = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: await csrfHeaders(),
      })
      if (!result.ok) throw new Error('logout')
      setSignedIn(false)
      setMessage(t.auth.signedOut)
      setSuccess(true)
    } catch {
      setMessage(t.auth.signOutFailed)
    } finally {
      setBusy(false)
    }
  }
  const register = mode === 'register'
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setSuccess(false)
    if (register && data.get('password') !== data.get('confirmPassword')) {
      setMessage(t.auth.passwordsDiffer)
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const response = await fetch(register ? '/api/accounts' : '/api/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(await csrfHeaders()) },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      })
      if (response.ok) {
        form.reset()
        setSuccess(true)
        if (register) setMessage(t.auth.accountReady)
        else {
          setSignedIn(true)
          onSignedIn()
        }
      } else if (response.status === 429) setMessage(t.auth.tooManyAttempts)
      else if (register && response.status === 403) {
        setRegistrationOpen(false)
        setMessage(t.auth.registrationUnavailable)
      } else if (register && response.status === 400) setMessage(t.auth.checkDetails)
      else setMessage(register ? t.auth.cannotCreate : t.auth.wrongCredentials)
    } catch {
      setMessage(t.auth.cannotConnect)
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <img className="auth-sun" src="/day-ahead-sun.png" alt={t.auth.sunAlt} />
        <h1 id="auth-title">{register ? t.auth.registerTitle : t.auth.loginTitle}</h1>
        <p className="auth-intro">{register ? t.auth.registerIntro : t.auth.loginIntro}</p>
        <div className="auth-tabs" aria-label={t.auth.options}>
          <button type="button" aria-pressed={!register} onClick={() => onModeChange('login')}>
            {t.auth.signIn}
          </button>
          <button
            type="button"
            aria-pressed={register}
            disabled={!registrationOpen}
            aria-describedby={registrationOpen ? undefined : 'auth-registration-closed'}
            onClick={() => onModeChange('register')}
          >
            {t.auth.createAccount}
          </button>
        </div>
        {!registrationOpen && (
          <p id="auth-registration-closed" className="auth-preview auth-registration-closed">
            {t.auth.registrationClosed}
          </p>
        )}
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="auth-email">
            {t.auth.email}
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder={t.auth.emailPlaceholder}
              required
            />
          </label>
          <label htmlFor="auth-password">
            {t.auth.password}
            <span className="auth-password-field">
              <input
                id="auth-password"
                aria-label={t.auth.password}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                placeholder={register ? t.auth.choosePassword : t.auth.enterPassword}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? t.auth.hide : t.auth.show}
              </button>
            </span>
          </label>
          {register && (
            <label htmlFor="auth-confirm-password">
              {t.auth.confirmPassword}
              <span className="auth-password-field">
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type={showConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder={t.auth.enterPasswordAgain}
                  required
                />
                <button
                  type="button"
                  aria-label={showConfirmation ? t.auth.hideConfirmation : t.auth.showConfirmation}
                  aria-pressed={showConfirmation}
                  onClick={() => setShowConfirmation((value) => !value)}
                >
                  {showConfirmation ? t.auth.hide : t.auth.show}
                </button>
              </span>
            </label>
          )}
          <button className="auth-submit" type="submit" disabled={busy || signedIn}>
            {busy ? t.auth.pleaseWait : register ? t.auth.createAccount : t.auth.signIn}
          </button>
          <p className={'auth-preview' + (success ? ' auth-success' : '')} role="status">
            {message}
          </p>
        </form>
        {signedIn && (
          <button type="button" className="auth-back" disabled={busy} onClick={logout}>
            {t.auth.signOut}
          </button>
        )}
        <button className="auth-back auth-back-to-planner" type="button" onClick={onBack}>
          <span aria-hidden="true">← 🏠</span> {t.auth.backToPlanner}
        </button>
      </section>
    </main>
  )
}
