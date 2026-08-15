import { formatARS } from '@/lib/format'
import type { CategorySummary } from '@/lib/types'

type Props = { summary: CategorySummary }

export function BudgetProgress({ summary }: Props) {
  const { category, spent, percentageOfBudget, overBudget } = summary
  const pct = Math.min(percentageOfBudget, 100)

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <span className="text-base">{category.icon}</span>
          <span className="text-sm font-medium text-slate-700">{category.name}</span>
          {overBudget && <span className="text-xs text-red-500 font-medium">⚠ Excedido</span>}
        </div>
        <div className="text-right">
          <span className={`text-sm font-semibold ${overBudget ? 'text-red-500' : 'text-slate-800'}`}>
            {formatARS(spent)}
          </span>
          {category.monthly_budget > 0 && (
            <span className="text-slate-400 text-xs"> / {formatARS(category.monthly_budget)}</span>
          )}
        </div>
      </div>
      {category.monthly_budget > 0 && (
        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${pct}%`, backgroundColor: overBudget ? '#ef4444' : category.color }}
          />
        </div>
      )}
    </div>
  )
}
