import { useState, type FormEvent } from 'react'

export type AuthMode = 'login' | 'register'

export function AuthScreen({ mode, onModeChange, onBack }: { mode: AuthMode; onModeChange: (mode: AuthMode) => void; onBack: () => void }) {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const register = mode === 'register'
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('Accounts are not connected yet. You can return to your planner for now.')
  }
  return <main className="auth-page">
    <section className="auth-card" aria-labelledby="auth-title">
      <img className="auth-sun" src="/day-ahead-sun.png" alt="Day Ahead sun looking toward tomorrow" />
      <h1 id="auth-title">{register ? 'Create your account' : 'Welcome back'}</h1>
      <p className="auth-intro">{register ? 'A little planning. More room to breathe.' : 'A quiet moment to plan what comes next.'}</p>
      <div className="auth-tabs" aria-label="Account options">
        <button type="button" aria-pressed={!register} onClick={() => onModeChange('login')}>Sign in</button>
        <button type="button" aria-pressed={register} onClick={() => onModeChange('register')}>Create account</button>
      </div>
      <form onSubmit={submit} className="auth-form">
        <label htmlFor="auth-email">Email<input id="auth-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label htmlFor="auth-password">Password<span className="auth-password-field"><input id="auth-password" aria-label="Password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'Choose a password' : 'Enter your password'} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></span></label>
        <button className="auth-submit" type="submit">{register ? 'Create account' : 'Sign in'}</button>
        <p className="auth-preview" role="status">{message || 'Preview only. Sign-in and account creation are not available yet.'}</p>
      </form>
      <button className="auth-back" type="button" onClick={onBack}>Back to my planner</button>
    </section>
  </main>
}
