'use client'
import { useState } from 'react'
import Link from 'next/link'

export function AddExpenseButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Overlay — encima del TabBar (z-50) para que no queden tabs clickeables */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-[55]"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Options menu */}
      {open && (
        <div className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-3 items-center">
          <Link
            href="/nuevo-gasto?modo=ticket"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 bg-white rounded-2xl px-5 py-3 shadow-xl w-56"
          >
            <span className="text-2xl">📷</span>
            <div>
              <p className="font-semibold text-slate-800 text-sm">Foto de ticket</p>
              <p className="text-xs text-slate-400">Escaneá el ticket del super</p>
            </div>
          </Link>
          <Link
            href="/nuevo-gasto?modo=voz"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 bg-white rounded-2xl px-5 py-3 shadow-xl w-56"
          >
            <span className="text-2xl">🎙️</span>
            <div>
              <p className="font-semibold text-slate-800 text-sm">Dictado por voz</p>
              <p className="text-xs text-slate-400">Hablá y listo</p>
            </div>
          </Link>
          <Link
            href="/nuevo-gasto?modo=manual"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 bg-white rounded-2xl px-5 py-3 shadow-xl w-56"
          >
            <span className="text-2xl">⌨️</span>
            <div>
              <p className="font-semibold text-slate-800 text-sm">Carga manual</p>
              <p className="text-xs text-slate-400">Ingresá los datos</p>
            </div>
          </Link>
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-[60] w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg flex items-center justify-center text-2xl active:scale-95 transition-transform"
      >
        {open ? '✕' : '+'}
      </button>
    </>
  )
}
