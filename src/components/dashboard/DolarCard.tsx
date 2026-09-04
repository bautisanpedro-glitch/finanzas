'use client'
import { useDolar } from '@/hooks/useDolar'
import { formatARS, formatRelativeTime } from '@/lib/format'
import type { DolarRate } from '@/lib/types'

// Cotización del dólar oficial y blue. Informativa: si la API no responde,
// la tarjeta no se renderiza y el dashboard queda igual que antes.

export function DolarCard() {
  const { oficial, blue, loading } = useDolar()

  if (loading || (!oficial && !blue)) return null

  // La más reciente de las dos, para el "actualizado hace".
  const lastUpdate = [oficial, blue]
    .filter((r): r is DolarRate => r !== null)
    .map(r => r.fechaActualizacion)
    .sort()
    .at(-1)

  return (
    <div className="bg-white rounded-3xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-slate-800">Dólar hoy</h2>
        {lastUpdate && (
          <span className="text-[11px] text-slate-400">
            {formatRelativeTime(lastUpdate)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {oficial && <RateBox rate={oficial} accent="text-slate-800" />}
        {blue && <RateBox rate={blue} accent="text-emerald-600" />}
      </div>
    </div>
  )
}

function RateBox({ rate, accent }: { rate: DolarRate; accent: string }) {
  return (
    <div className="bg-slate-50 rounded-2xl p-3">
      <p className="text-[11px] text-slate-400 uppercase tracking-wide font-medium">
        {rate.nombre}
      </p>
      <p className={`text-xl font-bold mt-0.5 ${accent}`}>
        {formatARS(rate.venta)}
      </p>
      <p className="text-[11px] text-slate-400 mt-0.5">
        compra {formatARS(rate.compra)}
      </p>
    </div>
  )
}
