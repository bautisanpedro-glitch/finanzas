import { TabBar } from '@/components/TabBar'

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-lg mx-auto pb-24">{children}</main>
      <TabBar />
    </div>
  )
}
