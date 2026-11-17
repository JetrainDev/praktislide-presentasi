# Praktislide.Presentasi

Starter website editor presentasi berbasis HTML, CSS, JavaScript, dan Supabase.

## Menjalankan secara lokal
1. Ekstrak ZIP.
2. Buka folder ini di VS Code.
3. Jalankan dengan ekstensi **Live Server** (disarankan), atau hosting statis.
4. Tanpa konfigurasi Supabase, data disimpan di browser menggunakan `localStorage`.

## Menghubungkan Supabase
1. Buat project di https://supabase.com.
2. Buka **Authentication → Providers / Sign In** dan aktifkan **Anonymous Sign-Ins**.
3. Buka SQL Editor, jalankan seluruh isi `supabase.sql`.
4. Buka **Project Settings → API**.
5. Salin Project URL dan anon/public key ke `config.js`:
   ```js
   window.PRAKTISLIDE_CONFIG = {
     supabaseUrl: "https://PROJECT-REF.supabase.co",
     supabaseAnonKey: "YOUR_ANON_PUBLIC_KEY"
   };
   ```
6. Jangan pernah memasukkan `service_role` key ke kode frontend.

## Deploy ke GitHub Pages
1. Buat repository GitHub dan upload semua file.
2. Buka Settings → Pages.
3. Pilih Deploy from a branch, branch `main`, folder `/root`.
4. Simpan dan tunggu URL Pages muncul.

## Fitur starter
- Beranda Proyek, Unggahan, Akun, Pengaturan.
- Buat dan buka proyek, judul proyek, riwayat lokal/database.
- Editor 16:9, tambah/hapus/geser slide.
- Pilihan background warna dan gambar.
- Template ornamen dengan slot foto.
- Model teks judul/isi dan layout teks + gambar.
- Unggah gambar dari perangkat dan gunakan ulang dari Unggahan.
- Pratinjau, simpan, download PDF, salin link.
- Undo/redo dasar.

## Catatan penting
Ini adalah versi fondasi/MVP. Fitur kolaborasi real-time, pengaturan akun penuh, template desain yang lebih banyak, pengaturan tipografi detail, dan share publik lintas perangkat perlu tahap pengembangan lanjutan. Untuk mode lokal, salin link hanya menyalin alamat halaman; proyek tidak otomatis tersedia di perangkat lain. Untuk Supabase, aktifkan akses publik pada proyek ketika menggunakan fitur salin link dan buat halaman pembuka proyek berbasis parameter `?project=` sebagai penyempurnaan berikutnya.
