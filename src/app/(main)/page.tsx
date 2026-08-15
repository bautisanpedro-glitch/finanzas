'use client'
import { useExpenses } from '@/hooks/useExpenses'
import { useBudget } from '@/hooks/useBudget'
import { BalanceCard } from '@/components/dashboard/BalanceCard'
import { BudgetProgress } from '@/components/dashboard/BudgetProgress'
import { RecentExpenses } from '@/components/dashboard/RecentExpenses'
import { AddExpenseButton } from '@/components/dashboard/AddExpenseButton'
import { DonutChart } from '@/components/dashboard/DonutChart'
import { formatMonthYear } from '@/lib/format'

export default function DashboardPage() {
  const { expenses, categories, loading: expLoading } = useExpenses()
  const { summaries, totalSpent, totalBudget, loading: budgetLoading } = useBudget()

  const loading = expLoading || budgetLoading
  const now = new Date()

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
          <h1 className="text-2xl font-bold text-slate-900">Tu presupuesto</h1>
        </div>
        <span className="text-3xl">💰</span>
      </div>

      {/* Balance card */}
      <BalanceCard totalSpent={totalSpent} totalBudget={totalBudget} />

      {/* Donut chart */}
      {summaries.length > 0 && (
        <div className="bg-white rounded-3xl p-4 shadow-sm">
          <h2 className="font-semibold text-slate-800 mb-3">Gastos por categoría</h2>
          <DonutChart summaries={summaries} totalSpent={totalSpent} />
        </div>
      )}

      {/* Budget progress per category */}
      <div className="bg-white rounded-3xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-800">Por categoría</h2>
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

      {/* Recent expenses */}
      <div className="bg-white rounded-3xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-800">Últimos gastos</h2>
          <a href="/transacciones" className="text-primary-600 text-sm font-medium">Ver todos</a>
        </div>
        <RecentExpenses expenses={expenses.slice(0, 5)} />
      </div>

      {/* Add expense FAB */}
      <div className="h-4" />
      <AddExpenseButton />
    </div>
  )
}
