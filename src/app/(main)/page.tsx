'use client'
import Link from 'next/link'
import { useExpenses } from '@/hooks/useExpenses'
import { useBudget } from '@/hooks/useBudget'
import { useIncomes } from '@/hooks/useIncomes'
import { useDebts } from '@/hooks/useDebts'
import { BudgetProgress } from '@/components/dashboard/BudgetProgress'
import { RecentExpenses } from '@/components/dashboard/RecentExpenses'
import { AddExpenseButton } from '@/components/dashboard/AddExpenseButton'
import { SuperPurchases } from '@/components/dashboard/SuperPurchases'
import { DonutChart } from '@/components/dashboard/DonutChart'
import { formatMonthYear, formatARS } from '@/lib/format'

export default function DashboardPage() {
  const { expenses, loading: expLoading } = useExpenses()
  const { summaries, totalSpent, totalBudget, loading: budgetLoading } = useBudget()
  const { totalIncome } = useIncomes()
  const { debts, totalOwed } = useDebts()

  const loading = expLoading || budgetLoading
  const now = new Date()
  const available = totalIncome - totalSpent

  if (loading) {
    return (
      <div className="p-4 space-y-4 animate-pulse">
        <div className="h-48 bg-slate-200 rounded-3xl" />
        <div className="h-32 bg-slate-200 rounded-2xl" />
        <div className="h-48 bg-slate-200 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="px-4 pt-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-slate-500 text-sm capitalize">{formatMonthYear(now)}</p>
          <h1 className="text-2xl font-bold text-slate-900">Tus finanzas</h1>
        </div>
        <span className="text-3xl">💰</span>
      </div>

      {/* Balance real del mes: ingresos - gastos */}
      <div className="bg-slate-900 rounded-3xl p-5 text-white">
        <p className="text-slate-400 text-sm">Disponible este mes</p>
        <p className={`text-4xl font-bold mt-1 ${available < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
          {formatARS(available)}
        </p>
        <div className="flex gap-4 mt-4 pt-4 border-t border-white/10">
          <div className="flex-1">
            <p className="text-[11px] text-slate-400 uppercase tracking-wide">Ingresó</p>
            <p className="font-semibold text-emerald-400 text-sm">{formatARS(totalIncome)}</p>
          </div>
          <div className="flex-1">
            <p className="text-[11px] text-slate-400 uppercase tracking-wide">Gastado</p>
            <p className="font-semibold text-rose-400 text-sm">{formatARS(totalSpent)}</p>
          </div>
          {totalBudget > 0 && (
            <div className="flex-1">
              <p className="text-[11px] text-slate-400 uppercase tracking-wide">Tope</p>
              <p className="font-semibold text-slate-300 text-sm">{formatARS(totalBudget)}</p>
            </div>
          )}
        </div>
        {totalIncome === 0 && (
          <Link href="/ingresos" className="block text-primary-300 text-xs mt-3 underline">
            Cargá los ingresos del mes para ver el disponible
          </Link>
        )}
      </div>

      {/* Compras del súper que faltan cargar */}
      <SuperPurchases />

      {/* Deudas pendientes */}
      {totalOwed > 0 && (
        <Link href="/deudas" className="block bg-white rounded-3xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold text-slate-800">Tenés que transferir</h2>
            <span className="text-primary-600 text-sm font-medium">Ver →</span>
          </div>
          <p className="text-2xl font-bold text-rose-600 mb-2">{formatARS(totalOwed)}</p>
          <div className="flex flex-wrap gap-2">
            {debts.filter(d => d.balance > 0).slice(0, 4).map(d => (
              <span
                key={d.person.id}
                className="inline-flex items-center gap-1.5 text-xs bg-slate-50 rounded-full px-2.5 py-1.5 text-slate-600"
              >
                <span>{d.person.emoji}</span>
                {d.person.name}
                <strong className="text-slate-800">{formatARS(d.balance)}</strong>
              </span>
            ))}
          </div>
        </Link>
      )}

      {/* Donut chart */}
      {summaries.filter(s => s.spent > 0).length > 0 && (
        <div className="bg-white rounded-3xl p-4 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-3">Gastos por categoría</h2>
          <DonutChart summaries={summaries} totalSpent={totalSpent} />
        </div>
      )}

      {/* Budget progress per category */}
      {summaries.filter(s => s.spent > 0 || s.category.monthly_budget > 0).length > 0 && (
        <div className="bg-white rounded-3xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-800">Por categoría</h2>
            <Link href="/presupuesto" className="text-primary-600 text-sm font-medium">Topes</Link>
          </div>
          <div className="space-y-3">
            {summaries
              .filter(s => s.spent > 0 || s.category.monthly_budget > 0)
              .slice(0, 6)
              .map(s => (
                <BudgetProgress key={s.category.id} summary={s} />
              ))}
          </div>
        </div>
      )}

      {/* Recent expenses */}
      <div className="bg-white rounded-3xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-800">Últimos gastos</h2>
          <Link href="/transacciones" className="text-primary-600 text-sm font-medium">Ver todos</Link>
        </div>
        <RecentExpenses expenses={expenses.slice(0, 5)} />
      </div>

      {/* Add expense FAB */}
      <div className="h-4" />
      <AddExpenseButton />
    </div>
  )
}
