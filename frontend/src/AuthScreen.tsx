import { useEffect, useState, type FormEvent } from 'react'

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
      const response = await fetch('/api/csrf', { credentials: 'same-origin' })
      if (!response.ok) throw new Error('csrf')
      const csrf = (await response.json()) as { headerName: string; token: string }
      const result = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { [csrf.headerName]: csrf.token },
      })
      if (!result.ok) throw new Error('logout')
      setSignedIn(false)
      setMessage('Signed out. Plans remain on this device.')
      setSuccess(true)
    } catch {
      setMessage('Unable to sign out. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const register = mode === 'register'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setSuccess(false)
    if (register && data.get('password') !== data.get('confirmPassword')) {
      setMessage('Passwords do not match. Please check and try again.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const csrfResponse = await fetch('/api/csrf', { credentials: 'same-origin' })
      if (!csrfResponse.ok) throw new Error('csrf')
      const csrf = (await csrfResponse.json()) as { headerName: string; token: string }
      const response = await fetch(register ? '/api/accounts' : '/api/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', [csrf.headerName]: csrf.token },
        body: JSON.stringify({ email: data.get('email'), password: data.get('password') }),
      })
      if (response.ok) {
        form.reset()
        setSuccess(true)
        if (register)
          setMessage(
            'Your account is ready! You can sign in now. Guest plans stay on this device until imported.',
          )
        else {
          setSignedIn(true)
          onSignedIn()
        }
      } else if (response.status === 429)
        setMessage('Too many attempts. Please wait a minute and try again.')
      else if (register && response.status === 403) {
        setRegistrationOpen(false)
        setMessage('New accounts are not available yet.')
      } else if (register && response.status === 400)
        setMessage('Check your email and use a password of at least 12 characters.')
      else
        setMessage(
          register
            ? 'Unable to create this account. Please check your details.'
            : 'Email or password is incorrect.',
        )
    } catch {
      setMessage('Unable to connect. Please make sure the local backend is running.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <img
          className="auth-sun"
          src="/day-ahead-sun.png"
          alt="Day Ahead sun looking toward tomorrow"
        />
        <h1 id="auth-title">{register ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-intro">
          {register
            ? 'A little planning. More room to breathe.'
            : 'A quiet moment to plan what comes next.'}
        </p>
        <div className="auth-tabs" aria-label="Account options">
          <button type="button" aria-pressed={!register} onClick={() => onModeChange('login')}>
            Sign in
          </button>
          <button
            type="button"
            aria-pressed={register}
            disabled={!registrationOpen}
            aria-describedby={registrationOpen ? undefined : 'auth-registration-closed'}
            onClick={() => onModeChange('register')}
          >
            Create account
          </button>
        </div>
        {!registrationOpen && (
          <p id="auth-registration-closed" className="auth-preview auth-registration-closed">
            New accounts are not available yet. You can keep planning as a guest.
          </p>
        )}
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="auth-email">
            Email
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </label>
          <label htmlFor="auth-password">
            Password
            <span className="auth-password-field">
              <input
                id="auth-password"
                aria-label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                placeholder={register ? 'Choose a password' : 'Enter your password'}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          {register && (
            <label htmlFor="auth-confirm-password">
              Confirm password
              <span className="auth-password-field">
                <input
                  id="auth-confirm-password"
                  name="confirmPassword"
                  type={showConfirmation ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  required
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'
                  }
                  aria-pressed={showConfirmation}
                  onClick={() => setShowConfirmation((value) => !value)}
                >
                  {showConfirmation ? 'Hide' : 'Show'}
                </button>
              </span>
            </label>
          )}
          <button className="auth-submit" type="submit" disabled={busy || signedIn}>
            {busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
          </button>
          <p className={'auth-preview' + (success ? ' auth-success' : '')} role="status">
            {message}
          </p>
        </form>
        {signedIn && (
          <button type="button" className="auth-back" disabled={busy} onClick={logout}>
            Sign out
          </button>
        )}
        <button className="auth-back auth-back-to-planner" type="button" onClick={onBack}>
          <span aria-hidden="true">← 🏠</span> Back to my planner
        </button>
      </section>
    </main>
  )
}
