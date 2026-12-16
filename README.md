# Medicine & Mood Tracker

Aplikasi web (PWA) untuk pengingat minum obat (nama obat, dosis, jam) dan jurnal mood harian
dengan laporan untuk dokter. Tanpa server & tanpa akun: semua data disimpan di perangkat (localStorage).

## Fitur
- **Obat**: saran nama otomatis dari daftar obat Indonesia (generik & merek, lihat `obat-data.js`), banyak obat, banyak jam per hari, pilih hari tertentu, catatan.
- **Pesan semangat**: kartu "Pesan untukmu" menyesuaikan mood terakhir (rendah, stabil, tinggi) dan runtutan hari patuh minum obat; mood rendah menampilkan info bantuan darurat. Bisa dimatikan di Setelan. Teks di `pesan.js`.
- **Hari Ini**: daftar dosis dengan "Sudah minum" / "Lewati", progres harian.
- **Pengingat**: layar alarm + suara/getar + notifikasi sistem, diulang tiap 5–30 menit sampai dicatat.
  Pengingat jurnal pada jam yang dipilih bila belum diisi.
- **Jurnal**: mood skala 1–7 (4 = stabil; rendah = depresi, tinggi = hipomanik/manik), jam tidur, energi, fokus,
  iritabilitas, cemas, peristiwa, efek samping, catatan untuk dokter.
- **Laporan**: kepatuhan per obat, grafik mood, tabel catatan; cetak/PDF, salin teks, ekspor CSV.
- **Ekspor kalender (.ics)**: alarm harian di Google/Apple Calendar yang tetap berbunyi saat aplikasi tertutup.
- **Cadangan/pulihkan** data (.json).

## Menjalankan
Situs statis. Layani dengan server apa saja (butuh HTTPS atau `localhost` agar notifikasi & PWA aktif):

```bash
python3 -m http.server 8000   # lalu buka http://localhost:8000
```

Bisa di-host di GitHub Pages / Netlify / Cloudflare Pages.

## Catatan penting
- Pengingat web hanya berbunyi saat browser/aplikasi masih berjalan. Untuk alarm yang andal, pasang sebagai
  aplikasi di HP **dan** impor file `.ics` ke kalender HP.
- Aplikasi ini alat bantu pencatatan, bukan alat diagnosis/saran medis.

## Aplikasi Android (APK)

Kode web dibungkus dengan [Capacitor](https://capacitorjs.com). Di Android, pengingat memakai **alarm native**
(notifikasi lokal terjadwal 14 hari ke depan, tetap berbunyi walau aplikasi ditutup atau HP direstart) dengan
tombol aksi "Sudah minum". Ekspor (CSV/.ics/cadangan) dibagikan lewat menu Bagikan Android.

**Dapatkan APK tanpa memasang apa pun:** buka tab *Actions* di GitHub -> workflow *Build Android APK* -> run terbaru ->
unduh artifact `medicine-mood-tracker-debug-apk` (zip berisi `app-debug.apk`) -> pasang di HP
(izinkan "Instal dari sumber tidak dikenal").

**Build lokal** (butuh Node 22, JDK 21, Android SDK):

```bash
npm ci
npm run apk        # hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

Setelah memasang: izinkan notifikasi dan alarm tepat waktu (muncul di Setelan aplikasi) dan set baterai aplikasi
ke *Tidak dibatasi*. Untuk rilis Google Play, buat keystore sendiri dan build `bundleRelease` (APK debug
ditandatangani kunci debug dan hanya untuk pemakaian pribadi).
