# RuangHuni — Website Kontrakan

Versi desain baru dengan tema **tropical modern luxury**: hijau hutan, krem hangat, aksen emas, kartu properti yang lebih elegan, animasi saat scroll, dan tampilan responsif.

## Fitur pengunjung
- Daftar kontrakan berstatus tersedia, pencarian, filter harga dan fasilitas.
- Detail properti, galeri foto, fasilitas, harga, dan kontak WhatsApp.
- Menu **Pemilik** untuk melihat informasi dan menghubungi pemilik.
- Menu **Pembayaran** untuk melihat rekening dan QRIS yang diatur pemilik, termasuk tombol salin nomor rekening.
- Animasi reveal saat menggulir halaman, efek hover pada kartu, dan transisi halus.

## Fitur admin
- Halaman login terpisah di `admin.html` (bukan modal pada halaman utama).
- Dashboard admin untuk ringkasan, tambah/edit/hapus kontrakan, status tersedia/terisi, dan beberapa foto.
- Pengaturan profil pemilik, WhatsApp, rekening bank, dan unggah/ganti/hapus QRIS.

## File proyek
- `index.html` — halaman utama pengunjung.
- `admin.html` — halaman masuk khusus admin dan dashboard.
- `reset-password.html` — halaman untuk membuat password baru melalui tautan pemulihan Supabase.
- `style.css` — desain, responsif, dan animasi.
- `app.js` — koneksi Supabase dan fungsi website.
- `schema.sql` — struktur database dan policy Supabase.

## Menjalankan di VS Code
1. Ekstrak ZIP dan buka folder `kontrakan-estate` di VS Code.
2. Pasang ekstensi **Live Server** jika belum tersedia.
3. Klik kanan `index.html` → **Open with Live Server** untuk halaman pengunjung.
4. Halaman admin dapat dibuka melalui tombol **Area Admin** atau alamat `admin.html` pada server lokal yang sama.

## Koneksi Supabase
`app.js` sudah memuat Project URL dan Publishable Key yang terdapat di arsip proyek yang dikirim. Jika menggunakan project Supabase lain, ganti nilai `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di bagian paling atas `app.js`.

Gunakan **Publishable Key** di frontend. Jangan pernah memasukkan Secret Key atau `service_role` key ke file HTML/JavaScript.

Jika database belum dibuat, buka Supabase → SQL Editor, lalu jalankan isi `schema.sql`. Pastikan Storage memiliki bucket publik `kontrakan-images` dan `qris-images`.

## Catatan penting keamanan
Policy SQL awal mengizinkan semua akun Supabase yang berhasil login untuk mengubah data. Jangan mengaktifkan pendaftaran akun publik. Sebelum website dipakai secara publik/produksi, batasi policy tabel dan Storage ke akun admin tertentu (berdasarkan UID) agar akun login lain tidak dapat mengubah kontrakan, rekening, atau QRIS.

Informasi rekening dan QRIS yang dimasukkan admin akan terlihat oleh pengunjung. Isi hanya informasi pembayaran yang memang ingin dipublikasikan. Pengunjung sebaiknya mengonfirmasi detail pembayaran langsung kepada pemilik sebelum transfer.

## Hosting
Unggah folder proyek ke repository GitHub, lalu import repository tersebut ke Vercel sebagai static site (Framework Preset: Other). Database dan foto tetap menggunakan Supabase.


### Reset password admin
Atur Authentication → URL Configuration: Site URL sesuai alamat website; tambahkan alamat `.../reset-password.html` ke Redirect URLs. Pada Live Server port 5500, izinkan `http://127.0.0.1:5500/**` dan `http://localhost:5500/**`. Gunakan tombol “Lupa password?” pada halaman admin untuk mengirim tautan reset.
