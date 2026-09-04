import { format, startOfMonth, endOfMonth } from 'date-fns'
import { es } from 'date-fns/locale'

export function formatARS(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatARSCompact(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(0)}K`
  return `$${amount.toFixed(0)}`
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return format(d, "d 'de' MMM", { locale: es })
}

export function formatDateLong(dateStr: string): string {
  const d = new Date(dateStr)
  return format(d, "d 'de' MMMM 'de' yyyy", { locale: es })
}

export function formatTime(dateStr: string): string {
  const d = new Date(dateStr)
  return format(d, 'HH:mm')
}

export function formatDateTime(dateStr: string): string {
  const d = new Date(dateStr)
  return format(d, "d MMM, HH:mm", { locale: es })
}

export function formatMonthYear(date: Date): string {
  return format(date, "MMMM yyyy", { locale: es })
}

export function currentMonthRange(): { start: Date; end: Date } {
  const now = new Date()
  return { start: startOfMonth(now), end: endOfMonth(now) }
}

export function previousMonthRange(): { start: Date; end: Date } {
  const now = new Date()
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  return { start: startOfMonth(prev), end: endOfMonth(prev) }
}

export function formatPaymentMethod(method: string | null): string {
  const map: Record<string, string> = {
    efectivo: 'Efectivo',
    debito: 'Débito',
    credito: 'Crédito',
    transferencia: 'Transferencia',
    otro: 'Otro',
  }
  return method ? (map[method] ?? method) : ''
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 16)
}

/**
 * "hace 5 min", "hace 2 h". Solo para usar en cliente: depende de Date.now(),
 * así que renderizarlo en el servidor causaría un mismatch de hidratación.
 */
export function formatRelativeTime(dateStr: string): string {
  const minutes = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60_000)
  if (minutes < 1) return 'ahora'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  return days === 1 ? 'ayer' : `hace ${days} días`
}
