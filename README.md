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
- `public/app.js` menangani akun dan Safe Talk. `public/portal.js` mengelola navigasi, konten dan formulir tanpa kerangka kerja frontend.
- `games.mjs` memeriksa keanggotaan, posisi dan interaksi. Klien bertukar status dengan server sekitar setiap 220 milidetik saat bermain bersama. Ruang permainan disimpan di memori satu proses.
- `public/scene.js` merender geometri orisinal dengan Three.js dan WebGL. Gunakan ketuk, WASD, tombol panah, atau daftar objek yang juga tersedia tanpa WebGL.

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
