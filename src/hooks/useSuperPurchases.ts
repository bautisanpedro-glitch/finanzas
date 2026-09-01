'use client'
import { useState, useEffect, useCallback } from 'react'
import { getSupabaseBrowser } from '@/lib/supabase/client'
import { getSupabaseSuper, superEnabled } from '@/lib/supabase/super'

// Detecta las compras terminadas en la app "Súper" que todavía no cargaste
// como gasto acá.
//
// Cruza dos bases distintas:
//   · Súper    → listas con status 'done' y los productos que se compraron
//   · Finanzas → los expenses que ya tienen super_list_id
// La diferencia son las "compras por cargar".

export type SuperPurchase = {
  listId: string
  listName: string
  emoji: string
  completedAt: string | null
  itemCount: number
  /** Total estimado en ARS a partir de los precios de referencia de Súper. */
  estimatedTotal: number
  /** Cuántos productos no tenían precio de referencia (el estimado no los incluye). */
  itemsWithoutPrice: number
  /** Los primeros productos, para mostrar de qué fue la compra. */
  sampleItems: string[]
}

// ---- Conversión de unidades ----
// Súper guarda el precio de referencia por unidad de medida del producto
// (por kg, por litro, por gramo, por unidad). Para estimar hay que llevar la
// cantidad comprada a esa misma unidad.

const TO_BASE: Record<string, number> = {
  kg: 1000, g: 1, l: 1000, ml: 1,
  unidad: 1, docena: 12, paquete: 1, botella: 1, lata: 1,
}

const DIMENSION: Record<string, string> = {
  kg: 'masa', g: 'masa', l: 'volumen', ml: 'volumen',
  unidad: 'conteo', docena: 'conteo',
  paquete: 'paquete', botella: 'botella', lata: 'lata',
}

function estimateItem(
  quantity: number,
  unit: string,
  avgPrice: number | null,
  priceUnit: string | null,
): number | null {
  if (avgPrice == null || !priceUnit) return null
  if (!TO_BASE[unit] || !TO_BASE[priceUnit]) return null
  // Si las unidades no son comparables (precio por kg, comprado en latas)
  // preferimos no estimar antes que devolver un número inventado.
  if (DIMENSION[unit] !== DIMENSION[priceUnit]) return null
  return (quantity * TO_BASE[unit]) / TO_BASE[priceUnit] * avgPrice
}

type SuperListRow = {
  id: string
  name: string
  emoji: string
  completed_at: string | null
}

type SuperItemRow = {
  list_id: string
  quantity: number
  unit: string
  custom_name: string | null
  products: {
    name: string
    avg_price: number | null
    default_unit: string
  } | null
}

export function useSuperPurchases() {
  const [purchases, setPurchases] = useState<SuperPurchase[]>([])
  const [loading, setLoading] = useState(superEnabled())

  const fetchData = useCallback(async () => {
    const superDb = getSupabaseSuper()
    if (!superDb) {
      setPurchases([])
      setLoading(false)
      return
    }

    try {
      // 1. Listas de compras ya terminadas en Súper.
      const { data: lists } = await superDb
        .from('lists')
        .select('id, name, emoji, completed_at')
        .eq('kind', 'shopping')
        .eq('status', 'done')
        .order('completed_at', { ascending: false })
        .limit(20)

      const rows = (lists ?? []) as SuperListRow[]
      if (rows.length === 0) {
        setPurchases([])
        setLoading(false)
        return
      }

      const listIds = rows.map(l => l.id)

      // 2. En paralelo: los productos comprados (Súper) y las compras que ya
      //    cargamos como gasto (Finanzas).
      const [itemsRes, loadedRes] = await Promise.all([
        superDb
          .from('list_items')
          .select('list_id, quantity, unit, custom_name, products(name, avg_price, default_unit)')
          .in('list_id', listIds)
          .eq('checked', true),
        getSupabaseBrowser()
          .from('expenses')
          .select('super_list_id')
          .not('super_list_id', 'is', null),
      ])

      const alreadyLoaded = new Set(
        (loadedRes.data ?? []).map((e: { super_list_id: string }) => e.super_list_id),
      )

      const itemsByList = new Map<string, SuperItemRow[]>()
      for (const item of (itemsRes.data ?? []) as unknown as SuperItemRow[]) {
        const list = itemsByList.get(item.list_id) ?? []
        list.push(item)
        itemsByList.set(item.list_id, list)
      }

      // 3. Las pendientes son las terminadas que todavía no están cargadas.
      const pending: SuperPurchase[] = rows
        .filter(list => !alreadyLoaded.has(list.id))
        .map(list => {
          const items = itemsByList.get(list.id) ?? []
          let estimatedTotal = 0
          let itemsWithoutPrice = 0

          for (const item of items) {
            const amount = estimateItem(
              Number(item.quantity),
              item.unit,
              item.products?.avg_price ?? null,
              item.products?.default_unit ?? null,
            )
            if (amount == null) itemsWithoutPrice += 1
            else estimatedTotal += amount
          }

          return {
            listId: list.id,
            listName: list.name,
            emoji: list.emoji,
            completedAt: list.completed_at,
            itemCount: items.length,
            estimatedTotal: Math.round(estimatedTotal),
            itemsWithoutPrice,
            sampleItems: items
              .slice(0, 4)
              .map(i => i.products?.name ?? i.custom_name ?? 'Producto'),
          }
        })
        // Una lista terminada sin productos marcados no es una compra.
        .filter(p => p.itemCount > 0)

      setPurchases(pending)
    } catch {
      // Si la base de Súper no responde, la tarjeta simplemente no aparece.
      setPurchases([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!superEnabled()) {
      setLoading(false)
      return
    }
    fetchData()

    // Cuando cargás el gasto acá, la compra tiene que desaparecer de la lista.
    const supabase = getSupabaseBrowser()
    const channel = supabase
      .channel('super-purchases-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, fetchData)
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [fetchData])

  return { purchases, loading, enabled: superEnabled(), refetch: fetchData }
}
