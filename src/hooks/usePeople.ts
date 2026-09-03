'use client'
import { useState, useEffect, useCallback } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import type { Person } from '@/lib/types'

export function usePeople() {
  const [people, setPeople] = useState<Person[]>([])
  const [loading, setLoading] = useState(true)

  const fetchPeople = useCallback(async () => {
    const supabase = getSupabaseBrowser()
    try {
      const { data } = await supabase.from('people').select('*').order('sort_order')
      if (data) setPeople(data as Person[])
    } catch {
      // Si la tabla todavía no existe (falta correr la migración), la app
      // sigue andando: simplemente no hay personas para elegir.
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPeople()
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel('people-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, fetchPeople)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchPeople])

  return { people, loading, refetch: fetchPeople }
}
