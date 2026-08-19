'use client'
import { useState } from 'react'
import { useDebts } from '@/hooks/useDebts'
import { addPerson, updatePerson, deletePerson, addSettlement } from '@/app/actions'
import { formatARS } from '@/lib/format'
import type { Debt, Person } from '@/lib/types'

const EMOJIS = ['👤', '👨', '👩', '🧑', '👦', '👧', '🧔', '👱', '🙋', '💁']
const COLORS = ['#6366F1', '#EC4899', '#F97316', '#10B981', '#3B82F6', '#A855F7', '#EF4444', '#14B8A6']

export default function DeudasPage() {
  const { debts, totalOwed, people, loading } = useDebts()
  const [showAddPerson, setShowAddPerson] = useState(false)
  const [editing, setEditing] = useState<Person | null>(null)
  const [settling, setSettling] = useState<Debt | null>(null)

  return (
    <div className="p-4 space-y-4 pb-24">
      <header className="flex items-center justify-between pt-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deudas</h1>
          <p className="text-sm text-slate-500">Quién puso plata y hay que devolverle</p>
        </div>
        <button
          onClick={() => setShowAddPerson(true)}
          className="w-10 h-10 rounded-full bg-primary-600 text-white text-xl flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Agregar persona"
        >
          +
        </button>
      </header>

      {/* Total a transferir */}
      <div className="bg-slate-900 rounded-3xl p-5 text-white">
        <p className="text-slate-400 text-sm">Total a transferir</p>
        <p className="text-3xl font-bold mt-1">{formatARS(totalOwed)}</p>
        {totalOwed === 0 && (
          <p className="text-emerald-400 text-sm mt-2">✓ No hay deudas pendientes</p>
        )}
      </div>

      {loading && <p className="text-center text-slate-400 py-8">Cargando...</p>}

      {/* Sin personas */}
      {!loading && people.length === 0 && (
        <div className="bg-white rounded-2xl p-6 text-center shadow-sm">
          <p className="text-4xl mb-3">👥</p>
          <p className="font-semibold text-slate-800">Agregá a las personas del hogar</p>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Después vas a poder marcar quién pagó cada gasto y ver cuánto transferirle.
          </p>
          <button
            onClick={() => setShowAddPerson(true)}
            className="bg-primary-600 text-white px-5 py-2.5 rounded-xl font-medium"
          >
            Agregar persona
          </button>
        </div>
      )}

      {/* Deudas por persona */}
      {debts.filter(d => d.balance > 0).map(debt => (
        <div key={debt.person.id} className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-xl flex-shrink-0"
              style={{ backgroundColor: `${debt.person.color}22` }}
            >
              {debt.person.emoji}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">{debt.person.name}</p>
              <p className="text-xs text-slate-500">
                {debt.expenseCount} {debt.expenseCount === 1 ? 'gasto' : 'gastos'} · puso {formatARS(debt.advanced)}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-lg font-bold text-rose-600">{formatARS(debt.balance)}</p>
              <p className="text-[10px] text-slate-400 uppercase tracking-wide">transferir</p>
            </div>
          </div>

          {debt.settled > 0 && (
            <p className="text-xs text-emerald-600 mt-2">
              Ya le transferiste {formatARS(debt.settled)}
            </p>
          )}

          <button
            onClick={() => setSettling(debt)}
            className="w-full mt-3 bg-emerald-50 text-emerald-700 py-2.5 rounded-xl text-sm font-semibold active:scale-95 transition-transform"
          >
            Registrar transferencia
          </button>
        </div>
      ))}

      {/* Saldadas */}
      {debts.filter(d => d.balance <= 0 && d.advanced > 0).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wide px-1">Al día</p>
          {debts.filter(d => d.balance <= 0 && d.advanced > 0).map(debt => (
            <div key={debt.person.id} className="bg-white rounded-2xl p-3.5 shadow-sm flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-base flex-shrink-0"
                style={{ backgroundColor: `${debt.person.color}22` }}
              >
                {debt.person.emoji}
              </div>
              <p className="flex-1 font-medium text-slate-700 text-sm truncate">{debt.person.name}</p>
              <span className="text-emerald-600 text-sm font-semibold flex-shrink-0">✓ Saldado</span>
            </div>
          ))}
        </div>
      )}

      {/* Gestión de personas */}
      {people.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-3">Personas del hogar</p>
          <div className="space-y-1">
            {people.map(p => (
              <div key={p.id} className="flex items-center gap-3 py-1.5">
                <span className="text-lg">{p.emoji}</span>
                <p className="flex-1 text-sm text-slate-700 truncate">{p.name}</p>
                <button
                  onClick={() => setEditing(p)}
                  className="text-xs text-primary-600 font-medium px-2 py-1"
                >
                  Editar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showAddPerson && <PersonSheet onClose={() => setShowAddPerson(false)} />}
      {editing && <PersonSheet person={editing} onClose={() => setEditing(null)} />}
      {settling && <SettleSheet debt={settling} onClose={() => setSettling(null)} />}
    </div>
  )
}

// ─────────────────────── Alta / edición de persona ───────────────────────

function PersonSheet({ person, onClose }: { person?: Person; onClose: () => void }) {
  const [name, setName] = useState(person?.name ?? '')
  const [emoji, setEmoji] = useState(person?.emoji ?? '👤')
  const [color, setColor] = useState(person?.color ?? COLORS[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (!name.trim()) {
      setError('Poné un nombre')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (person) await updatePerson(person.id, { name, emoji, color })
      else await addPerson({ name, emoji, color })
      onClose()
    } catch {
      setError('No se pudo guardar')
      setSaving(false)
    }
  }

  async function remove() {
    if (!person) return
    setSaving(true)
    try {
      await deletePerson(person.id)
      onClose()
    } catch {
      setError('No se pudo eliminar')
      setSaving(false)
    }
  }

  return (
    <Sheet onClose={onClose} title={person ? 'Editar persona' : 'Nueva persona'}>
      <div>
        <label className="text-xs text-slate-400 font-medium block mb-1">NOMBRE</label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Ej: Sofía"
          autoFocus
          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      <div>
        <label className="text-xs text-slate-400 font-medium block mb-2">ÍCONO</label>
        <div className="flex flex-wrap gap-2">
          {EMOJIS.map(e => (
            <button
              key={e}
              type="button"
              onClick={() => setEmoji(e)}
              className={`w-10 h-10 rounded-xl text-lg flex items-center justify-center border-2 ${
                emoji === e ? 'border-primary-500 bg-primary-50' : 'border-slate-200'
              }`}
            >
              {e}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs text-slate-400 font-medium block mb-2">COLOR</label>
        <div className="flex flex-wrap gap-2">
          {COLORS.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`w-9 h-9 rounded-full border-4 ${color === c ? 'border-slate-300' : 'border-transparent'}`}
              style={{ backgroundColor: c }}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-primary-600 text-white py-3.5 rounded-2xl font-semibold disabled:opacity-50"
      >
        {saving ? 'Guardando...' : 'Guardar'}
      </button>

      {person && (
        <button
          onClick={remove}
          disabled={saving}
          className="w-full text-rose-600 py-2 text-sm font-medium disabled:opacity-50"
        >
          Eliminar persona
        </button>
      )}
    </Sheet>
  )
}

// ─────────────────────── Registrar transferencia ───────────────────────

function SettleSheet({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const [amount, setAmount] = useState(String(debt.balance))
  const [note, setNote] = useState('')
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
      await addSettlement({
        person_id: debt.person.id,
        amount: value,
        note,
        settled_at: new Date().toISOString(),
      })
      onClose()
    } catch {
      setError('No se pudo registrar')
      setSaving(false)
    }
  }

  return (
    <Sheet onClose={onClose} title={`Transferencia a ${debt.person.name}`}>
      <p className="text-sm text-slate-500 -mt-1">
        Debe pendiente: <strong className="text-slate-800">{formatARS(debt.balance)}</strong>
      </p>

      <div>
        <label className="text-xs text-slate-400 font-medium block mb-1">MONTO TRANSFERIDO</label>
        <input
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={e => setAmount(e.target.value)}
          autoFocus
          className="w-full border border-slate-200 rounded-xl px-3 py-3 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      <div>
        <label className="text-xs text-slate-400 font-medium block mb-1">NOTA (opcional)</label>
        <input
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Ej: transferencia Mercado Pago"
          className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {error && <p className="text-red-500 text-sm">{error}</p>}

      <button
        onClick={save}
        disabled={saving}
        className="w-full bg-emerald-600 text-white py-3.5 rounded-2xl font-semibold disabled:opacity-50"
      >
        {saving ? 'Guardando...' : 'Registrar transferencia'}
      </button>
    </Sheet>
  )
}

// ─────────────────────── Bottom sheet reutilizable ───────────────────────

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full bg-white rounded-t-3xl p-5 space-y-4 max-h-[85vh] overflow-y-auto max-w-lg mx-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} className="text-slate-400 text-2xl leading-none px-2" aria-label="Cerrar">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
