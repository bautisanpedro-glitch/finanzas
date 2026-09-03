'use client'
import { useState, useEffect, useCallback, useId } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import type { Category, CategorySummary } from '@/lib/types'
import { startOfMonth, endOfMonth } from 'date-fns'

export function useBudget(month: Date = new Date()) {
  // Único por instancia: ver la nota en useExpenses.
  const channelId = useId().replace(/:/g, '')
  const [categories, setCategories] = useState<Category[]>([])
  const [summaries, setSummaries] = useState<CategorySummary[]>([])
  const [totalSpent, setTotalSpent] = useState(0)
  const [totalBudget, setTotalBudget] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    const start = startOfMonth(month).toISOString()
    const end = endOfMonth(month).toISOString()

    // Todo el cuerpo va en try/finally: si la query falla (tabla que no existe,
    // red caída), igual hay que apagar el loading o la pantalla queda en el
    // skeleton para siempre.
    try {
      const [catRes, expRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase
          .from('expenses')
          .select('amount, category_id')
          .gte('spent_at', start)
          .lte('spent_at', end),
      ])

      if (catRes.error) {
        setError(catRes.error.message)
        return
      }

      const cats = (catRes.data ?? []) as Category[]
      setCategories(cats)
      setError(null)

      const spentByCat: Record<string, number> = {}
      for (const exp of expRes.data ?? []) {
        if (exp.category_id) {
          spentByCat[exp.category_id] = (spentByCat[exp.category_id] ?? 0) + Number(exp.amount)
        }
      }

      const total = Object.values(spentByCat).reduce((a, b) => a + b, 0)
      const budget = cats.reduce((a, c) => a + Number(c.monthly_budget), 0)
      setTotalSpent(total)
      setTotalBudget(budget)

      setSummaries(
        cats.map(cat => {
          const spent = spentByCat[cat.id] ?? 0
          return {
            category: cat,
            spent,
            percentageOfBudget: cat.monthly_budget > 0 ? (spent / cat.monthly_budget) * 100 : 0,
            overBudget: cat.monthly_budget > 0 && spent > cat.monthly_budget,
          }
        })
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el presupuesto')
    } finally {
      setLoading(false)
    }
  }, [month.getFullYear(), month.getMonth()])

  useEffect(() => {
    fetch()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel(`budget-realtime-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, fetch)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, fetch)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetch, channelId])

  return { categories, summaries, totalSpent, totalBudget, loading, error, refetch: fetch }
}
