import { NextRequest, NextResponse } from 'next/server'
import { sessionToken, COOKIE_NAME } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { code } = await req.json()
  const expected = process.env.ACCESS_CODE ?? ''
  if (!code || code !== expected) {
    return NextResponse.json({ error: 'Código incorrecto' }, { status: 401 })
  }
  const token = await sessionToken(code)
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  })
  return res
}
