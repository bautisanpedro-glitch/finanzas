'use client'
import { useEffect } from 'react'

type Props = {
  title: string
  onClose: () => void
  children: React.ReactNode
  /**
   * Acciones principales. Van en un footer fijo que NO scrollea, así el botón
   * de guardar siempre queda visible aunque el cuerpo sea largo o esté abierto
   * el teclado del celular.
   */
  footer?: React.ReactNode
}

export function Sheet({ title, onClose, children, footer }: Props) {
  // Bloquear el scroll del fondo mientras el sheet está abierto
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [])

  // Cerrar con Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    // z-[70] para quedar por encima del TabBar (z-50), que si no tapa el footer
    <div className="fixed inset-0 z-[70] flex items-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      <div className="sheet-panel relative w-full max-w-lg mx-auto bg-white rounded-t-3xl flex flex-col">
        {/* Header fijo */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 flex-shrink-0">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-slate-400 text-2xl leading-none px-2"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        {/* Cuerpo scrolleable */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4 space-y-4">
          {children}
        </div>

        {/* Footer fijo */}
        {footer && (
          <div className="flex-shrink-0 px-5 pt-3 pb-safe-4 border-t border-slate-100 bg-white space-y-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
