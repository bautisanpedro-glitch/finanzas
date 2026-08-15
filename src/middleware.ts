import { NextRequest, NextResponse } from 'next/server'
import { COOKIE_NAME } from '@/lib/auth'

const SALT = 'finanzas-familiar-v1'

async function isValid(value: string): Promise<boolean> {
  const code = process.env.ACCESS_CODE ?? ''
  if (!code) return false
  const data = new TextEncoder().encode(`${SALT}:${code}`)
  const hash = await crypto.subtle.digest('SHA-256', data)
  const expected = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('')
  return value.length === expected.length && value === expected
}

export async function middleware(req: NextRequest) {
  const cookie = req.cookies.get(COOKIE_NAME)?.value ?? ''
  const valid = await isValid(cookie)
  if (!valid) {
    const next = encodeURIComponent(req.nextUrl.pathname)
    return NextResponse.redirect(new URL(`/unlock?next=${next}`, req.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!unlock|api/unlock|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons).*)']
}
