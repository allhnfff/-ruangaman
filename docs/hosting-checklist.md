# Checklist go-live (uji Tazkia)

Gunakan sebelum membuka RuangAman ke peserta nyata di luar jaringan lokal.

## Yang harus disiapkan

1. **Domain + HTTPS** — `APP_ORIGIN` harus `https://...` (tanpa `/` di akhir). Tanpa VPS: lihat [hosting-tanpa-vps.md](hosting-tanpa-vps.md) (Cloudflare Tunnel + PC, atau VM gratis). Dengan VPS: `docker compose up -d --build`.
2. **Google OAuth** — Redirect URI: `https://<domain>/auth/google/callback`
3. **Kode owner** — Ambil dari log server (`Undangan pengelola`), lalu buat undangan peserta dari halaman Owner.
4. **Moderator manusia** — Filter otomatis tidak menggantikan pengawasan orang dewasa.
5. **Maskot resmi** — Ganti `public/assets/moona.webp` (dan `public/moona.webp` jika dipakai) dengan aset dari tim desain.

## Setelah deploy

- [ ] Login Google dari 2 akun berbeda
- [ ] Chat grup antar akun (SSE / badge Live)
- [ ] Undangan remaja: DM tab terkunci
- [ ] Dua akun dewasa: ajukan DM → terima → kirim pesan
- [ ] Find Help: formulir tanpa data klinis nyata saat uji
- [ ] Backup volume `ruangaman-data` terjadwal

## Belum scope 5 Jan (opsional lanjut)

- Visual game setara Roblox (iterasi terpisah per dunia)
- Integrasi psikolog produksi + persetujuan hukum
- Mood Tracker di UI utama (masih di `/v2/`)