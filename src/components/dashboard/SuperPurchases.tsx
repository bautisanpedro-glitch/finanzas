'use client'
import Link from 'next/link'
import { useSuperPurchases, type SuperPurchase } from '@/hooks/useSuperPurchases'
import { useExpenses } from '@/hooks/useExpenses'
import { formatARS } from '@/lib/format'

// "Compras del súper por cargar": las listas que terminaste en la app Súper y
// todavía no registraste como gasto. Al tocar una, se abre el formulario de
// nuevo gasto con todo precargado y solo falta poner el importe.

/** Categorías donde buscamos la del supermercado, en orden de preferencia. */
const CATEGORY_HINTS = ['aliment', 'supermercado', 'super', 'comida']

function localDateTime(iso: string | null): string {
  const date = iso ? new Date(iso) : new Date()
  // El input datetime-local espera YYYY-MM-DDTHH:mm en hora local.
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function SuperPurchases() {
  const { purchases, loading, enabled } = useSuperPurchases()
  const { categories } = useExpenses()

  if (!enabled || loading || purchases.length === 0) return null

  const groceryCategory = categories.find(c =>
    CATEGORY_HINTS.some(hint => c.name.toLowerCase().includes(hint)),
  )

  function linkFor(purchase: SuperPurchase): string {
    const params = new URLSearchParams({
      comercio: 'Supermercado',
      fecha: localDateTime(purchase.completedAt),
      nota: `${purchase.itemCount} producto${purchase.itemCount === 1 ? '' : 's'} · ${purchase.listName}`,
      super: purchase.listId,
    })
    if (purchase.estimatedTotal > 0) {
      params.set('monto', String(purchase.estimatedTotal))
    }
    if (groceryCategory) {
      params.set('categoria', groceryCategory.id)
    }
    return `/nuevo-gasto?${params.toString()}`
  }

  return (
    <div className="bg-white rounded-3xl p-4 shadow-sm ring-1 ring-primary-100">
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-semibold text-slate-800">
          {purchases.length === 1
            ? 'Compra del súper por cargar'
            : `${purchases.length} compras del súper por cargar`}
        </h2>
        <span className="text-xl">🛒</span>
      </div>
      <p className="text-slate-500 text-xs mb-3">
        Terminaste estas listas en Súper. Tocá una y solo poné el importe.
      </p>

      <div className="space-y-2">
        {purchases.map(purchase => (
          <Link
            key={purchase.listId}
            href={linkFor(purchase)}
            className="flex items-center gap-3 bg-slate-50 rounded-2xl p-3 active:bg-slate-100 transition-colors"
          >
            <span className="text-xl shrink-0">{purchase.emoji}</span>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-800 text-sm truncate">
                {purchase.listName}
              </p>
              <p className="text-slate-500 text-xs truncate">
                {purchase.itemCount} producto{purchase.itemCount === 1 ? '' : 's'}
                {purchase.sampleItems.length > 0 && ` · ${purchase.sampleItems.join(', ')}`}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {purchase.estimatedTotal > 0 ? (
                <>
                  <p className="text-slate-800 font-semibold text-sm">
                    {formatARS(purchase.estimatedTotal)}
                  </p>
                  <p className="text-slate-400 text-[10px]">estimado</p>
                </>
              ) : (
                <p className="text-primary-600 text-sm font-medium">Cargar →</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
