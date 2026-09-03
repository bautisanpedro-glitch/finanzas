'use client'
import { useState, useEffect, useCallback, useId } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { startOfMonth, endOfMonth } from 'date-fns'
import type { Income } from '@/lib/types'

export function useIncomes(month?: Date) {
  const target = month ?? new Date()
  // Único por instancia: ver la nota en useExpenses.
  const channelId = useId().replace(/:/g, '')
  const [incomes, setIncomes] = useState<Income[]>([])
  const [loading, setLoading] = useState(true)

  const fetchIncomes = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    try {
      const { data } = await supabase
        .from('incomes')
        .select('*, people(*)')
        .gte('received_at', startOfMonth(target).toISOString())
        .lte('received_at', endOfMonth(target).toISOString())
        .order('received_at', { ascending: false })
      if (data) setIncomes(data as Income[])
    } catch {
      // Sin tabla de ingresos el total queda en 0 y la app sigue andando.
    } finally {
      setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.getFullYear(), target.getMonth()])

  useEffect(() => {
    fetchIncomes()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel(`incomes-realtime-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incomes' }, fetchIncomes)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchIncomes, channelId])

  const totalIncome = incomes.reduce((sum, i) => sum + Number(i.amount), 0)

  return { incomes, totalIncome, loading, refetch: fetchIncomes }
}
