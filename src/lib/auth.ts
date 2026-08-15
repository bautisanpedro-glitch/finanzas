const SALT = 'finanzas-familiar-v1'
const COOKIE_NAME = 'fin_auth'

export { COOKIE_NAME }

export async function sessionToken(code: string): Promise<string> {
  const data = new TextEncoder().encode(`${SALT}:${code}`)
  const hash = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
}

export async function isValidCookie(value: string): Promise<boolean> {
  const code = process.env.ACCESS_CODE ?? ''
  if (!code) return false
  const expected = await sessionToken(code)
  return value.length === expected.length && value === expected
}
