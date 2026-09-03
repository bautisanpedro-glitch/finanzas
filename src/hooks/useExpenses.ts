'use client'
import { useState, useEffect, useCallback, useId } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import type { Expense, Category } from '@/lib/types'
import { startOfMonth, endOfMonth } from 'date-fns'

export type UseExpensesOptions = {
  month?: Date
}

export function useExpenses(options: UseExpensesOptions = {}) {
  const month = options.month ?? new Date()
  // El nombre del canal tiene que ser único por instancia del hook.
  // supabase.channel('x') devuelve el canal YA existente si el nombre se
  // repite, y hacerle .on() después de que fue suscrito tira
  // "cannot add 'postgres_changes' callbacks after subscribe()".
  // Pasa si dos componentes de la misma pantalla usan este hook.
  const channelId = useId().replace(/:/g, '')
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    const start = startOfMonth(month).toISOString()
    const end = endOfMonth(month).toISOString()

    try {
      const [expRes, catRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('*, categories(*)')
          .gte('spent_at', start)
          .lte('spent_at', end)
          .order('spent_at', { ascending: false }),
        supabase.from('categories').select('*').order('sort_order'),
      ])

      if (expRes.error) setError(expRes.error.message)
      else {
        setExpenses((expRes.data ?? []) as Expense[])
        setError(null)
      }

      if (catRes.data) setCategories(catRes.data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los gastos')
    } finally {
      setLoading(false)
    }
  }, [month.getFullYear(), month.getMonth()])

  useEffect(() => {
    fetchData()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel(`expenses-realtime-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, fetchData)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchData, channelId])

  return { expenses, categories, loading, error, refetch: fetchData }
}

export function useAllExpenses() {
  const channelId = useId().replace(/:/g, '')
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    try {
      const [expRes, catRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('*, categories(*)')
          .order('spent_at', { ascending: false })
          .limit(500),
        supabase.from('categories').select('*').order('sort_order'),
      ])
      if (expRes.data) setExpenses(expRes.data as Expense[])
      if (catRes.data) setCategories(catRes.data)
    } catch {
      // La pantalla muestra el estado vacío en vez de romperse.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetch()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel(`all-expenses-realtime-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, fetch)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetch, channelId])

  return { expenses, categories, loading, refetch: fetch }
}
