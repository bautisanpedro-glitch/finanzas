'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useExpenses } from '@/hooks/useExpenses'
import { addExpense } from '@/app/actions'
import { formatPaymentMethod, todayISO } from '@/lib/format'
import type { ExpenseFormData, PaymentMethod } from '@/lib/types'

type Props = {
  prefilled?: Partial<ExpenseFormData> | null
  receiptId?: string
  onSaved?: () => void
}

const PAYMENT_METHODS: PaymentMethod[] = ['efectivo', 'debito', 'credito', 'transferencia', 'otro']

export function ExpenseForm({ prefilled, receiptId, onSaved }: Props) {
  const router = useRouter()
  const { categories } = useExpenses()
  const [form, setForm] = useState<ExpenseFormData>({
    amount: '',
    category_id: '',
    merchant: '',
    spent_at: todayISO(),
    payment_method: '',
    note: '',
    source: 'manual',
    ...prefilled,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (prefilled) setForm(f => ({ ...f, ...prefilled }))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(prefilled)])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const amount = parseFloat(String(form.amount).replace(/\./g, '').replace(',', '.'))
    if (isNaN(amount) || amount <= 0) {
      setError('Ingresá un monto válido')
      return
    }
    setSaving(true)
    setError('')
    try {
      await addExpense({
        amount,
        category_id: form.category_id || null,
        merchant: form.merchant,
        spent_at: new Date(form.spent_at).toISOString(),
        payment_method: form.payment_method || null,
        note: form.note,
        source: form.source,
        receipt_id: receiptId || null,
      })
      if (onSaved) onSaved()
      else router.push('/')
    } catch {
      setError('No se pudo guardar el gasto')
      setSaving(false)
    }
  }

  function field(key: keyof ExpenseFormData, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Amount */}
      <div className="bg-white rounded-3xl p-5 shadow-sm text-center">
        <p className="text-slate-400 text-sm mb-2">¿Cuánto gastaste?</p>
        <div className="flex items-center justify-center gap-2">
          <span className="text-3xl font-bold text-slate-400">$</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={form.amount}
            onChange={e => field('amount', e.target.value)}
            className="text-4xl font-bold text-slate-900 w-48 text-center focus:outline-none bg-transparent"
            required
          />
        </div>
      </div>

      {/* Category */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <p className="text-xs text-slate-400 mb-2 font-medium">CATEGORÍA</p>
        <div className="grid grid-cols-4 gap-2">
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => field('category_id', form.category_id === cat.id ? '' : cat.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl border-2 transition-all ${
                form.category_id === cat.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-transparent bg-slate-50'
              }`}
            >
              <span className="text-xl">{cat.icon}</span>
              <span className="text-[10px] text-slate-600 text-center leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Merchant + Date */}
      <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
        <div>
          <label className="text-xs text-slate-400 font-medium block mb-1">COMERCIO</label>
          <input
            type="text"
            placeholder="Supermercado, farmacia..."
            value={form.merchant}
            onChange={e => field('merchant', e.target.value)}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <div>
          <label className="text-xs text-slate-400 font-medium block mb-1">FECHA Y HORA</label>
          <input
            type="datetime-local"
            value={form.spent_at}
            onChange={e => field('spent_at', e.target.value)}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Payment method */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <p className="text-xs text-slate-400 mb-2 font-medium">MEDIO DE PAGO</p>
        <div className="flex flex-wrap gap-2">
          {PAYMENT_METHODS.map(m => (
            <button
              key={m}
              type="button"
              onClick={() => field('payment_method', form.payment_method === m ? '' : m)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                form.payment_method === m
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {formatPaymentMethod(m)}
            </button>
          ))}
        </div>
      </div>

      {/* Note */}
      <div className="bg-white rounded-2xl p-4 shadow-sm">
        <label className="text-xs text-slate-400 font-medium block mb-1">NOTA (opcional)</label>
        <input
          type="text"
          placeholder="Detalle adicional..."
          value={form.note}
          onChange={e => field('note', e.target.value)}
          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {error && <p className="text-red-500 text-sm text-center">{error}</p>}

      <button
        type="submit"
        disabled={saving || !form.amount}
        className="w-full bg-primary-600 text-white py-4 rounded-2xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-transform"
      >
        {saving ? 'Guardando...' : 'Guardar gasto'}
      </button>
    </form>
  )
}
