import { formatARS } from '@/lib/format'

type Props = {
  totalSpent: number
  totalBudget: number
}

export function BalanceCard({ totalSpent, totalBudget }: Props) {
  const remaining = totalBudget - totalSpent
  const pct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0
  const overBudget = totalSpent > totalBudget && totalBudget > 0

  return (
    <div className="bg-slate-900 rounded-3xl p-5 text-white">
      <p className="text-slate-400 text-sm mb-1">Total gastado este mes</p>
      <p className="text-4xl font-bold mb-1">{formatARS(totalSpent)}</p>
      <p className="text-slate-400 text-sm mb-4">
        {overBudget
          ? <span className="text-red-400">Excediste el presupuesto en {formatARS(totalSpent - totalBudget)}</span>
          : totalBudget > 0
            ? `Te quedan ${formatARS(remaining)} de ${formatARS(totalBudget)}`
            : 'Sin presupuesto configurado'
        }
      </p>
      {totalBudget > 0 && (
        <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${overBudget ? 'bg-red-500' : 'bg-primary-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
      {totalBudget > 0 && (
        <p className="text-slate-400 text-xs mt-2 text-right">{Math.round(pct)}% del presupuesto</p>
      )}
    </div>
  )
}
