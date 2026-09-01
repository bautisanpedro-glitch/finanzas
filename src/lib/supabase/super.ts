import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Cliente de SOLO LECTURA para la base de la app "Súper" (la lista de compras).
//
// Son dos proyectos de Supabase distintos, así que no hay foreign keys ni joins
// entre ellos: Finanzas simplemente lee las listas terminadas de Súper con su
// clave `anon`, que es pública por diseño y solo permite SELECT (la RLS de Súper
// no da permiso de escritura a `anon`).
//
// Si las variables no están cargadas, la integración queda apagada y la app
// funciona igual que antes.

const url = process.env.NEXT_PUBLIC_SUPER_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPER_SUPABASE_ANON_KEY

let cached: SupabaseClient | null = null

/** ¿Está configurada la conexión con Súper? */
export function superEnabled(): boolean {
  return Boolean(url && anonKey)
}

export function getSupabaseSuper(): SupabaseClient | null {
  if (!url || !anonKey) return null
  if (!cached) {
    cached = createClient(url, anonKey, { auth: { persistSession: false } })
  }
  return cached
}
