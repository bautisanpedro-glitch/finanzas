'use client'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'

export function ReceiptUploader() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [state, setState] = useState<'idle' | 'processing' | 'error'>('idle')
  const [error, setError] = useState('')

  async function resizeImage(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(file)
      img.onload = () => {
        const MAX = 1200
        let { width, height } = img
        if (width > MAX) { height = (height * MAX) / width; width = MAX }
        if (height > MAX) { width = (width * MAX) / height; height = MAX }
        const canvas = document.createElement('canvas')
        canvas.width = width; canvas.height = height
        canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
        URL.revokeObjectURL(url)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = reject
      img.src = url
    })
  }

  async function handleFile(file: File) {
    setState('processing')
    setError('')
    try {
      const base64 = await resizeImage(file)
      const res = await fetch('/api/parse-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64, mediaType: 'image/jpeg' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al leer el ticket')
      // Store in sessionStorage and go to review page
      sessionStorage.setItem('receipt_parsed', JSON.stringify(data.result))
      sessionStorage.setItem('receipt_image', base64)
      router.push('/revision-ticket')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo leer el ticket')
      setState('error')
    }
  }

  function openCamera() {
    if (!inputRef.current) return
    inputRef.current.setAttribute('capture', 'environment')
    inputRef.current.click()
  }

  function openGallery() {
    if (!inputRef.current) return
    inputRef.current.removeAttribute('capture')
    inputRef.current.click()
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
      />

      {state === 'idle' && (
        <>
          <p className="text-slate-500 text-center text-sm px-4">
            Sacá una foto del ticket o subí una imagen desde tu galería.
            La IA va a extraer y categorizar todos los ítems automáticamente.
          </p>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button
              onClick={openCamera}
              className="flex items-center gap-3 bg-primary-600 text-white rounded-2xl px-6 py-4 font-semibold w-full"
            >
              <span className="text-2xl">📷</span>
              Sacar foto del ticket
            </button>
            <button
              onClick={openGallery}
              className="flex items-center gap-3 bg-white border border-slate-200 text-slate-700 rounded-2xl px-6 py-4 font-semibold w-full"
            >
              <span className="text-2xl">🖼️</span>
              Subir desde galería
            </button>
          </div>
        </>
      )}

      {state === 'processing' && (
        <div className="text-center py-8">
          <div className="text-5xl mb-4 animate-pulse">🔍</div>
          <p className="text-slate-700 font-semibold">Analizando el ticket...</p>
          <p className="text-slate-400 text-sm mt-2">La IA está leyendo y categorizando los ítems</p>
        </div>
      )}

      {state === 'error' && (
        <div className="text-center space-y-4">
          <div className="text-5xl">😕</div>
          <p className="text-slate-700 font-semibold">No se pudo leer el ticket</p>
          <p className="text-red-500 text-sm">{error}</p>
          <p className="text-slate-400 text-sm">Intentá con una foto más clara o cargá el gasto manualmente.</p>
          <button
            onClick={() => setState('idle')}
            className="bg-primary-600 text-white px-6 py-3 rounded-2xl font-medium"
          >
            Intentar de nuevo
          </button>
        </div>
      )}
    </div>
  )
}
