# Panduan uji terbatas

Gunakan percakapan dan pengajuan rekaan selama pengujian. Siapkan moderator manusia dan penanggung jawab perlindungan peserta sebelum menggunakan data nyata. Server menjalankan satu proses dan disiapkan untuk kelompok kecil.

## Uji lokal

**Demo** berjalan di `http://127.0.0.1:4317` dengan `npm run demo`. Data disimpan di memori. Jangan teruskan alamat ini melalui proxy atau tunnel. Peserta demo bebas memilih akun apa pun, termasuk Owner.

**Undangan** berjalan di `http://127.0.0.1:4318` dengan `npm start` atau `Mulai-Undangan.cmd`. Mode ini membuat `data/talk.sqlite`. Mulailah dengan direktori data baru. Versi ini belum menyertakan migrasi untuk database aplikasi Safe Talk lama.

1. Masuk dengan undangan Owner dari terminal server. Kode Owner berlaku 15 menit. Jaga kerahasiaan layar terminal dan log proses.
2. Buka dashboard Owner untuk membuat undangan peserta. Konfirmasikan keanggotaan, usia, dan persetujuan yang relevan di luar aplikasi. Owner harus memeriksa identitas dan izin praktik calon pendamping secara terpisah. Aplikasi hanya menyimpan peran yang diberikan.
3. Kirim kode sekali pakai secara pribadi kepada orang yang sudah diperiksa. Undangan peserta berlaku 24 jam. Sesi berlaku 12 jam.
4. Tanpa Google, masuk kembali memerlukan kode baru untuk akun yang sama. Periksa identitas penerima setiap kali mengganti kode. Kode pengganti memberi akses ke seluruh akun. Jika diperlukan, operator lokal dapat menerbitkan ulang undangan Owner yang belum tertaut ke Google dengan `node server.mjs --owner-code`.
5. Uji percakapan dengan dua profil browser. Uji pula pemisahan usia, pelaporan, penangguhan akses, serta pencabutan izin pengajuan.

## Google dan akses dari perangkat berbeda

Salin `.env.example` menjadi `.env` di server sendiri. Pilih alamat HTTPS yang dikendalikan tim dan isi `APP_ORIGIN` tanpa garis miring di akhir. Tentukan `DATA_DIR` di volume persisten yang hanya dapat dibaca operator.

Untuk mengaktifkan Google, buat OAuth client tipe web, kemudian isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET`. Daftarkan URI callback persis seperti `https://domain-anda.example/auth/google/callback` dengan mengganti domain sesuai `APP_ORIGIN`. Jalankan server dari direktori proyek.

```sh
node --env-file=.env server.mjs
```

- Periksa [panduan OpenID Connect Google](https://developers.google.com/identity/openid-connect/openid-connect) dan konfigurasi layar persetujuan. Uji akun Google sungguhan pada lingkungan terbatas. Pengujian otomatis menyimulasikan respons penyedia.
- Gunakan undangan pada login pertama. Peran ditetapkan melalui undangan. Login berikutnya memakai akun Google yang sama tanpa kode. Database menyimpan penanda turunan dari subjek Google. Aplikasi tidak meminta email atau nama profil.
- Gunakan [contoh Caddy](../Caddyfile.example) dengan nama domain yang sama. Proxy harus meneruskan SSE tanpa buffering dan menimpa header X-Real-IP. Node hanya mendengarkan pada loopback. Hindari pencatatan parameter callback pada semua lapisan.
- Uji HTTPS, restart, akses perangkat kedua, pemulihan akun, sesi kedaluwarsa, dan pencabutan akses. Gunakan satu proses aplikasi karena ruang game, notifikasi dan status login sementara berada dalam memori.
- Undangan, kredensial, basis data, materi klien yang belum mendapat izin publikasi, dan tangkapan layar peserta nyata harus tetap di luar Git.

## Kebijakan data aplikasi

| Data | Akses melalui antarmuka | Masa simpan |
| --- | --- | --- |
| Grup | Peserta dalam kelompok usia yang sama, dengan pengecualian blokir | 24 jam, 80 pesan terbaru per ruang ditampilkan |
| Pribadi | Dua orang dewasa yang setuju | 24 jam atau sampai diakhiri, diblokir, atau dijeda |
| Laporan | Owner melihat salinan pesan yang dilaporkan | Isi dihapus saat ditangani atau maksimal 7 hari |
| Tindakan moderasi | Owner | 30 hari |
| Mood dan catatan | Pengguna pemiliknya | 30 hari kalender WIB atau sampai dihapus |
| Pengajuan | Pemohon dan pendamping tujuan selama aktif | 30 hari atau sampai izin ditarik. Setelah selesai, akses pendamping berakhir |
| Identitas samaran, favorit dan blokir | Sesuai fitur | Tersimpan sampai dihapus. Penghapusan penuh akun belum tersedia di antarmuka |
| Permainan | Anggota ruang dengan kode dan kelompok usia yang sesuai | Pemain dikeluarkan setelah 90 detik tanpa aktivitas. Ruang hilang setelah kosong atau server berhenti |

Pembersihan berkala berlangsung ketika server berjalan dan saat server dimulai. Tetapkan kebijakan tersendiri untuk cadangan. Pesan tidak menggunakan enkripsi ujung ke ujung. Operator dengan akses ke database dapat membaca data. Batasi akses mesin dan lindungi penyimpanan serta cadangan.

## Sebelum melibatkan peserta

- Lakukan peninjauan privasi, keamanan, mekanisme persetujuan dan prosedur penghapusan akun bersama penanggung jawab institusi. Pastikan pengelola mengerti risiko penggunaan ulang undangan.
- Uji filter dengan moderator. Pemeriksaan pola bisa keliru dan tidak mengenali seluruh nama atau kontak. Sediakan jalur laporan dan jadwal penanganan yang jelas.
- Konfirmasikan pendamping, ruang lingkup layanan dan prosedur penanganan situasi mendesak. Find Help baru menguji permohonan administratif. Hindari informasi klinis atau identitas asli.
- Periksa semua tautan sumber serta izin penggunaan aset. Ganti surat contoh dan ilustrasi jika materi resmi sudah disetujui.
