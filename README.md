# Budget & Seserahan Nikah

Aplikasi React untuk mengatur budget pernikahan dan checklist seserahan, tersambung ke Supabase.

## Fitur
- **Login & Berbagi dengan Pasangan** — data tersimpan per akun; login pakai email & password yang sama di HP masing-masing supaya datanya sama.
- **Budget** — catat pemasukan & pengeluaran per kategori, target budget total dengan progress bar, upload foto struk, edit/hapus transaksi.
- **Seserahan** — checklist item dengan estimasi vs harga aktual, upload foto referensi, edit/hapus item.
- **Laporan** — grafik pengeluaran per kategori (pie chart), grafik estimasi vs aktual seserahan (bar chart), export ke CSV dan PDF.

## Cara Menjalankan

### 1. Setup Supabase
1. Buat project baru di [supabase.com](https://supabase.com) (atau pakai yang sudah ada dari versi sebelumnya).
2. Buka **SQL Editor**, copy-paste seluruh isi file `supabase-schema.sql`, lalu Run. Script ini aman dijalankan ulang meski tabel lama sudah ada — ia akan menambahkan kolom & tabel baru yang belum ada (target budget, foto, auth).
3. Buka **Authentication > Providers**, pastikan **Email** provider aktif (biasanya sudah aktif secara default).
   - Kalau tidak mau ribet verifikasi email saat testing, matikan "Confirm email" di **Authentication > Settings**.
4. Buka **Settings > API**, catat `Project URL` dan `anon public` key.

### 2. Setup Environment Variable
```
cp .env.example .env
```
Isi `.env`:
```
VITE_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=isi-anon-key-kamu
```

### 3. Install & Jalankan
```
npm install
npm run dev
```
Buka `http://localhost:5173`, lalu daftar akun baru (Daftar Akun Baru) untuk mulai pakai.

## Berbagi dengan Pasangan
Aplikasi ini pakai satu akun per pasangan (bukan sistem invite terpisah). Supaya kamu dan pasangan melihat data yang sama:
1. Daftar satu akun (misal pakai email kamu).
2. Bagikan email & password itu ke pasangan.
3. Pasangan login pakai email & password yang sama di HP-nya — otomatis melihat data yang sama karena tersimpan di akun yang sama.

## Struktur Project
```
src/
  components/
    Login.jsx                # Form login/daftar akun
    BudgetTracker.jsx         # Tab budget: target, transaksi, edit, foto
    SeserahanChecklist.jsx    # Tab seserahan: checklist, edit, foto
    Laporan.jsx                # Tab laporan: grafik + export CSV/PDF
  contexts/
    AuthContext.jsx           # State login & fungsi signIn/signUp/signOut
  lib/
    supabaseClient.js         # Koneksi ke Supabase
    uploadFoto.js              # Helper upload foto ke Supabase Storage
    exportLaporan.js           # Helper export CSV & PDF
  App.jsx                     # Layout utama + tab navigation + auth gate
  index.css                   # Tailwind + design tokens (warna, font)
```

## Deploy
Bisa di-deploy gratis ke [Vercel](https://vercel.com) atau [Netlify](https://netlify.com) — hubungkan ke repo GitHub, lalu isi environment variable yang sama seperti di `.env` pada dashboard mereka.
