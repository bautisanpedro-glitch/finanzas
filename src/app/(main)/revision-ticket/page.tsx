'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useExpenses } from '@/hooks/useExpenses'
import { saveReceipt } from '@/app/actions'
import { formatARS } from '@/lib/format'
import type { ParsedReceipt, ParsedReceiptItem } from '@/lib/types'

const RECEIPT_CATEGORY_MAP: Record<string, string> = {
  'Almacén': 'Alimentación',
  'Frutas y verduras': 'Alimentación',
  'Carnicería/Fiambrería': 'Alimentación',
  'Lácteos': 'Alimentación',
  'Panadería': 'Alimentación',
  'Bebidas': 'Alimentación',
  'Limpieza': 'Vivienda',
  'Perfumería': 'Salud',
  'Otros': 'Otros',
}

export default function RevisionTicketPage() {
  const router = useRouter()
  const { categories } = useExpenses()
  const [parsed, setParsed] = useState<ParsedReceipt | null>(null)
  const [items, setItems] = useState<ParsedReceiptItem[]>([])
  const [merchantName, setMerchantName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const raw = sessionStorage.getItem('receipt_parsed')
    if (!raw) { router.replace('/nuevo-gasto?modo=ticket'); return }
    const data = JSON.parse(raw) as ParsedReceipt
    setParsed(data)
    setItems(data.items)
    setMerchantName(data.comercio)
  }, [router])

  function updateItem(index: number, key: keyof ParsedReceiptItem, value: string | number) {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [key]: value } : item))
  }

  function removeItem(index: number) {
    setItems(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSave() {
    if (!parsed) return
    setSaving(true)
    setError('')

    const getCategoryId = (categoryName: string): string | null => {
      const mapped = RECEIPT_CATEGORY_MAP[categoryName] ?? categoryName
      const cat = categories.find(c =>
        c.name.toLowerCase() === mapped.toLowerCase() ||
        c.name.toLowerCase() === categoryName.toLowerCase()
      )
      return cat?.id ?? null
    }

    try {
      await saveReceipt({
        image_url: null,
        merchant: merchantName,
        total: items.reduce((a, item) => a + item.cantidad * item.precio_unitario, 0),
        purchased_at: parsed.fecha ? new Date(parsed.fecha).toISOString() : new Date().toISOString(),
        raw_json: parsed,
        items: items.map(item => ({
          description: item.descripcion,
          quantity: item.cantidad,
          unit_price: item.precio_unitario,
          category_id: getCategoryId(item.categoria),
        })),
      })
      sessionStorage.removeItem('receipt_parsed')
      sessionStorage.removeItem('receipt_image')
      router.push('/')
    } catch {
      setError('No se pudo guardar el ticket')
      setSaving(false)
    }
  }

  if (!parsed) {
    return (
      <div className="p-8 text-center">
        <div className="text-4xl animate-spin mb-4">⏳</div>
        <p className="text-slate-500">Cargando revisión...</p>
      </div>
    )
  }

  const total = items.reduce((a, item) => a + item.cantidad * item.precio_unitario, 0)

  // Group by category
  const grouped: Record<string, { item: ParsedReceiptItem; globalIndex: number }[]> = {}
  items.forEach((item, globalIndex) => {
    if (!grouped[item.categoria]) grouped[item.categoria] = []
    grouped[item.categoria].push({ item, globalIndex })
  })

  return (
    <div className="px-4 pt-6">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => router.back()} className="text-slate-400 text-xl w-8 h-8 flex items-center justify-center">
          &#8592;
        </button>
        <h1 className="text-xl font-bold text-slate-900">Revisar ticket</h1>
      </div>

      {/* Header */}
      <div className="bg-slate-900 rounded-3xl p-4 text-white mb-4">
        <input
          type="text"
          value={merchantName}
          onChange={e => setMerchantName(e.target.value)}
          className="text-lg font-bold bg-transparent border-none focus:outline-none w-full"
        />
        <p className="text-slate-400 text-sm">{parsed.fecha}</p>
        <p className="text-2xl font-bold mt-1">{formatARS(total)}</p>
        <p className="text-slate-400 text-xs">{items.length} ítems · tocá para editar</p>
      </div>

      {/* Items by category */}
      <div className="space-y-4">
        {Object.entries(grouped).map(([cat, catEntries]) => {
          const catTotal = catEntries.reduce((a, { item }) => a + item.cantidad * item.precio_unitario, 0)
          return (
            <div key={cat} className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 flex justify-between">
                <p className="text-sm font-semibold text-slate-700">{cat}</p>
                <p className="text-sm font-semibold text-slate-700">{formatARS(catTotal)}</p>
              </div>
              {catEntries.map(({ item, globalIndex }) => (
                <div key={globalIndex} className="px-4 py-3 border-t border-slate-50">
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={item.descripcion}
                        onChange={e => updateItem(globalIndex, 'descripcion', e.target.value)}
                        className="text-sm text-slate-800 w-full focus:outline-none font-medium"
                      />
                      <div className="flex gap-2 mt-1 items-center">
                        <span className="text-xs text-slate-400">Cant:</span>
                        <input
                          type="number"
                          value={item.cantidad}
                          onChange={e => updateItem(globalIndex, 'cantidad', parseFloat(e.target.value) || 1)}
                          className="text-xs text-slate-500 w-12 focus:outline-none border-b border-slate-200"
                        />
                        <span className="text-xs text-slate-400">× $</span>
                        <input
                          type="number"
                          value={item.precio_unitario}
                          onChange={e => updateItem(globalIndex, 'precio_unitario', parseFloat(e.target.value) || 0)}
                          className="text-xs text-slate-500 w-24 focus:outline-none border-b border-slate-200"
                        />
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {formatARS(item.cantidad * item.precio_unitario)}
                      </p>
                      <button
                        onClick={() => removeItem(globalIndex)}
                        className="text-slate-300 text-xs hover:text-red-400"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        })}
      </div>

      {error && <p className="text-red-500 text-sm text-center mt-4">{error}</p>}

      <div className="mt-6 pb-4">
        <button
          onClick={handleSave}
          disabled={saving || items.length === 0}
          className="w-full bg-primary-600 text-white py-4 rounded-2xl font-semibold text-lg disabled:opacity-50 active:scale-95 transition-transform"
        >
          {saving ? 'Guardando...' : `Guardar ${items.length} gastos · ${formatARS(total)}`}
        </button>
      </div>
    </div>
  )
}
