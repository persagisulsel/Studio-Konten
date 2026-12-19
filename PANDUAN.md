# Panduan pasang — Konten Medsos Persagi Sulsel

## A. Google Sheet + Apps Script (database)
1. Buat Google Sheet baru, beri nama "Database Medsos Persagi".
2. Menu Ekstensi > Apps Script. Hapus isi bawaan, tempel seluruh isi Code.gs.
3. Di bagian atas Code.gs ubah ADMIN_PASSWORD_AWAL (sandi admin pertama). Simpan.
4. Pilih fungsi setupAwal di menu atas, klik Jalankan, setujui izin (Sheet dan Drive). Tab users, caption, riwayat dan folder Drive terbentuk otomatis.
5. Deploy > Deployment baru > jenis Aplikasi web. Jalankan sebagai: Saya. Siapa yang punya akses: Siapa saja. Deploy, lalu salin URL yang berakhiran /exec.

## B. GitHub Pages (aplikasi)
1. Buat repositori baru di GitHub (publik), misalnya medsos-persagi.
2. Unggah semua isi folder aplikasi (index.html, style.css, app.js, config.js, sw.js, manifest.webmanifest, folder frames dan icons).
3. Buka config.js, tempel URL /exec dari langkah A5 pada API_URL. Simpan (commit).
4. Settings > Pages > Source: branch main, folder / (root). Tunggu 1–2 menit.
5. Buka alamat https://NAMA.github.io/medsos-persagi/ di ponsel, lalu menu browser > Tambahkan ke layar utama.

## C. Pemakaian
- Masuk sebagai admin, buka Kelola untuk menambah akun tim dan mengubah caption standar.
- Ubah sandi admin lewat menu Akun > Ganti sandi.
- Setelah mengubah file aplikasi, naikkan angka CACHE di sw.js (persagi-medsos-v2, dst.) agar ponsel memuat versi baru.
