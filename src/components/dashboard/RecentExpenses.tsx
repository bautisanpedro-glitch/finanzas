import type { Expense } from '@/lib/types'
import { formatARS, formatDateTime } from '@/lib/format'

type Props = { expenses: Expense[] }

export function RecentExpenses({ expenses }: Props) {
  if (expenses.length === 0) {
    return <p className="text-slate-400 text-sm text-center py-4">No hay gastos este mes</p>
  }

  return (
    <div className="space-y-3">
      {expenses.map(exp => (
        <div key={exp.id} className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-2xl flex items-center justify-center text-lg flex-shrink-0"
            style={{ backgroundColor: exp.categories?.color ? `${exp.categories.color}20` : '#f1f5f9' }}
          >
            {exp.categories?.icon ?? '💳'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">
              {exp.merchant || exp.categories?.name || 'Sin categoría'}
            </p>
            <p className="text-xs text-slate-400">{formatDateTime(exp.spent_at)}</p>
          </div>
          <span className="text-sm font-semibold text-slate-900 flex-shrink-0">
            -{formatARS(exp.amount)}
          </span>
        </div>
      ))}
    </div>
  )
}
