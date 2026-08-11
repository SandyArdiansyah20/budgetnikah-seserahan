import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { uploadFoto } from '../lib/uploadFoto'

const KATEGORI = ['Venue', 'Catering', 'Dekorasi', 'Dokumentasi', 'Busana', 'MUA', 'Souvenir', 'Lainnya']
const FORM_KOSONG = { tanggal: new Date().toISOString().slice(0, 10), kategori: KATEGORI[0], deskripsi: '', jumlah: '', tipe: 'pengeluaran' }

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka || 0)
}

export default function BudgetTracker() {
  const { user } = useAuth()
  const [transaksi, setTransaksi] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(FORM_KOSONG)
  const [fotoFile, setFotoFile] = useState(null)
  const [editId, setEditId] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [targetBudget, setTargetBudget] = useState(0)
  const [editTarget, setEditTarget] = useState(false)
  const [targetInput, setTargetInput] = useState('')

  async function muatTransaksi() {
    setLoading(true)
    const { data, error } = await supabase.from('transactions').select('*').order('tanggal', { ascending: false })
    if (error) setError(error.message)
    else { setError(null); setTransaksi(data) }
    setLoading(false)
  }

  async function muatTargetBudget() {
    const { data } = await supabase.from('budget_settings').select('target_total').eq('user_id', user.id).maybeSingle()
    setTargetBudget(data?.target_total || 0)
    setTargetInput(data?.target_total || '')
  }

  useEffect(() => { muatTransaksi(); muatTargetBudget() }, [])

  async function simpanTarget(e) {
    e.preventDefault()
    const nilai = Number(targetInput) || 0
    const { error } = await supabase.from('budget_settings').upsert({ user_id: user.id, target_total: nilai })
    if (error) setError(error.message)
    else { setTargetBudget(nilai); setEditTarget(false) }
  }

  function mulaiEdit(t) {
    setEditId(t.id)
    setForm({ tanggal: t.tanggal, kategori: t.kategori, deskripsi: t.deskripsi, jumlah: t.jumlah, tipe: t.tipe })
    setFotoFile(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function batalEdit() {
    setEditId(null)
    setForm(FORM_KOSONG)
    setFotoFile(null)
  }

  async function simpanTransaksi(e) {
    e.preventDefault()
    if (!form.deskripsi.trim() || !form.jumlah) return
    setSubmitting(true)

    try {
      let foto_url
      if (fotoFile) foto_url = await uploadFoto(fotoFile, user.id, 'transaksi')

      const payload = {
        tanggal: form.tanggal,
        kategori: form.kategori,
        deskripsi: form.deskripsi.trim(),
        jumlah: Number(form.jumlah),
        tipe: form.tipe,
        ...(foto_url ? { foto_url } : {}),
      }

      if (editId) {
        const { error } = await supabase.from('transactions').update(payload).eq('id', editId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('transactions').insert({ ...payload, user_id: user.id })
        if (error) throw error
      }

      setError(null)
      batalEdit()
      await muatTransaksi()
    } catch (err) {
      setError(err.message)
    }
    setSubmitting(false)
  }

  async function hapusTransaksi(id) {
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) setError(error.message)
    else setTransaksi((t) => t.filter((row) => row.id !== id))
  }

  const totalPemasukan = transaksi.filter((t) => t.tipe === 'pemasukan').reduce((a, b) => a + Number(b.jumlah), 0)
  const totalPengeluaran = transaksi.filter((t) => t.tipe === 'pengeluaran').reduce((a, b) => a + Number(b.jumlah), 0)
  const sisa = totalPemasukan - totalPengeluaran
  const persenTerpakai = targetBudget > 0 ? Math.min(100, Math.round((totalPengeluaran / targetBudget) * 100)) : 0

  return (
    <div className="space-y-8">
      {/* Target Budget */}
      <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Target Budget Total</p>
          {!editTarget && (
            <button onClick={() => setEditTarget(true)} className="text-xs underline" style={{ color: 'var(--color-forest)' }}>
              {targetBudget ? 'Ubah' : 'Set Target'}
            </button>
          )}
        </div>

        {editTarget ? (
          <form onSubmit={simpanTarget} className="flex gap-2">
            <input type="number" placeholder="mis. 150000000" value={targetInput} onChange={(e) => setTargetInput(e.target.value)}
              className="flex-1 rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} autoFocus />
            <button type="submit" className="rounded-md px-3 py-1.5 text-sm text-white" style={{ backgroundColor: 'var(--color-forest)' }}>Simpan</button>
            <button type="button" onClick={() => setEditTarget(false)} className="rounded-md px-3 py-1.5 text-sm border" style={{ borderColor: 'var(--color-line)' }}>Batal</button>
          </form>
        ) : targetBudget ? (
          <>
            <p className="font-display text-xl" style={{ color: 'var(--color-forest)' }}>{formatRupiah(targetBudget)}</p>
            <div className="mt-2 h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--color-gold-soft)' }}>
              <div className="h-full rounded-full" style={{ width: `${persenTerpakai}%`, backgroundColor: persenTerpakai >= 100 ? 'var(--color-rose)' : 'var(--color-forest)' }} />
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--color-ink-soft)' }}>{persenTerpakai}% terpakai dari target ({formatRupiah(totalPengeluaran)})</p>
          </>
        ) : (
          <p className="text-sm" style={{ color: 'var(--color-ink-soft)' }}>Belum ada target budget. Klik "Set Target" untuk mulai memantau progres.</p>
        )}
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Total Pemasukan</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-forest)' }}>{formatRupiah(totalPemasukan)}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Total Pengeluaran</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-rose)' }}>{formatRupiah(totalPengeluaran)}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-gold)', backgroundColor: 'var(--color-gold-soft)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Sisa Budget</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-ink)' }}>{formatRupiah(sisa)}</p>
        </div>
      </div>

      {/* Form tambah/edit */}
      <form onSubmit={simpanTransaksi} className="rounded-xl border p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        {editId && (
          <div className="sm:col-span-6 text-xs font-medium" style={{ color: 'var(--color-gold)' }}>
            Mengedit transaksi — <button type="button" onClick={batalEdit} className="underline">batal edit</button>
          </div>
        )}
        <div className="sm:col-span-1">
          <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Tanggal</label>
          <input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
            className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} />
        </div>
        <div className="sm:col-span-1">
          <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Kategori</label>
          <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}
            className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }}>
            {KATEGORI.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Deskripsi</label>
          <input type="text" placeholder="mis. DP Gedung" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
            className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} />
        </div>
        <div className="sm:col-span-1">
          <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Jumlah (Rp)</label>
          <input type="number" placeholder="0" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
            className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} />
        </div>
        <div className="sm:col-span-1">
          <select value={form.tipe} onChange={(e) => setForm({ ...form, tipe: e.target.value })}
            className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }}>
            <option value="pengeluaran">Pengeluaran</option>
            <option value="pemasukan">Pemasukan</option>
          </select>
        </div>
        <div className="sm:col-span-4">
          <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Foto Struk/Bukti (opsional)</label>
          <input type="file" accept="image/*" onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
            className="mt-1 w-full text-xs" />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={submitting}
            className="w-full rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--color-forest)' }}>
            {submitting ? 'Menyimpan…' : editId ? 'Simpan Perubahan' : 'Tambah Transaksi'}
          </button>
        </div>
      </form>

      {error && (
        <p className="text-sm rounded-md border px-3 py-2" style={{ color: 'var(--color-rose)', borderColor: 'var(--color-rose)' }}>{error}</p>
      )}

      {/* Riwayat */}
      <div className="rounded-xl border overflow-x-auto" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left" style={{ backgroundColor: 'var(--color-gold-soft)' }}>
              <th className="px-4 py-2 font-medium">Tanggal</th>
              <th className="px-4 py-2 font-medium">Kategori</th>
              <th className="px-4 py-2 font-medium">Deskripsi</th>
              <th className="px-4 py-2 font-medium">Bukti</th>
              <th className="px-4 py-2 font-medium text-right">Jumlah</th>
              <th className="px-4 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="px-4 py-6 text-center" style={{ color: 'var(--color-ink-soft)' }}>Memuat data…</td></tr>}
            {!loading && transaksi.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-6 text-center" style={{ color: 'var(--color-ink-soft)' }}>Belum ada transaksi. Tambahkan yang pertama di atas.</td></tr>
            )}
            {transaksi.map((t) => (
              <tr key={t.id} className="border-t" style={{ borderColor: 'var(--color-line)' }}>
                <td className="px-4 py-2 whitespace-nowrap">{t.tanggal}</td>
                <td className="px-4 py-2 whitespace-nowrap">{t.kategori}</td>
                <td className="px-4 py-2">{t.deskripsi}</td>
                <td className="px-4 py-2">
                  {t.foto_url ? (
                    <a href={t.foto_url} target="_blank" rel="noreferrer">
                      <img src={t.foto_url} alt="bukti" className="h-10 w-10 object-cover rounded-md border" style={{ borderColor: 'var(--color-line)' }} />
                    </a>
                  ) : <span className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>—</span>}
                </td>
                <td className="px-4 py-2 text-right font-medium whitespace-nowrap" style={{ color: t.tipe === 'pemasukan' ? 'var(--color-forest)' : 'var(--color-rose)' }}>
                  {t.tipe === 'pemasukan' ? '+' : '-'}{formatRupiah(t.jumlah)}
                </td>
                <td className="px-4 py-2 text-right whitespace-nowrap">
                  <button onClick={() => mulaiEdit(t)} className="text-xs underline mr-3" style={{ color: 'var(--color-forest)' }}>Edit</button>
                  <button onClick={() => hapusTransaksi(t.id)} className="text-xs underline" style={{ color: 'var(--color-ink-soft)' }}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
