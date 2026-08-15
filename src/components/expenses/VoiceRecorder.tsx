'use client'
import { useState, useRef, useEffect } from 'react'
import type { ParsedExpense } from '@/lib/types'

type Props = {
  onResult: (parsed: ParsedExpense) => void
}

type RecorderState = 'idle' | 'listening' | 'processing' | 'done' | 'error'

type SR = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onresult: ((event: any) => void) | null
  start(): void
  stop(): void
}

function getSpeechRecognition(): (new () => SR) | null {
  if (typeof window === 'undefined') return null
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function VoiceRecorder({ onResult }: Props) {
  const [state, setState] = useState<RecorderState>('idle')
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState('')
  const [manualText, setManualText] = useState('')
  const [useManual, setUseManual] = useState(false)
  const recognitionRef = useRef<SR | null>(null)

  useEffect(() => {
    if (!getSpeechRecognition()) setUseManual(true)
  }, [])

  async function parseText(text: string) {
    setState('processing')
    setError('')
    try {
      const res = await fetch('/api/parse-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error')
      setState('done')
      onResult(data.result as ParsedExpense)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al interpretar')
      setState('error')
    }
  }

  function startListening() {
    const SR = getSpeechRecognition()
    if (!SR) return

    const recognition = new SR()
    recognition.lang = 'es-AR'
    recognition.continuous = false
    recognition.interimResults = true
    recognitionRef.current = recognition

    recognition.onstart = () => setState('listening')
    recognition.onresult = (event: { results: ArrayLike<{ [key: number]: { transcript: string } }> }) => {
      const text = Array.from(event.results)
        .map(r => r[0].transcript)
        .join('')
      setTranscript(text)
    }
    recognition.onend = () => {
      if (transcript) parseText(transcript)
      else setState('idle')
    }
    recognition.onerror = () => {
      setError('No se pudo iniciar el micrófono')
      setState('error')
    }
    recognition.start()
  }

  function stopListening() {
    recognitionRef.current?.stop()
  }

  if (useManual) {
    return (
      <div className="space-y-4">
        <div className="bg-amber-50 rounded-2xl p-4 text-sm text-amber-700 flex gap-2">
          <span>ℹ️</span>
          <p>Tu navegador no soporta reconocimiento de voz. Escribí el gasto a continuación.</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <label className="text-xs text-slate-400 font-medium block mb-2">DESCRIBÍ EL GASTO</label>
          <textarea
            value={manualText}
            onChange={e => setManualText(e.target.value)}
            placeholder='Ej: "gasté 3500 en el super, verdulería, con tarjeta de débito"'
            className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 min-h-[100px] resize-none"
          />
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button
          onClick={() => manualText && parseText(manualText)}
          disabled={!manualText || state === 'processing'}
          className="w-full bg-primary-600 text-white py-4 rounded-2xl font-semibold disabled:opacity-50"
        >
          {state === 'processing' ? '⏳ Interpretando...' : '✨ Interpretar con IA'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 py-8">
      {state === 'idle' && (
        <>
          <p className="text-slate-500 text-center text-sm px-4">
            Tocá el micrófono y decí lo que gastaste.
            <br />
            Ej: <em>&quot;gasté 3500 en el super, alimentación&quot;</em>
          </p>
          <button
            onClick={startListening}
            className="w-24 h-24 bg-primary-600 rounded-full flex items-center justify-center text-4xl shadow-lg active:scale-95 transition-transform"
          >
            🎙️
          </button>
        </>
      )}

      {state === 'listening' && (
        <>
          <div className="flex gap-1 items-end h-12">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-2 bg-primary-500 rounded-full animate-bounce"
                style={{ height: `${20 + (i % 3) * 10}px`, animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
          <p className="text-slate-700 text-sm font-medium">Escuchando...</p>
          {transcript && (
            <p className="text-slate-500 text-sm text-center px-4 italic">&quot;{transcript}&quot;</p>
          )}
          <button
            onClick={stopListening}
            className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center text-3xl shadow-lg active:scale-95 transition-transform"
          >
            ⬛
          </button>
        </>
      )}

      {state === 'processing' && (
        <div className="text-center">
          <div className="text-4xl mb-4 animate-spin">⏳</div>
          <p className="text-slate-600 font-medium">Interpretando con IA...</p>
          {transcript && <p className="text-slate-400 text-sm mt-2 italic">&quot;{transcript}&quot;</p>}
        </div>
      )}

      {state === 'done' && (
        <div className="text-center">
          <div className="text-5xl mb-3">✅</div>
          <p className="text-slate-700 font-semibold">¡Listo! Completá los datos si es necesario.</p>
        </div>
      )}

      {state === 'error' && (
        <div className="text-center space-y-3">
          <div className="text-5xl">❌</div>
          <p className="text-red-500 text-sm">{error}</p>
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
