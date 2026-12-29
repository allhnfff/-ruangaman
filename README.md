# RuangAman

Platform web berbahasa Indonesia untuk belajar tentang perundungan, bercerita dengan nama samaran, serta mengenali perasaan sehari-hari. **Prototipe fungsional** untuk demonstrasi dengan data rekaan. Pendampingan profesional masih berupa simulasi.

![Beranda RuangAman dengan ilustrasi kelinci memeluk bintang](docs/home.png)

## Coba demo

Gunakan Node.js 24 atau lebih baru. Aplikasi dapat berjalan langsung tanpa mengunduh paket npm.

```sh
npm run demo
```

Buka [127.0.0.1:4317](http://127.0.0.1:4317/). Di Windows, klik dua kali `Mulai-Demo.cmd` untuk membuka browser. Semua akun demo dipakai bersama dan datanya hilang saat server berhenti.

1. Pilih **Safe Talk**, masuk sebagai Awan Teduh dan kirim pesan di Education.
2. Buka jendela privat atau profil browser lain. Masuk sebagai Lili Senja dan balas pesan. Gunakan menu di samping pesan untuk menguji permintaan obrolan pribadi, laporan atau blokir.
3. Buka **Moona Games** pada kedua profil. Pilih **Buat ruang** di Moona Garden. Masuk dari profil kedua melalui **Gabung** pada peta yang sama, lalu masukkan kode ruang. Ketuk pot dua kali untuk menanam lalu menyiram.
4. Dari **Find Help**, pilih Pendamping Uji. Periksa pengajuan dengan akun Psikiater di profil lain. Tarik izin dari akun pengaju dan lihat permohonan hilang dari dashboard pendamping.

## Enam ruang

| Fitur | Yang dapat dicoba |
| --- | --- |
| Safe Talk | Lima grup, obrolan pribadi atas persetujuan dua peserta dewasa, moderasi berbasis aturan, jeda otomatis, blokir dan laporan. |
| Learn Hub | Pencarian dan favorit untuk 6 video, 4 artikel, 3 poster dan 2 jurnal. Tautan sumber dibuka di tab baru. |
| Moona Games | Moona Garden, Puzzle Together, Draw Together, Friendship Room, serta Moona World. Setiap peta mendukung solo dan grup hingga 8 pemain. |
| Mood Tracker | Satu catatan per hari menurut WIB, pembaruan, riwayat 30 hari dan penghapusan. |
| Find Help | Simulasi pengajuan, persetujuan, jawaban administratif, pencabutan izin dan penutupan. |
| Dashboard | User mengelola aktivitas sendiri. Owner mengelola undangan, akses, laporan dan surat publik. Psikiater hanya melihat pengajuan aktif yang ditujukan kepadanya. |

Beranda menyediakan ruang gambar dan tulisan dengan ekspor PNG, enam surat contoh yang dapat diganti oleh Owner, serta pemutar audio lokal. Gambar, tulisan dan audio tetap di perangkat. Ilustrasi pengganti dibuat untuk demo. Jika gambar resmi sudah tersedia dan penggunaannya diizinkan, simpan di `public/moona.webp` lalu mulai ulang server. Aset ini diabaikan Git secara default.

![Percakapan rekaan di Safe Talk](docs/group.png)

![Moona Garden dengan karakter dan bunga tiga dimensi](docs/garden.png)

[Lihat versi ponsel](docs/mobile.png) · [Lihat Mood Tracker](docs/mood.png)

## Arsitektur

- `server.mjs` melayani berkas publik, autentikasi, sesi cookie dan API pada origin yang sama. Server-Sent Events memberi tahu browser saat percakapan berubah.
- `store.mjs` dan `care.mjs` mengatur izin dan penyimpanan SQLite. `moderation.mjs` memeriksa teks sebelum pesan disimpan.
- `public/app-proto.js` adalah skrip prototipe asli yang menjalankan tampilan 1:1. `public/live.js` menyambungkannya ke backend (akun, Safe Talk, game 3D, surat tim, owner). `public/app.js` + `public/portal.js` adalah portal v0.2.0 yang diarsipkan di `/v2/`.
- `games.mjs` memeriksa keanggotaan, posisi dan interaksi. Klien bertukar status dengan server sekitar setiap 220 milidetik saat bermain bersama. Ruang permainan disimpan di memori satu proses.
- `public/scene.js` merender geometri orisinal dengan Three.js dan WebGL. Gunakan ketuk, WASD, tombol panah, atau daftar objek yang juga tersedia tanpa WebGL.

## Hosting HTTPS dan login Google

Aplikasi ini butuh hosting yang menjalankan Node.js dan penyimpanan persisten (SQLite). GitHub Pages tidak cukup. Opsi termudah: VPS kecil dengan Docker + Caddy.

1. Salin `.env.example` menjadi `.env` lalu isi:
   - `APP_ORIGIN=https://domain-anda.example` (tanpa garis miring di akhir)
   - `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` dari Google Cloud Console
   - `DATA_DIR=/app/data` (volume persisten)
2. Ganti domain contoh di `Caddyfile` dengan domain Anda (Caddy mengurus sertifikat HTTPS otomatis).
3. Jalankan `docker compose up -d --build`.
4. Di Google Cloud Console, buat OAuth Client ID tipe **Web application**, lalu tambahkan **Authorized redirect URI** persis sama dengan `https://domain-anda.example/auth/google/callback`.
5. Buka domain tersebut, masuk sebagai Owner memakai kode undangan yang tercetak di log container:
   `docker compose logs app | grep "Undangan pengelola"`
6. Di halaman Owner, klik **Undang peserta** untuk membuat kode bagi peserta baru. Kode peserta berlaku 24 jam, sekali pakai. Pada login Google pertama, peserta memasukkan kode undangan; login berikutnya cukup memilih akun Google tanpa kode.

Catatan keamanan:
- Jangan pernah commit `.env`, kode undangan, database `data/`, atau tangkapan layar peserta nyata.
- Moderation otomatis tetap berbasis pola teks. Sediakan moderator manusia sebelum peserta nyata memakai fitur chat.
- Ruang game dan notifikasi real-time disimpan di memori satu proses; jalankan satu instance aplikasi.

## Menyiapkan uji undangan

Lihat [panduan operator](docs/pilot.md) untuk mode persisten, konfigurasi Google, batas akses dan persiapan sebelum melibatkan peserta. Hosting harus dapat menjalankan Node.js dengan penyimpanan persisten. GitHub Pages saja tidak menjalankan server atau SQLite aplikasi ini.

## Pengujian

```sh
npm test
```

Pengujian server meliputi otorisasi peran, pembatasan usia, moderasi, retensi, penarikan persetujuan, kemajuan permainan, SQLite dan alur Google dengan respons simulasi. Untuk pengujian antarmuka, siapkan Python dengan Playwright dan Chromium.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python tests/portal.py
```

Pengujian antarmuka menggunakan server lokal sementara dan profil browser terpisah. Tangkapan layar pengujian tersimpan di `artifacts/` yang diabaikan Git.

## Atribusi

Konsep produk dan palet visual mengacu pada prototipe tim RuangAman. Materi Learn Hub ditautkan ke sumber masing-masing. Dua modul distribusi [Three.js](https://github.com/mrdoob/three.js) di `public/vendor/` menggunakan [lisensi MIT](public/vendor/THREE-LICENSE).
