export type Category = {
  id: string
  name: string
  monthly_budget: number
  color: string
  icon: string
  sort_order: number
  created_at: string
}

export type PaymentMethod = 'efectivo' | 'debito' | 'credito' | 'transferencia' | 'otro'
export type ExpenseSource = 'manual' | 'voice' | 'receipt'

export type Person = {
  id: string
  name: string
  emoji: string
  color: string
  sort_order: number
  created_at: string
}

export type Expense = {
  id: string
  amount: number
  category_id: string | null
  merchant: string | null
  spent_at: string
  payment_method: PaymentMethod | null
  note: string | null
  source: ExpenseSource
  receipt_id: string | null
  paid_by: string | null
  reimbursable: boolean
  created_at: string
  categories?: Category | null
  people?: Person | null
}

export type Income = {
  id: string
  amount: number
  description: string | null
  person_id: string | null
  received_at: string
  created_at: string
  people?: Person | null
}

export type Settlement = {
  id: string
  person_id: string
  amount: number
  note: string | null
  settled_at: string
  created_at: string
  people?: Person | null
}

/**
 * Deuda con una persona: lo que puso de su bolsillo en gastos marcados
 * como reembolsables, menos lo que ya se le transfirió.
 */
export type Debt = {
  person: Person
  advanced: number   // total de gastos reembolsables que pagó
  settled: number    // total ya transferido
  balance: number    // advanced - settled → lo que falta transferirle
  expenseCount: number
}

export type Receipt = {
  id: string
  image_url: string | null
  merchant: string | null
  total: number | null
  purchased_at: string | null
  raw_json: ParsedReceipt | null
  created_at: string
}

export type ReceiptItem = {
  id?: string
  receipt_id?: string
  description: string
  quantity: number
  unit_price: number
  category_id: string | null
  categories?: Category | null
}

export type ParsedExpense = {
  monto: number
  categoria: string
  comercio?: string
  fecha?: string
  medio_de_pago?: string
  nota?: string
}

export type ParsedReceiptItem = {
  descripcion: string
  cantidad: number
  precio_unitario: number
  categoria: string
}

export type ParsedReceipt = {
  comercio: string
  fecha: string
  total: number
  items: ParsedReceiptItem[]
}

export type CategorySummary = {
  category: Category
  spent: number
  percentageOfBudget: number
  overBudget: boolean
}

export type MonthSummary = {
  totalSpent: number
  totalBudget: number
  byCategory: CategorySummary[]
}

export type ExpenseFormData = {
  amount: string
  category_id: string
  merchant: string
  spent_at: string
  payment_method: PaymentMethod | ''
  note: string
  source: ExpenseSource
  paid_by: string
  reimbursable: boolean
}

/** Cotización de DolarAPI. Solo usamos oficial y blue. */
export type DolarRate = {
  moneda: string
  casa: 'oficial' | 'blue'
  nombre: string
  compra: number
  venta: number
  fechaActualizacion: string
}

export type MonthBalance = {
  totalIncome: number
  totalSpent: number
  available: number
}
