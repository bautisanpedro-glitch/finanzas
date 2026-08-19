'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import clsx from 'clsx'

const tabs = [
  { href: '/', icon: '🏠', label: 'Inicio' },
  { href: '/transacciones', icon: '📋', label: 'Gastos' },
  { href: '/deudas', icon: '🤝', label: 'Deudas' },
  { href: '/ingresos', icon: '💰', label: 'Ingresos' },
  { href: '/presupuesto', icon: '📊', label: 'Presupuesto' },
]

export function TabBar() {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 pb-safe z-50">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto px-2">
        {tabs.map(tab => {
          const active = pathname === tab.href || (tab.href !== '/' && pathname.startsWith(tab.href))
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                'flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors min-w-[60px]',
                active ? 'text-primary-600' : 'text-slate-400'
              )}
            >
              <span className="text-xl">{tab.icon}</span>
              <span className={clsx('text-[10px] font-medium', active ? 'text-primary-600' : 'text-slate-400')}>
                {tab.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
