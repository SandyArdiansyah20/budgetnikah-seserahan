import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka || 0)
}

function unduhCSV(nama, header, rows) {
  const isi = [header.join(','), ...rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))].join('\n')
  const blob = new Blob(['\uFEFF' + isi], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nama
  a.click()
  URL.revokeObjectURL(url)
}

export function exportTransaksiCSV(transaksi) {
  unduhCSV(
    'transaksi-budget-nikah.csv',
    ['Tanggal', 'Kategori', 'Deskripsi', 'Tipe', 'Jumlah'],
    transaksi.map((t) => [t.tanggal, t.kategori, t.deskripsi, t.tipe, t.jumlah])
  )
}

export function exportSeserahanCSV(items) {
  unduhCSV(
    'checklist-seserahan.csv',
    ['Nama Item', 'Estimasi', 'Aktual', 'Status'],
    items.map((i) => [i.nama_item, i.harga_estimasi, i.harga_aktual ?? '', i.status])
  )
}

export function exportLaporanPDF({ transaksi, seserahanItems, targetBudget }) {
  const doc = new jsPDF()
  const totalPemasukan = transaksi.filter((t) => t.tipe === 'pemasukan').reduce((a, b) => a + Number(b.jumlah), 0)
  const totalPengeluaran = transaksi.filter((t) => t.tipe === 'pengeluaran').reduce((a, b) => a + Number(b.jumlah), 0)
  const totalEstimasiSeserahan = seserahanItems.reduce((a, b) => a + Number(b.harga_estimasi || 0), 0)
  const totalAktualSeserahan = seserahanItems.reduce((a, b) => a + Number(b.harga_aktual || 0), 0)

  doc.setFontSize(16)
  doc.text('Laporan Budget & Seserahan Pernikahan', 14, 18)

  doc.setFontSize(10)
  doc.text(`Target Budget: ${formatRupiah(targetBudget)}`, 14, 27)
  doc.text(`Total Pemasukan: ${formatRupiah(totalPemasukan)}`, 14, 33)
  doc.text(`Total Pengeluaran: ${formatRupiah(totalPengeluaran)}`, 14, 39)
  doc.text(`Sisa Budget: ${formatRupiah(totalPemasukan - totalPengeluaran)}`, 14, 45)
  doc.text(`Estimasi Seserahan: ${formatRupiah(totalEstimasiSeserahan)} | Aktual: ${formatRupiah(totalAktualSeserahan)}`, 14, 51)

  autoTable(doc, {
    startY: 58,
    head: [['Tanggal', 'Kategori', 'Deskripsi', 'Tipe', 'Jumlah']],
    body: transaksi.map((t) => [t.tanggal, t.kategori, t.deskripsi, t.tipe, formatRupiah(t.jumlah)]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [44, 59, 46] },
  })

  const afterTransaksiY = doc.lastAutoTable.finalY + 10
  doc.setFontSize(12)
  doc.text('Checklist Seserahan', 14, afterTransaksiY)

  autoTable(doc, {
    startY: afterTransaksiY + 4,
    head: [['Nama Item', 'Estimasi', 'Aktual', 'Status']],
    body: seserahanItems.map((i) => [i.nama_item, formatRupiah(i.harga_estimasi), i.harga_aktual ? formatRupiah(i.harga_aktual) : '-', i.status]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [184, 147, 90] },
  })

  doc.save('laporan-budget-nikah.pdf')
}
