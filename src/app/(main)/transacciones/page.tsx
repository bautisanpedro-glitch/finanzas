'use client'
import { useState, useMemo } from 'react'
import { useAllExpenses } from '@/hooks/useExpenses'
import { formatARS, formatTime } from '@/lib/format'
import { deleteExpense } from '@/app/actions'
import type { Expense, Category } from '@/lib/types'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'

export default function TransaccionesPage() {
  const { expenses, categories, loading } = useAllExpenses()
  const [filterCat, setFilterCat] = useState<string>('all')
  const [deleting, setDeleting] = useState<string | null>(null)

  const catMap = useMemo(() => {
    const m: Record<string, Category> = {}
    for (const c of categories) m[c.id] = c
    return m
  }, [categories])

  const filtered = useMemo(() => {
    if (filterCat === 'all') return expenses
    return expenses.filter(e => e.category_id === filterCat)
  }, [expenses, filterCat])

  // Group by date
  const grouped = useMemo(() => {
    const groups: Record<string, Expense[]> = {}
    for (const exp of filtered) {
      const day = exp.spent_at.slice(0, 10)
      if (!groups[day]) groups[day] = []
      groups[day].push(exp)
    }
    return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]))
  }, [filtered])

  async function handleDelete(id: string) {
    if (!confirm('¿Eliminar este gasto?')) return
    setDeleting(id)
    try { await deleteExpense(id) } finally { setDeleting(null) }
  }

  if (loading) {
    return (
      <div className="p-4 space-y-3 animate-pulse">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-16 bg-slate-200 rounded-2xl" />
        ))}
      </div>
    )
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Gastos</h1>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-4">
        <button
          onClick={() => setFilterCat('all')}
          className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            filterCat === 'all'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-slate-600 border border-slate-200'
          }`}
        >
          Todos
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setFilterCat(cat.id)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filterCat === cat.id
                ? 'text-white'
                : 'bg-white text-slate-600 border border-slate-200'
            }`}
            style={filterCat === cat.id ? { backgroundColor: cat.color } : {}}
          >
            {cat.icon} {cat.name}
          </button>
        ))}
      </div>

      {grouped.length === 0 && (
        <div className="text-center py-12 text-slate-400">
          <p className="text-4xl mb-2">🧾</p>
          <p>No hay gastos registrados</p>
        </div>
      )}

      <div className="space-y-4">
        {grouped.map(([day, exps]) => {
          const dayTotal = exps.reduce((a, e) => a + e.amount, 0)
          const dateLabel = format(parseISO(day), "EEEE d 'de' MMMM", { locale: es })
          return (
            <div key={day}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium text-slate-500 capitalize">{dateLabel}</p>
                <p className="text-xs font-semibold text-slate-700">-{formatARS(dayTotal)}</p>
              </div>
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden divide-y divide-slate-50">
                {exps.map(exp => {
                  const cat = exp.categories ?? (exp.category_id ? catMap[exp.category_id] : null)
                  return (
                    <div key={exp.id} className="flex items-center gap-3 px-4 py-3">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-base flex-shrink-0"
                        style={{ backgroundColor: cat?.color ? `${cat.color}20` : '#f1f5f9' }}
                      >
                        {cat?.icon ?? '💳'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {exp.merchant || cat?.name || 'Sin categoría'}
                        </p>
                        <p className="text-xs text-slate-400">
                          {cat?.name ?? 'Sin categoría'} · {formatTime(exp.spent_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          -{formatARS(exp.amount)}
                        </span>
                        <button
                          onClick={() => handleDelete(exp.id)}
                          disabled={deleting === exp.id}
                          className="text-slate-300 hover:text-red-400 transition-colors text-xs p-1"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <div className="h-4" />
    </div>
  )
}
