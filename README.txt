PRAKTISLIDE.PRESENTASI — PEMBARUAN

CARA MENJALANKAN
1. Ekstrak seluruh isi ZIP ke folder baru.
2. Buka index.html di browser modern (Chrome/Edge/Firefox).
3. Jangan memindahkan index.html keluar dari folder karena file CSS, JavaScript, font, dan banner saling terhubung.

YANG DIBUAT
- Beranda dengan banner, tombol Buat, riwayat proyek, menu titik tiga (hapus dengan konfirmasi, download, salin link).
- Editor: judul proyek, undo/redo, layar penuh, ekspor.
- Slide: tambah, hapus, pilih, drag untuk mengubah urutan.
- Background: pilihan warna, gradasi, unggah gambar.
- Ornamen: pilihan paket tata letak tetap (Empat Sudut, Bingkai Foto, Galeri Bawah, Diagonal, Sisi Kiri & Kanan, Kolase). Slot bertanda + muncul di canvas; slot tidak dapat dipindahkan atau diubah bentuknya. Ketuk slot untuk memilih gambar dari Unggahan Sebelumnya atau Upload Baru. Slot kosong hanya penanda editor dan otomatis tidak tampil saat presentasi/PDF/PPTX.
- Teks: ketik langsung di kanvas, pilihan font, bentuk, warna, ukuran; ukuran mengecil mengikuti panjang teks.
- Unggahan: gudang gambar otomatis untuk gambar yang diunggah saat mengedit; gambar dapat dipakai ulang dari slot ornamen. Tidak ada tombol unggah di halaman Unggahan; hapus melalui titik tiga.
- Ekspor: simpan saja (kembali ke beranda), PDF melalui jendela cetak, PPTX, link lihat-saja atau edit.

BATASAN YANG PERLU DIKETAHUI
- Penyimpanan masih lokal di browser perangkat. Belum ada login sungguhan, sinkronisasi antarperangkat, atau database online.
- Link berbagi membawa data proyek di URL; proyek dengan banyak foto dapat menghasilkan link sangat panjang. Mode "edit" memberi orang penerima data proyek yang dapat diedit pada salinan lokal, bukan kolaborasi real-time.
- Ekspor PPTX memuat PptxGenJS dari CDN sehingga membutuhkan internet. Jika offline, ekspor PPTX tidak akan berjalan.
- PDF dibuka di jendela baru; pilih "Save as PDF" pada dialog cetak.
- Sebelum mengganti website GitHub Pages, backup repositori dan uji ZIP ini di browser desktop serta ponsel.


PERBAIKAN BERDASARKAN FOTO ACUAN
- Banner beranda kini memakai seluruh gambar banner dengan rasio lebar 4:1, bukan dipotong dengan mode cover.
- Ikon Buat, navigasi bawah, titik tiga, dan tombol kembali memakai SVG agar tidak hilang karena font.
- Tombol titik tiga berada di pojok kanan atas setiap kartu proyek.
- Thumbnail riwayat dibuat dari slide pertama setiap proyek: latar slide, judul, isi, dan gambar pertama bila ada.
\nPembaruan editor: galeri pilihan dibuat 3 kolom dengan jarak, tombol unggah +, ikon SVG tab, thumbnail mini berisi background/teks/gambar, hapus slide di pojok thumbnail aktif, satu tombol tambah di ujung kanan, dan mode presentasi khusus kanvas dengan navigasi kiri/kanan.\n
PEMBARUAN PAKET ORNAMEN
- Paket layout dan posisi slot ditentukan sistem. Pengguna hanya mengisi slot, tidak menggeser atau mengubah bentuk paket.
- Ketuk slot untuk memilih gambar dari gudang atau mengunggah gambar baru satu per satu.
- Gambar baru otomatis disimpan ke Unggahan dan dapat dipakai ulang.
- Slot yang belum diisi tidak ditampilkan pada mode presentasi dan ekspor.


PEMBARUAN RASIO 16:9 DAN AUTO-FIT
- Area slide memakai basis koordinat logis 1280x720.
- Canvas, thumbnail, kartu preview, kartu pilihan, mode presentasi, dan halaman ekspor menggunakan rasio 16:9.
- Background yang dipilih dari galeri diterapkan ke slide aktif.
- Kotak teks melakukan auto-shrink agar konten tetap berada dalam bounding box.
- Ekspor PDF/PPTX memetakan layout teks, gambar, dan ornamen ke ukuran widescreen.
- Lihat PERBAIKAN.txt untuk rincian dan batas pengujian.
