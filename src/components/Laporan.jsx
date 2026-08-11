import { useEffect, useMemo, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { exportTransaksiCSV, exportSeserahanCSV, exportLaporanPDF } from '../lib/exportLaporan'

const WARNA_KATEGORI = ['#2C3B2E', '#B8935A', '#9C4A44', '#4A5F47', '#6B6B62', '#D4B483', '#7A5C3E', '#3E5C50']

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka || 0)
}

export default function Laporan() {
  const { user } = useAuth()
  const [transaksi, setTransaksi] = useState([])
  const [seserahanItems, setSeserahanItems] = useState([])
  const [targetBudget, setTargetBudget] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function muat() {
      setLoading(true)
      const [{ data: t }, { data: s }, { data: b }] = await Promise.all([
        supabase.from('transactions').select('*'),
        supabase.from('seserahan_items').select('*'),
        supabase.from('budget_settings').select('target_total').eq('user_id', user.id).maybeSingle(),
      ])
      setTransaksi(t || [])
      setSeserahanItems(s || [])
      setTargetBudget(b?.target_total || 0)
      setLoading(false)
    }
    muat()
  }, [user.id])

  const dataPerKategori = useMemo(() => {
    const map = {}
    transaksi.filter((t) => t.tipe === 'pengeluaran').forEach((t) => {
      map[t.kategori] = (map[t.kategori] || 0) + Number(t.jumlah)
    })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [transaksi])

  const dataSeserahan = useMemo(
    () => seserahanItems.map((i) => ({ name: i.nama_item, Estimasi: Number(i.harga_estimasi) || 0, Aktual: Number(i.harga_aktual) || 0 })),
    [seserahanItems]
  )

  if (loading) {
    return <p className="text-center py-10 text-sm" style={{ color: 'var(--color-ink-soft)' }}>Memuat laporan…</p>
  }

  return (
    <div className="space-y-8">
      {/* Export */}
      <div className="rounded-xl border p-5 flex flex-wrap gap-3" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        <button onClick={() => exportTransaksiCSV(transaksi)} className="rounded-md px-4 py-2 text-sm font-medium border" style={{ borderColor: 'var(--color-forest)', color: 'var(--color-forest)' }}>
          Export Transaksi (CSV)
        </button>
        <button onClick={() => exportSeserahanCSV(seserahanItems)} className="rounded-md px-4 py-2 text-sm font-medium border" style={{ borderColor: 'var(--color-forest)', color: 'var(--color-forest)' }}>
          Export Seserahan (CSV)
        </button>
        <button onClick={() => exportLaporanPDF({ transaksi, seserahanItems, targetBudget })} className="rounded-md px-4 py-2 text-sm font-medium text-white" style={{ backgroundColor: 'var(--color-forest)' }}>
          Export Laporan Lengkap (PDF)
        </button>
      </div>

      {/* Pie chart pengeluaran per kategori */}
      <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        <p className="font-display text-lg mb-4" style={{ color: 'var(--color-forest)' }}>Pengeluaran per Kategori</p>
        {dataPerKategori.length === 0 ? (
          <p className="text-sm text-center py-8" style={{ color: 'var(--color-ink-soft)' }}>Belum ada data pengeluaran untuk ditampilkan.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={dataPerKategori} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={(d) => d.name}>
                {dataPerKategori.map((_, i) => <Cell key={i} fill={WARNA_KATEGORI[i % WARNA_KATEGORI.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => formatRupiah(v)} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bar chart estimasi vs aktual seserahan */}
      <div className="rounded-xl border p-5" style={{ borderColor: 'var(--color-line)', backgroundColor: 'var(--color-surface)' }}>
        <p className="font-display text-lg mb-4" style={{ color: 'var(--color-forest)' }}>Seserahan: Estimasi vs Aktual</p>
        {dataSeserahan.length === 0 ? (
          <p className="text-sm text-center py-8" style={{ color: 'var(--color-ink-soft)' }}>Belum ada item seserahan untuk ditampilkan.</p>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dataSeserahan}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => formatRupiah(v)} />
              <Legend />
              <Bar dataKey="Estimasi" fill="var(--color-gold)" />
              <Bar dataKey="Aktual" fill="var(--color-forest)" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
