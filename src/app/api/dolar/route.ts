import { NextResponse } from 'next/server'

// Proxy a DolarAPI (https://dolarapi.com) — gratis, sin API key.
//
// Va por el servidor y no directo desde el browser por dos razones:
//   1. DolarAPI no documenta su política de CORS, así que llamarla desde el
//      cliente puede fallar según el navegador.
//   2. Es un proyecto comunitario sin rate limits publicados. Cacheando acá
//      le pegamos una vez cada 10 minutos en lugar de una por visita.

const DOLAR_API = 'https://dolarapi.com/v1/dolares'

/** Solo los dos que nos interesan, en este orden. */
const CASAS = ['oficial', 'blue'] as const

type DolarApiRate = {
  moneda: string
  casa: string
  nombre: string
  compra: number
  venta: number
  fechaActualizacion: string
}

/** Cachea la respuesta de este endpoint 10 minutos. */
export const revalidate = 600

export async function GET() {
  try {
    const res = await fetch(DOLAR_API, {
      headers: { Accept: 'application/json' },
      // Cache de datos de Next: la llamada saliente también se cachea.
      next: { revalidate: 600 },
      // Si DolarAPI se cuelga, no arrastramos la request con ella.
      signal: AbortSignal.timeout(8000),
    })

    if (!res.ok) {
      return NextResponse.json(
        { error: `DolarAPI respondió ${res.status}` },
        { status: 502 },
      )
    }

    const all = (await res.json()) as DolarApiRate[]

    // Devolvemos solo oficial y blue, en orden fijo, para no depender del
    // orden en que los mande la API.
    const rates = CASAS
      .map(casa => all.find(r => r.casa === casa))
      .filter((r): r is DolarApiRate => Boolean(r))

    return NextResponse.json({ rates })
  } catch (err) {
    console.error('dolar proxy error:', err)
    return NextResponse.json(
      { error: 'No se pudo obtener la cotización' },
      { status: 502 },
    )
  }
}
