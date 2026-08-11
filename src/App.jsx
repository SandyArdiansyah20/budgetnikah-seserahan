import { useState } from 'react'
import BudgetTracker from './components/BudgetTracker'
import SeserahanChecklist from './components/SeserahanChecklist'
import Laporan from './components/Laporan'
import Login from './components/Login'
import { useAuth } from './contexts/AuthContext'

const TABS = [
  { key: 'budget', label: 'Budget' },
  { key: 'seserahan', label: 'Seserahan' },
  { key: 'laporan', label: 'Laporan' },
]

function App() {
  const { user, loading, signOut } = useAuth()
  const [tab, setTab] = useState('budget')

  if (loading) {
    return <p className="text-center py-20 text-sm" style={{ color: 'var(--color-ink-soft)' }}>Memuat…</p>
  }

  if (!user) {
    return <Login />
  }

  return (
    <div className="min-h-screen">
      <header className="max-w-4xl mx-auto px-6 pt-12 pb-8 text-center relative">
        <button onClick={signOut} className="absolute right-6 top-12 text-xs underline" style={{ color: 'var(--color-ink-soft)' }}>
          Keluar ({user.email})
        </button>
        <p className="text-xs uppercase tracking-[0.2em] font-medium" style={{ color: 'var(--color-gold)' }}>
          Rencana Pernikahan Sandy & Icha
        </p>
        <h1 className="font-display text-4xl sm:text-5xl mt-2" style={{ color: 'var(--color-forest)' }}>
          Budget &amp; Seserahan
        </h1>
        <div className="flex items-center justify-center gap-3 mt-5">
          <span className="h-px w-16" style={{ backgroundColor: 'var(--color-gold)' }} />
          <span className="h-1.5 w-1.5 rotate-45" style={{ backgroundColor: 'var(--color-gold)' }} />
          <span className="h-px w-16" style={{ backgroundColor: 'var(--color-gold)' }} />
        </div>
      </header>

      <nav className="max-w-4xl mx-auto px-6">
        <div className="flex gap-1 border-b" style={{ borderColor: 'var(--color-line)' }}>
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className="px-4 py-2.5 text-sm font-medium -mb-px border-b-2 transition-colors"
              style={{
                borderColor: tab === t.key ? 'var(--color-gold)' : 'transparent',
                color: tab === t.key ? 'var(--color-forest)' : 'var(--color-ink-soft)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {tab === 'budget' && <BudgetTracker />}
        {tab === 'seserahan' && <SeserahanChecklist />}
        {tab === 'laporan' && <Laporan />}
      </main>

      <footer className="max-w-4xl mx-auto px-6 pb-10 pt-4 text-center text-xs" style={{ color: 'var(--color-ink-soft)' }}>
        Semoga kita bisa lancar sampai hari H.
      </footer>
    </div>
  )
}

export default App
