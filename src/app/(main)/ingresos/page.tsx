'use client'
import { useState } from 'react'
import { useIncomes } from '@/hooks/useIncomes'
import { useExpenses } from '@/hooks/useExpenses'
import { usePeople } from '@/hooks/usePeople'
import { addIncome, deleteIncome } from '@/app/actions'
import { formatARS, formatDate, formatMonthYear, todayISO } from '@/lib/format'

export default function IngresosPage() {
  const { incomes, totalIncome, loading } = useIncomes()
  const { expenses } = useExpenses()
  const { people } = usePeople()
  const [showAdd, setShowAdd] = useState(false)

  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0)
  const available = totalIncome - totalSpent

  return (
    <div className="p-4 space-y-4 pb-24">
      <header className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ingresos</h1>
          <p className="text-sm text-slate-500 capitalize">{formatMonthYear(new Date())}</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="w-10 h-10 rounded-full bg-primary-600 text-white text-xl flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Agregar ingreso"
        >
          +
        </button>
      </header>

      {/* Balance del mes */}
      <div className="bg-slate-900 rounded-3xl p-5 text-white">
        <p className="text-slate-400 text-sm">Disponible este mes</p>
        <p className={`text-3xl font-bold mt-1 ${available < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
          {formatARS(available)}
        </p>
        <div className="flex gap-4 mt-4 pt-4 border-t border-white/10">
          <div className="flex-1">
            <p className="text-[11px] text-slate-400 uppercase tracking-wide">Ingresó</p>
            <p className="font-semibold text-emerald-400">{formatARS(totalIncome)}</p>
          </div>
          <div className="flex-1">
            <p className="text-[11px] text-slate-400 uppercase tracking-wide">Gastado</p>
            <p className="font-semibold text-rose-400">{formatARS(totalSpent)}</p>
          </div>
        </div>
        {available < 0 && (
          <p className="text-rose-300 text-xs mt-3">
            Estás gastando más de lo que ingresó este mes.
          </p>
        )}
      </div>

      {loading && <p className="text-center text-slate-400 py-8">Cargando...</p>}

      {!loading && incomes.length === 0 && (
        <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
          <p className="text-4xl mb-3">💰</p>
          <p className="font-semibold text-slate-800">Cargá los ingresos del mes</p>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Sueldos, cobros, cualquier plata que entre al hogar.
          </p>
          <button
            onClick={() => setShowAdd(true)}
            className="bg-primary-600 text-white px-5 py-2.5 rounded-xl font-medium"
          >
            Agregar ingreso
          </button>
        </div>
      )}

      {incomes.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm divide-y divide-slate-100">
          {incomes.map(inc => (
            <div key={inc.id} className="flex items-center gap-3 p-4">
              <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-lg flex-shrink-0">
                {inc.people?.emoji ?? '💰'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-slate-800 truncate">
                  {inc.description || 'Ingreso'}
                </p>
                <p className="text-xs text-slate-400">
                  {inc.people?.name ? `${inc.people.name} · ` : ''}
                  {formatDate(inc.received_at)}
                </p>
              </div>
              <p className="font-semibold text-emerald-600 flex-shrink-0">
                +{formatARS(Number(inc.amount))}
              </p>
              <button
                onClick={() => deleteIncome(inc.id)}
                className="text-slate-300 text-lg px-1 flex-shrink-0"
                aria-label="Eliminar ingreso"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddIncomeSheet people={people} onClose={() => setShowAdd(false)} />}
    </div>
  )
}

function AddIncomeSheet({
  people,
  onClose,
}: {
  people: { id: string; name: string; emoji: string }[]
  onClose: () => void
}) {
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [personId, setPersonId] = useState('')
  const [receivedAt, setReceivedAt] = useState(todayISO())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    const value = parseFloat(amount)
    if (isNaN(value) || value <= 0) {
      setError('Ingresá un monto válido')
      return
    }
    setSaving(true)
    setError('')
    try {
      await addIncome({
        amount: value,
        description,
        person_id: personId || null,
        received_at: new Date(receivedAt).toISOString(),
      })
      onClose()
    } catch {
      setError('No se pudo guardar')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full bg-white rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto max-w-lg mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Nuevo ingreso</h2>
          <button onClick={onClose} className="text-slate-400 text-2xl leading-none px-2" aria-label="Cerrar">
            ×
          </button>
        </div>

        <div className="text-center py-2">
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl font-bold text-slate-400">$</span>
            <input
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              autoFocus
              className="text-4xl font-bold text-slate-900 w-44 text-center focus:outline-none bg-transparent"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-slate-400 font-medium block mb-1">DESCRIPCIÓN</label>
          <input
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Ej: sueldo, alquiler cobrado"
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {people.length > 0 && (
          <div>
            <label className="text-xs text-slate-400 font-medium block mb-2">¿DE QUIÉN?</label>
            <div className="flex flex-wrap gap-2">
              {people.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPersonId(personId === p.id ? '' : p.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium border-2 ${
                    personId === p.id
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <span>{p.emoji}</span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="text-xs text-slate-400 font-medium block mb-1">FECHA</label>
          <input
            type="datetime-local"
            value={receivedAt}
            onChange={e => setReceivedAt(e.target.value)}
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          onClick={save}
          disabled={saving}
          className="w-full bg-emerald-600 text-white py-3.5 rounded-2xl font-semibold disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar ingreso'}
        </button>
      </div>
    </div>
  )
}
