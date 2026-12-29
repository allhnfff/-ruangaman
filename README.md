# RuangAman

Platform web berbahasa Indonesia untuk belajar tentang perundungan, bercerita dengan nama samaran, dan bermain bersama Moona. Tampilan mengikuti prototipe RuangAman 1:1, dengan backend yang sudah berfungsi.

![Beranda RuangAman: kanvas ekspresi dan Moona](docs/home.png)

## Coba demo

Gunakan Node.js 24 atau lebih baru. Aplikasi dapat berjalan langsung tanpa mengunduh paket npm.

```sh
npm run demo
```

Buka [127.0.0.1:4317](http://127.0.0.1:4317/). Di Windows, klik dua kali `Mulai-Demo.cmd` untuk membuka browser. Semua akun demo dipakai bersama dan datanya hilang saat server berhenti.

1. Di layar pembuka, klik **Masuk dengan akun**, pilih akun uji (mis. Awan Teduh), lalu klik **Masuk ke RuangAman**.
2. Buka **Safe Talk**, pilih ruang **Education**, dan kirim pesan.
3. Buka jendela privat atau profil browser lain, masuk sebagai Lili Senja, lalu balas pesan. Filter otomatis akan memblokir pesan berisi kontak atau data pribadi.
4. Buka **Moona Games** di kedua profil. Pilih **Buat ruang mabar** di Moona Garden dari profil pertama, lalu masuk dengan kode ruang dari profil kedua lewat **Gabung dengan kode**.
5. Masuk sebagai Pengelola (Owner) untuk melihat dashboard peserta dan mengubah enam surat tim.

## Fitur

| Fitur | Yang dapat dicoba |
| --- | --- |
| Beranda | Layar pembuka, kanvas menggambar, tujuh nilai (Peka, Tolak, Dengar, Suara, Lindungi, Lapor, Pulih), perkenalan Moona, statistik PISA, surat tim, FAQ. |
| Learn Hub | 15 materi: 6 video, 4 artikel, 3 poster, 2 jurnal. Pencarian, filter kategori, simpan materi. |
| Safe Talk | Lima ruang grup, obrolan real-time, moderasi otomatis (kontak, data pribadi, kata kasar), peringatan dan jeda, blokir dan laporan. |
| Moona Games | Lima dunia 3D: Moona Garden, Puzzle Together, Draw Together, Friendship Room, Moona World. Solo atau mabar hingga 8 pemain dengan kode ruang. Ditambah lima mini game 2D. |
| Find Help | Informasi orang tepercaya dan rencana dukungan profesional. |
| Dashboard Owner | Daftar peserta, jeda/pulihkan akses, undang peserta baru dengan kode, kelola enam surat tim. |
| Pemutar musik | Tema Moona bawaan, audio dari perangkat, atau tautan YouTube Music. |

Layar pembuka

![Layar pembuka RuangAman dengan Moona](docs/opening.png)

Safe Talk dengan dua akun

![Percakapan Safe Talk dua akun](docs/group.png)

Learn Hub

![Learn Hub dengan 15 materi](docs/learn.png)

Moona Games dan Moona Garden 3D

![Daftar dunia Moona Games](docs/games.png)

![Moona Garden 3D](docs/garden.png)

Find Help

![Halaman Find Help](docs/help.png)

[Lihat versi ponsel](docs/mobile.png)

> Portal v0.2.0 lama (termasuk Mood Tracker) masih tersedia di `/v2/` tetapi tidak lagi menjadi tampilan utama.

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
