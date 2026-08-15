'use server'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { isValidCookie, COOKIE_NAME } from '@/lib/auth'
import { getSupabaseAdmin } from '@/lib/supabase/server'
import type { PaymentMethod, ExpenseSource } from '@/lib/types'

async function checkAuth() {
  const jar = await cookies()
  const val = jar.get(COOKIE_NAME)?.value ?? ''
  if (!(await isValidCookie(val))) throw new Error('No autorizado')
}

export async function addExpense(data: {
  amount: number
  category_id: string | null
  merchant: string
  spent_at: string
  payment_method: PaymentMethod | null
  note: string
  source: ExpenseSource
  receipt_id?: string | null
}) {
  await checkAuth()
  const supabase = getSupabaseAdmin()
  const { error } = await supabase.from('expenses').insert({
    amount: data.amount,
    category_id: data.category_id || null,
    merchant: data.merchant || null,
    spent_at: data.spent_at,
    payment_method: data.payment_method || null,
    note: data.note || null,
    source: data.source,
    receipt_id: data.receipt_id || null,
  })
  if (error) throw error
  revalidatePath('/')
  revalidatePath('/transacciones')
  revalidatePath('/presupuesto')
  revalidatePath('/estadisticas')
}

export async function deleteExpense(id: string) {
  await checkAuth()
  const supabase = getSupabaseAdmin()
  const { error } = await supabase.from('expenses').delete().eq('id', id)
  if (error) throw error
  revalidatePath('/')
  revalidatePath('/transacciones')
  revalidatePath('/presupuesto')
  revalidatePath('/estadisticas')
}

export async function updateCategoryBudget(id: string, monthly_budget: number) {
  await checkAuth()
  const supabase = getSupabaseAdmin()
  const { error } = await supabase.from('categories').update({ monthly_budget }).eq('id', id)
  if (error) throw error
  revalidatePath('/')
  revalidatePath('/presupuesto')
}

export async function saveReceipt(data: {
  image_url: string | null
  merchant: string
  total: number
  purchased_at: string
  raw_json: object
  items: Array<{
    description: string
    quantity: number
    unit_price: number
    category_id: string | null
  }>
}) {
  await checkAuth()
  const supabase = getSupabaseAdmin()

  const { data: receipt, error: receiptError } = await supabase
    .from('receipts')
    .insert({
      image_url: data.image_url,
      merchant: data.merchant || null,
      total: data.total,
      purchased_at: data.purchased_at || null,
      raw_json: data.raw_json,
    })
    .select()
    .single()

  if (receiptError) throw receiptError

  if (data.items.length > 0) {
    const { error: itemsError } = await supabase.from('receipt_items').insert(
      data.items.map(item => ({ ...item, receipt_id: receipt.id }))
    )
    if (itemsError) throw itemsError
  }

  // Crear un gasto por cada item
  const expenseInserts = data.items
    .filter(item => item.unit_price > 0)
    .map(item => ({
      amount: item.quantity * item.unit_price,
      category_id: item.category_id || null,
      merchant: data.merchant || null,
      spent_at: data.purchased_at || new Date().toISOString(),
      payment_method: null as PaymentMethod | null,
      note: item.description,
      source: 'receipt' as ExpenseSource,
      receipt_id: receipt.id,
    }))

  if (expenseInserts.length > 0) {
    const { error: expError } = await supabase.from('expenses').insert(expenseInserts)
    if (expError) throw expError
  }

  revalidatePath('/')
  revalidatePath('/transacciones')
  revalidatePath('/presupuesto')
  revalidatePath('/estadisticas')
  return receipt.id
}
