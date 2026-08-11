import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)

    const { error } = mode === 'login'
      ? await signIn(email, password)
      : await signUp(email, password)

    if (error) {
      setError(error.message)
    } else if (mode === 'signup') {
      setInfo('Akun berhasil dibuat. Cek email kamu untuk verifikasi (kalau diaktifkan), lalu login.')
      setMode('login')
    }
    setSubmitting(false)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.2em] font-medium" style={{ color: 'var(--color-gold)' }}>
            Rencana Pernikahan Sandy & Icha
          </p>
          <h1 className="font-display text-3xl mt-2" style={{ color: 'var(--color-forest)' }}>
            Budget &amp; Seserahan
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="rounded-xl border p-6 space-y-4" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
          <div>
            <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-line)' }} />
          </div>
          <div>
            <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Password</label>
            <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm" style={{ borderColor: 'var(--color-line)' }} />
          </div>

          {error && <p className="text-sm" style={{ color: 'var(--color-rose)' }}>{error}</p>}
          {info && <p className="text-sm" style={{ color: 'var(--color-forest)' }}>{info}</p>}

          <button type="submit" disabled={submitting}
            className="w-full rounded-md px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--color-forest)' }}>
            {submitting ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Daftar Akun Baru'}
          </button>
        </form>

        <p className="text-center text-sm mt-4" style={{ color: 'var(--color-ink-soft)' }}>
          {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
          <button
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null); setInfo(null) }}
            className="underline font-medium" style={{ color: 'var(--color-forest)' }}
          >
            {mode === 'login' ? 'Daftar di sini' : 'Masuk di sini'}
          </button>
        </p>

        <p className="text-center text-xs mt-6" style={{ color: 'var(--color-ink-soft)' }}>
          Ingin berbagi dengan pasangan? Gunakan email &amp; password yang sama saat login dari HP masing-masing.
        </p>
      </div>
    </div>
  )
}
