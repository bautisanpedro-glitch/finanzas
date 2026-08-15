import { formatARSCompact } from '@/lib/format'
import type { CategorySummary } from '@/lib/types'

type Props = {
  summaries: CategorySummary[]
  totalSpent: number
}

export function DonutChart({ summaries, totalSpent }: Props) {
  if (totalSpent === 0) return null

  const filtered = summaries.filter(s => s.spent > 0)
  const size = 160
  const cx = size / 2
  const cy = size / 2
  const r = 60
  const strokeWidth = 22

  // Build arc paths
  let cumPct = 0
  const slices = filtered.map(s => {
    const pct = s.spent / totalSpent
    const start = cumPct
    cumPct += pct
    return { s, pct, start }
  })

  function polarToCartesian(pct: number) {
    const angle = pct * 2 * Math.PI - Math.PI / 2
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    }
  }

  function describeArc(start: number, end: number) {
    const s = polarToCartesian(start)
    const e = polarToCartesian(end)
    const large = end - start > 0.5 ? 1 : 0
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`
  }

  return (
    <div className="flex items-center gap-4">
      <div className="relative flex-shrink-0">
        <svg width={size} height={size}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeWidth} />
          {slices.map(({ s, pct, start }) => {
            if (pct < 0.005) return null
            const end = start + pct
            return (
              <path
                key={s.category.id}
                d={describeArc(start, end)}
                fill="none"
                stroke={s.category.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-xs text-slate-500 text-center font-medium">Total</p>
        </div>
      </div>

      <div className="flex-1 space-y-1.5 min-w-0">
        {filtered.slice(0, 5).map((s) => (
          <div key={s.category.id} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.category.color }} />
            <span className="text-xs text-slate-600 flex-1 truncate">{s.category.name}</span>
            <span className="text-xs font-semibold text-slate-800 flex-shrink-0">
              {Math.round((s.spent / totalSpent) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
