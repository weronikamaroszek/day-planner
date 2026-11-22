/**
 * The header that Spring Security expects on every request that changes data
 * (POST, PUT, DELETE). It protects against cross-site request forgery (CSRF).
 */
export async function csrfHeaders(): Promise<Record<string, string>> {
  const response = await fetch('/api/csrf', { credentials: 'same-origin' })
  if (!response.ok) throw new Error('CSRF unavailable')
  const csrf = (await response.json()) as { headerName: string; token: string }
  return { [csrf.headerName]: csrf.token }
}
