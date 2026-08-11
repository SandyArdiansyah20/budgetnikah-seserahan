-- Jalankan script ini di Supabase Dashboard > SQL Editor
-- Catatan: script ini AMAN dijalankan ulang di project yang sudah ada tabel lama (pakai IF NOT EXISTS / ALTER).

-- ========== TABEL ==========

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  tanggal date not null,
  kategori text not null,
  deskripsi text not null,
  jumlah numeric not null,
  tipe text not null check (tipe in ('pemasukan', 'pengeluaran')),
  foto_url text,
  created_at timestamptz default now()
);

create table if not exists seserahan_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  nama_item text not null,
  harga_estimasi numeric default 0,
  harga_aktual numeric,
  status text not null default 'belum' check (status in ('belum', 'sudah')),
  foto_url text,
  created_at timestamptz default now()
);

create table if not exists budget_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  target_total numeric default 0,
  updated_at timestamptz default now()
);

-- Kalau tabel transactions/seserahan_items sudah ada dari sebelumnya (versi awal aplikasi),
-- tambahkan kolom baru yang belum ada:
alter table transactions add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table transactions add column if not exists foto_url text;
alter table seserahan_items add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table seserahan_items add column if not exists foto_url text;

-- ========== ROW LEVEL SECURITY ==========

alter table transactions enable row level security;
alter table seserahan_items enable row level security;
alter table budget_settings enable row level security;

drop policy if exists "Izinkan semua akses transactions" on transactions;
drop policy if exists "Izinkan semua akses seserahan_items" on seserahan_items;

create policy "User kelola transaksi miliknya" on transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "User kelola item seserahan miliknya" on seserahan_items
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "User kelola target budget miliknya" on budget_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ========== STORAGE (untuk upload foto bukti/referensi) ==========
-- Buat bucket 'bukti' lewat Dashboard > Storage > New Bucket (set Public = true),
-- atau jalankan ini:
insert into storage.buckets (id, name, public)
values ('bukti', 'bukti', true)
on conflict (id) do nothing;

drop policy if exists "User bisa upload foto" on storage.objects;
drop policy if exists "Semua bisa lihat foto" on storage.objects;

create policy "User bisa upload foto" on storage.objects
  for insert with check (bucket_id = 'bukti' and auth.role() = 'authenticated');

create policy "Semua bisa lihat foto" on storage.objects
  for select using (bucket_id = 'bukti');

create policy "User bisa hapus foto miliknya" on storage.objects
  for delete using (bucket_id = 'bukti' and auth.role() = 'authenticated');

-- ========== CATATAN BERBAGI DENGAN PASANGAN ==========
-- Data di-scope per akun (auth.uid()). Cara termudah berbagi dengan pasangan:
-- login pakai EMAIL & PASSWORD YANG SAMA di HP kamu berdua, supaya data yang
-- muncul selalu sama karena berasal dari akun (user_id) yang sama.
