'use client'
import { Suspense, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ExpenseForm } from '@/components/expenses/ExpenseForm'
import { VoiceRecorder } from '@/components/expenses/VoiceRecorder'
import { ReceiptUploader } from '@/components/receipt/ReceiptUploader'
import { todayISO } from '@/lib/format'
import type { ExpenseFormData, ParsedExpense } from '@/lib/types'

type Mode = 'manual' | 'voz' | 'ticket'

/**
 * Datos que pueden llegar por querystring. Es la puerta de entrada de las
 * "compras del súper por cargar" (ver components/dashboard/SuperPurchases.tsx):
 * vienen comercio, fecha, categoría y el total estimado ya puestos, y lo único
 * que queda por completar es el importe real.
 */
function prefillFromParams(
  params: { get(key: string): string | null },
): Partial<ExpenseFormData> | null {
  const superListId = params.get('super')
  const monto = params.get('monto')
  const comercio = params.get('comercio')

  if (!superListId && !monto && !comercio) return null

  return {
    amount: monto ?? '',
    merchant: comercio ?? '',
    note: params.get('nota') ?? '',
    category_id: params.get('categoria') ?? '',
    spent_at: params.get('fecha') ?? todayISO(),
    source: superListId ? 'super' : 'manual',
    ...(superListId ? { super_list_id: superListId } : {}),
  }
}

function NuevoGastoContent() {
  const params = useSearchParams()
  const router = useRouter()
  const [mode, setMode] = useState<Mode>((params.get('modo') as Mode) ?? 'manual')

  // El prefill de la URL es la base estable; el del dictado lo pisa mientras
  // dure. Así, si venís de una compra del súper y tocás "Voz" y después volvés
  // a "Manual", no se pierde el vínculo con la lista.
  const urlPrefill = useMemo(() => prefillFromParams(params), [params])
  const [voicePrefill, setVoicePrefill] = useState<Partial<ExpenseFormData> | null>(null)
  const prefilled = voicePrefill ?? urlPrefill

  function handleVoiceResult(parsed: ParsedExpense) {
    setVoicePrefill({
      amount: String(parsed.monto),
      merchant: parsed.comercio ?? '',
      note: parsed.nota ?? '',
      spent_at: parsed.fecha ? `${parsed.fecha}T12:00` : new Date().toISOString().slice(0, 16),
      payment_method: (parsed.medio_de_pago as ExpenseFormData['payment_method']) || '',
    })
    setMode('manual')
  }

  return (
    <div className="px-4 pt-6">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => router.back()}
          className="text-slate-400 text-xl w-8 h-8 flex items-center justify-center"
        >
          &#8592;
        </button>
        <h1 className="text-xl font-bold text-slate-900">Nuevo gasto</h1>
      </div>

      {/* Mode selector */}
      <div className="flex gap-2 mb-6 bg-white rounded-2xl p-1 shadow-sm">
        {(['manual', 'voz', 'ticket'] as Mode[]).map(m => (
          <button
            key={m}
            onClick={() => { setMode(m); setVoicePrefill(null) }}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-colors capitalize ${
              mode === m
                ? 'bg-primary-600 text-white'
                : 'text-slate-500'
            }`}
          >
            {m === 'manual' ? '⌨️ Manual' : m === 'voz' ? '🎙️ Voz' : '📷 Ticket'}
          </button>
        ))}
      </div>

      {mode === 'manual' && <ExpenseForm prefilled={prefilled} />}
      {mode === 'voz' && <VoiceRecorder onResult={handleVoiceResult} />}
      {mode === 'ticket' && <ReceiptUploader />}
    </div>
  )
}

export default function NuevoGastoPage() {
  return (
    <Suspense>
      <NuevoGastoContent />
    </Suspense>
  )
}
