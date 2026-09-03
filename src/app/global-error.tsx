'use client'

// Último recurso: captura errores que ocurren en el root layout, donde
// error.tsx ya no alcanza. Tiene que traer sus propios <html> y <body>.

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="es">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#f8fafc', margin: 0 }}>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 24, padding: 24, maxWidth: 420, width: '100%' }}>
            <p style={{ fontSize: 40, textAlign: 'center', margin: '0 0 12px' }}>😕</p>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', textAlign: 'center', margin: 0 }}>
              Error crítico
            </h1>
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: 12, margin: '16px 0' }}>
              <p style={{ fontSize: 12, color: '#334155', fontFamily: 'monospace', wordBreak: 'break-word', margin: 0 }}>
                {error.message || 'Sin mensaje'}
              </p>
              {error.digest && (
                <p style={{ fontSize: 10, color: '#94a3b8', fontFamily: 'monospace', marginTop: 8 }}>
                  digest: {error.digest}
                </p>
              )}
            </div>
            <button
              onClick={reset}
              style={{ width: '100%', background: '#7C3AED', color: '#fff', border: 0, padding: '14px', borderRadius: 16, fontWeight: 600, fontSize: 15 }}
            >
              Reintentar
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
