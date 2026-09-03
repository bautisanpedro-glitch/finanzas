'use client'
import { useEffect } from 'react'

// Error boundary de la app. Sin esto Next muestra el genérico
// "Application error: a client-side exception has occurred", que no dice nada.
// Acá mostramos el mensaje real para poder diagnosticar desde el celular.

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Error en la app:', error)
  }, [error])

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
      <div className="bg-white rounded-3xl p-6 shadow-sm max-w-md w-full space-y-4">
        <div className="text-center">
          <p className="text-5xl mb-3">😕</p>
          <h1 className="text-lg font-bold text-slate-900">Algo se rompió</h1>
          <p className="text-sm text-slate-500 mt-1">
            Mostramos el detalle técnico para poder arreglarlo.
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-3 space-y-2">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wide">
            Detalle del error
          </p>
          <p className="text-xs text-slate-700 font-mono break-words leading-relaxed">
            {error.message || 'Sin mensaje'}
          </p>
          {error.digest && (
            <p className="text-[10px] text-slate-400 font-mono">digest: {error.digest}</p>
          )}
        </div>

        <button
          onClick={reset}
          className="w-full bg-primary-600 text-white py-3.5 rounded-2xl font-semibold"
        >
          Reintentar
        </button>

        <a
          href="/"
          className="block text-center text-sm text-slate-500 py-1"
        >
          Volver al inicio
        </a>
      </div>
    </div>
  )
}
