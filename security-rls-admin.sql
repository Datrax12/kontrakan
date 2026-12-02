-- RUANGHUNI: Batasi hak ubah/hapus data hanya untuk akun Admin.
-- WAJIB dijalankan di Supabase > SQL Editor sebelum website dipakai publik,
-- karena pengunjung kini dapat mendaftar akun penyewa di halaman beranda.
--
-- Langkah 1: Ganti 'admin@email.com' dengan email admin Anda, lalu jalankan:
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'admin@email.com';

-- Langkah 2: Perbarui RLS policy agar hanya role 'admin' (dari app_metadata) yang bisa menulis data.
-- Catatan: public.kontrakan, public.pengaturan_pemilik, dan public.metode_pembayaran tetap dapat dibaca publik.

-- Tabel public.kontrakan
drop policy if exists "Authenticated can insert properties" on public.kontrakan;
create policy "Admin can insert properties" on public.kontrakan
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Authenticated can update properties" on public.kontrakan;
create policy "Admin can update properties" on public.kontrakan
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Authenticated can delete properties" on public.kontrakan;
create policy "Admin can delete properties" on public.kontrakan
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Tabel public.pengaturan_pemilik
drop policy if exists "Authenticated can insert owner settings" on public.pengaturan_pemilik;
create policy "Admin can insert owner settings" on public.pengaturan_pemilik
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Authenticated can update owner settings" on public.pengaturan_pemilik;
create policy "Admin can update owner settings" on public.pengaturan_pemilik
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Tabel public.metode_pembayaran
drop policy if exists "Authenticated can insert payment methods" on public.metode_pembayaran;
create policy "Admin can insert payment methods" on public.metode_pembayaran
  for insert to authenticated
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Authenticated can update payment methods" on public.metode_pembayaran;
create policy "Admin can update payment methods" on public.metode_pembayaran
  for update to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin')
  with check (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Authenticated can delete payment methods" on public.metode_pembayaran;
create policy "Admin can delete payment methods" on public.metode_pembayaran
  for delete to authenticated
  using (((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin');

-- Storage bucket kontrakan-images & qris-images
drop policy if exists "Authenticated can upload rental images" on storage.objects;
create policy "Admin can upload rental images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('kontrakan-images','qris-images')
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Authenticated can update rental images" on storage.objects;
create policy "Admin can update rental images" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('kontrakan-images','qris-images')
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id in ('kontrakan-images','qris-images')
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Authenticated can delete rental images" on storage.objects;
create policy "Admin can delete rental images" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('kontrakan-images','qris-images')
    and ((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin'
  );
