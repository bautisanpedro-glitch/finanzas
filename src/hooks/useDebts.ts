'use client'
import { useState, useEffect, useCallback, useMemo, useId } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import type { Person, Expense, Settlement, Debt } from '@/lib/types'

/**
 * Deudas del hogar. A propósito NO está filtrado por mes: una deuda de un mes
 * anterior sigue existiendo hasta que se transfiere la plata.
 */
export function useDebts() {
  // Único por instancia: ver la nota en useExpenses.
  const channelId = useId().replace(/:/g, '')
  const [people, setPeople] = useState<Person[]>([])
  const [advances, setAdvances] = useState<Expense[]>([])
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    try {
      const [peopleRes, expRes, setRes] = await Promise.all([
        supabase.from('people').select('*').order('sort_order'),
        supabase
          .from('expenses')
          .select('*, categories(*)')
          .eq('reimbursable', true)
          .not('paid_by', 'is', null)
          .order('spent_at', { ascending: false }),
        supabase.from('settlements').select('*').order('settled_at', { ascending: false }),
      ])

      if (peopleRes.data) setPeople(peopleRes.data as Person[])
      if (expRes.data) setAdvances(expRes.data as Expense[])
      if (setRes.data) setSettlements(setRes.data as Settlement[])
    } catch {
      // Si falta la migración, no hay deudas para mostrar pero la app anda.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel(`debts-realtime-${channelId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, fetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, fetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, fetchData)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchData, channelId])

  const debts: Debt[] = useMemo(() => {
    return people
      .map(person => {
        const personAdvances = advances.filter(e => e.paid_by === person.id)
        const advanced = personAdvances.reduce((sum, e) => sum + Number(e.amount), 0)
        const settled = settlements
          .filter(s => s.person_id === person.id)
          .reduce((sum, s) => sum + Number(s.amount), 0)
        return {
          person,
          advanced,
          settled,
          balance: advanced - settled,
          expenseCount: personAdvances.length,
        }
      })
      .filter(d => d.advanced > 0 || d.settled > 0)
      .sort((a, b) => b.balance - a.balance)
  }, [people, advances, settlements])

  const totalOwed = useMemo(
    () => debts.reduce((sum, d) => sum + Math.max(0, d.balance), 0),
    [debts]
  )

  return { debts, totalOwed, advances, settlements, people, loading, refetch: fetchData }
}
