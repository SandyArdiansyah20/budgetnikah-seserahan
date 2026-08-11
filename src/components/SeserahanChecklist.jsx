import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { uploadFoto } from '../lib/uploadFoto'

const FORM_KOSONG = { nama_item: '', harga_estimasi: '' }

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka || 0)
}

export default function SeserahanChecklist() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(FORM_KOSONG)
  const [fotoFile, setFotoFile] = useState(null)
  const [editId, setEditId] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  async function muatItems() {
    setLoading(true)
    const { data, error } = await supabase.from('seserahan_items').select('*').order('created_at', { ascending: true })
    if (error) setError(error.message)
    else { setError(null); setItems(data) }
    setLoading(false)
  }

  useEffect(() => { muatItems() }, [])

  function mulaiEdit(item) {
    setEditId(item.id)
    setForm({ nama_item: item.nama_item, harga_estimasi: item.harga_estimasi })
    setFotoFile(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function batalEdit() {
    setEditId(null)
    setForm(FORM_KOSONG)
    setFotoFile(null)
  }

  async function simpanItem(e) {
    e.preventDefault()
    if (!form.nama_item.trim()) return
    setSubmitting(true)

    try {
      let foto_url
      if (fotoFile) foto_url = await uploadFoto(fotoFile, user.id, 'seserahan')

      const payload = {
        nama_item: form.nama_item.trim(),
        harga_estimasi: form.harga_estimasi ? Number(form.harga_estimasi) : 0,
        ...(foto_url ? { foto_url } : {}),
      }

      if (editId) {
        const { error } = await supabase.from('seserahan_items').update(payload).eq('id', editId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('seserahan_items').insert({ ...payload, harga_aktual: null, status: 'belum', user_id: user.id })
        if (error) throw error
      }

      setError(null)
      batalEdit()
      await muatItems()
    } catch (err) {
      setError(err.message)
    }
    setSubmitting(false)
  }

  async function toggleStatus(item) {
    const statusBaru = item.status === 'belum' ? 'sudah' : 'belum'
    const { error } = await supabase.from('seserahan_items').update({ status: statusBaru }).eq('id', item.id)
    if (error) setError(error.message)
    else setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status: statusBaru } : i)))
  }

  async function ubahHargaAktual(item, nilai) {
    const { error } = await supabase.from('seserahan_items').update({ harga_aktual: nilai === '' ? null : Number(nilai) }).eq('id', item.id)
    if (error) setError(error.message)
    else setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, harga_aktual: nilai === '' ? null : Number(nilai) } : i)))
  }

  async function hapusItem(id) {
    const { error } = await supabase.from('seserahan_items').delete().eq('id', id)
    if (error) setError(error.message)
    else setItems((prev) => prev.filter((i) => i.id !== id))
  }

  const totalEstimasi = items.reduce((a, b) => a + Number(b.harga_estimasi || 0), 0)
  const totalAktual = items.reduce((a, b) => a + Number(b.harga_aktual || 0), 0)
  const jumlahSelesai = items.filter((i) => i.status === 'sudah').length

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Item Selesai</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-forest)' }}>{jumlahSelesai} / {items.length}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Total Estimasi</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-ink)' }}>{formatRupiah(totalEstimasi)}</p>
        </div>
        <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-gold)', backgroundColor: 'var(--color-gold-soft)' }}>
          <p className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-ink-soft)' }}>Total Aktual</p>
          <p className="mt-1 text-2xl font-display font-semibold" style={{ color: 'var(--color-ink)' }}>{formatRupiah(totalAktual)}</p>
        </div>
      </div>

      <form onSubmit={simpanItem} className="rounded-xl border p-5 space-y-3" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        {editId && (
          <div className="text-xs font-medium" style={{ color: 'var(--color-gold)' }}>
            Mengedit item — <button type="button" onClick={batalEdit} className="underline">batal edit</button>
          </div>
        )}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="flex-1">
            <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Nama Item</label>
            <input type="text" placeholder="mis. Mukena, Sepatu, Kosmetik" value={form.nama_item} onChange={(e) => setForm({ ...form, nama_item: e.target.value })}
              className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} />
          </div>
          <div className="sm:w-48">
            <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Estimasi Harga (Rp)</label>
            <input type="number" placeholder="0" value={form.harga_estimasi} onChange={(e) => setForm({ ...form, harga_estimasi: e.target.value })}
              className="mt-1 w-full rounded-md border px-2 py-1.5 text-sm" style={{ borderColor: 'var(--color-line)' }} />
          </div>
          <div className="sm:w-48">
            <label className="text-xs" style={{ color: 'var(--color-ink-soft)' }}>Foto Referensi (opsional)</label>
            <input type="file" accept="image/*" onChange={(e) => setFotoFile(e.target.files?.[0] || null)} className="mt-1 w-full text-xs" />
          </div>
          <button type="submit" disabled={submitting}
            className="rounded-md px-4 py-2 text-sm font-medium text-white disabled:opacity-50 whitespace-nowrap"
            style={{ backgroundColor: 'var(--color-forest)' }}>
            {submitting ? 'Menyimpan…' : editId ? 'Simpan Perubahan' : 'Tambah Item'}
          </button>
        </div>
      </form>

      {error && (
        <p className="text-sm rounded-md border px-3 py-2" style={{ color: 'var(--color-rose)', borderColor: 'var(--color-rose)' }}>{error}</p>
      )}

      <div className="rounded-xl border divide-y" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        {loading && <p className="px-4 py-6 text-center text-sm" style={{ color: 'var(--color-ink-soft)' }}>Memuat data…</p>}
        {!loading && items.length === 0 && (
          <p className="px-4 py-6 text-center text-sm" style={{ color: 'var(--color-ink-soft)' }}>Belum ada item seserahan. Tambahkan yang pertama di atas.</p>
        )}
        {items.map((item) => (
          <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3" style={{ borderColor: 'var(--color-line)' }}>
            {item.foto_url ? (
              <a href={item.foto_url} target="_blank" rel="noreferrer">
                <img src={item.foto_url} alt={item.nama_item} className="h-10 w-10 object-cover rounded-md border" style={{ borderColor: 'var(--color-line)' }} />
              </a>
            ) : <div className="h-10 w-10 rounded-md border flex-shrink-0" style={{ borderColor: 'var(--color-line)' }} />}
            <label className="flex items-center gap-3 flex-1 cursor-pointer">
              <input type="checkbox" checked={item.status === 'sudah'} onChange={() => toggleStatus(item)} className="h-4 w-4" />
              <span className={item.status === 'sudah' ? 'line-through' : ''} style={{ color: item.status === 'sudah' ? 'var(--color-ink-soft)' : 'var(--color-ink)' }}>
                {item.nama_item}
              </span>
            </label>
            <span className="text-xs sm:w-32" style={{ color: 'var(--color-ink-soft)' }}>Estimasi: {formatRupiah(item.harga_estimasi)}</span>
            <input type="number" placeholder="Harga aktual" defaultValue={item.harga_aktual ?? ''} onBlur={(e) => ubahHargaAktual(item, e.target.value)}
              className="w-32 rounded-md border px-2 py-1 text-sm" style={{ borderColor: 'var(--color-line)' }} />
            <button onClick={() => mulaiEdit(item)} className="text-xs underline" style={{ color: 'var(--color-forest)' }}>Edit</button>
            <button onClick={() => hapusItem(item.id)} className="text-xs underline" style={{ color: 'var(--color-ink-soft)' }}>Hapus</button>
          </div>
        ))}
      </div>
    </div>
  )
}
