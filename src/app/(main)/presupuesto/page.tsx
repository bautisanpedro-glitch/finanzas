'use client'
import { useState } from 'react'
import { useBudget } from '@/hooks/useBudget'
import { formatARS } from '@/lib/format'
import { updateCategoryBudget } from '@/app/actions'
import type { Category } from '@/lib/types'

export default function PresupuestoPage() {
  const { categories, summaries, totalSpent, totalBudget, loading, refetch } = useBudget()
  const [editing, setEditing] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave(cat: Category) {
    const val = parseFloat(editValue.replace(/\./g, '').replace(',', '.'))
    if (isNaN(val) || val < 0) return
    setSaving(true)
    try {
      await updateCategoryBudget(cat.id, val)
      await refetch()
      setEditing(null)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-3 animate-pulse">
        {[...Array(6)].map((_, i) => <div key={i} className="h-20 bg-slate-200 rounded-2xl" />)}
      </div>
    )
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-1">Presupuesto</h1>
      <p className="text-slate-500 text-sm mb-4">Tocá una categoría para editar el límite mensual</p>

      {/* Summary */}
      <div className="bg-slate-900 rounded-3xl p-4 text-white mb-4">
        <div className="flex justify-between">
          <div>
            <p className="text-slate-400 text-xs">Gastado</p>
            <p className="text-xl font-bold">{formatARS(totalSpent)}</p>
          </div>
          <div className="text-right">
            <p className="text-slate-400 text-xs">Presupuestado</p>
            <p className="text-xl font-bold">{formatARS(totalBudget)}</p>
          </div>
        </div>
        {totalBudget > 0 && (
          <div className="mt-3 h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-primary-500"
              style={{ width: `${Math.min((totalSpent / totalBudget) * 100, 100)}%` }}
            />
          </div>
        )}
      </div>

      <div className="space-y-2">
        {summaries.map(s => {
          const isEditing = editing === s.category.id
          const pct = s.percentageOfBudget
          return (
            <div key={s.category.id} className="bg-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: `${s.category.color}20` }}
                >
                  {s.category.icon}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 text-sm">{s.category.name}</p>
                  {isEditing ? (
                    <div className="flex gap-2 mt-1">
                      <input
                        type="number"
                        value={editValue}
                        onChange={e => setEditValue(e.target.value)}
                        placeholder="0"
                        className="w-32 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSave(s.category)}
                        disabled={saving}
                        className="bg-primary-600 text-white px-3 py-1 rounded-lg text-sm font-medium"
                      >
                        {saving ? '...' : 'OK'}
                      </button>
                      <button
                        onClick={() => setEditing(null)}
                        className="text-slate-400 px-2 py-1 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setEditing(s.category.id); setEditValue(String(s.category.monthly_budget)) }}
                      className="text-xs text-slate-400 hover:text-primary-600"
                    >
                      Límite: {s.category.monthly_budget > 0 ? formatARS(s.category.monthly_budget) : 'Sin límite'} ✏️
                    </button>
                  )}
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${s.overBudget ? 'text-red-500' : 'text-slate-800'}`}>
                    {formatARS(s.spent)}
                  </p>
                  {s.overBudget && <p className="text-xs text-red-400">⚠ excedido</p>}
                </div>
              </div>
              {s.category.monthly_budget > 0 && (
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(pct, 100)}%`,
                      backgroundColor: s.overBudget ? '#ef4444' : s.category.color
                    }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className="h-4" />
    </div>
  )
}
