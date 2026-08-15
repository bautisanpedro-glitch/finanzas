'use client'
import { useState } from 'react'
import { useExpenses } from '@/hooks/useExpenses'
import { useBudget } from '@/hooks/useBudget'
import { formatARS, formatMonthYear } from '@/lib/format'
import { subMonths } from 'date-fns'

export default function EstadisticasPage() {
  const [month, setMonth] = useState(new Date())
  const { expenses, loading: expLoading } = useExpenses({ month })
  const { summaries, totalSpent, totalBudget, loading: budgetLoading } = useBudget(month)

  function prevMonth() { setMonth(m => subMonths(m, 1)) }
  function nextMonth() {
    const next = new Date(month.getFullYear(), month.getMonth() + 1, 1)
    if (next <= new Date()) setMonth(next)
  }

  const loading = expLoading || budgetLoading
  const avgDaily = (() => {
    const days = new Date().getDate()
    return totalSpent / days
  })()

  // Group expenses by day for sparkline
  const byDay: Record<string, number> = {}
  for (const exp of expenses) {
    const day = exp.spent_at.slice(8, 10)
    byDay[day] = (byDay[day] ?? 0) + exp.amount
  }
  const dayValues = Object.entries(byDay).sort((a, b) => a[0].localeCompare(b[0])).map(([, v]) => v)
  const maxDay = Math.max(...dayValues, 1)

  return (
    <div className="px-4 pt-6">
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Estadísticas</h1>

      {/* Month selector */}
      <div className="flex items-center justify-between bg-white rounded-2xl px-4 py-3 shadow-sm mb-4">
        <button onClick={prevMonth} className="text-slate-400 text-xl px-2">&#8249;</button>
        <p className="font-semibold text-slate-800 capitalize">{formatMonthYear(month)}</p>
        <button
          onClick={nextMonth}
          disabled={month.getMonth() === new Date().getMonth() && month.getFullYear() === new Date().getFullYear()}
          className="text-slate-400 text-xl px-2 disabled:opacity-30"
        >
          &#8250;
        </button>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-slate-200 rounded-2xl" />)}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Summary tiles */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-xs text-slate-400 mb-1">Total gastado</p>
              <p className="text-xl font-bold text-slate-900">{formatARS(totalSpent)}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-xs text-slate-400 mb-1">Promedio diario</p>
              <p className="text-xl font-bold text-slate-900">{formatARS(Math.round(avgDaily))}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-xs text-slate-400 mb-1">Presupuesto</p>
              <p className="text-xl font-bold text-slate-900">{formatARS(totalBudget)}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-xs text-slate-400 mb-1">Transacciones</p>
              <p className="text-xl font-bold text-slate-900">{expenses.length}</p>
            </div>
          </div>

          {/* Daily sparkline */}
          {dayValues.length > 0 && (
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-800 mb-3">Gasto diario</p>
              <div className="flex items-end gap-1 h-20">
                {dayValues.map((v, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t transition-all"
                    style={{
                      height: `${Math.max((v / maxDay) * 100, 4)}%`,
                      backgroundColor: '#7c3aed'
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* By category */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-800 mb-3">Por categoría</p>
            <div className="space-y-3">
              {summaries
                .filter(s => s.spent > 0)
                .sort((a, b) => b.spent - a.spent)
                .map(s => (
                  <div key={s.category.id} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span>{s.category.icon}</span>
                        <span className="text-sm text-slate-700">{s.category.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-slate-800">{formatARS(s.spent)}</span>
                        <span className="text-xs text-slate-400 ml-1">
                          {totalSpent > 0 ? `${Math.round((s.spent / totalSpent) * 100)}%` : ''}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${totalSpent > 0 ? (s.spent / totalSpent) * 100 : 0}%`,
                          backgroundColor: s.category.color
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
      <div className="h-4" />
    </div>
  )
}
