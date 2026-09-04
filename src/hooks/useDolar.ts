'use client'
import { useState, useEffect, useCallback } from 'react'
import type { DolarRate } from '@/lib/types'

/**
 * Cotización del dólar oficial y blue, vía nuestro proxy /api/dolar.
 * Si la API de origen no responde, `rates` queda vacío y la tarjeta
 * simplemente no se muestra: no es dato crítico para la app.
 */
export function useDolar() {
  const [rates, setRates] = useState<DolarRate[]>([])
  const [loading, setLoading] = useState(true)

  const fetchRates = useCallback(async () => {
    try {
      const res = await fetch('/api/dolar')
      if (!res.ok) return
      const data = await res.json()
      setRates((data.rates ?? []) as DolarRate[])
    } catch {
      // Silencioso a propósito.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRates()

    // Refresco al volver a la app: si dejaste la pestaña abierta un rato,
    // al volver ves la cotización al día.
    function onVisible() {
      if (document.visibilityState === 'visible') fetchRates()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [fetchRates])

  const oficial = rates.find(r => r.casa === 'oficial') ?? null
  const blue = rates.find(r => r.casa === 'blue') ?? null

  return { oficial, blue, loading, refetch: fetchRates }
}
