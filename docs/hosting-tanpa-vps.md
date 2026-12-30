# Hosting tanpa VPS (domain .my.id)

RuangAman **tidak bisa** di GitHub Pages saja — butuh proses Node.js + database SQLite + koneksi real-time (SSE). Yang kamu butuhkan bukan “hosting file”, melainkan **mesin yang menjalankan server** terus-menerus (atau saat uji coba).

Domain `.my.id` kamu dipakai untuk **HTTPS + alamat yang mudah diingat**, setelah ada “jembatan” ke komputer/server yang menjalankan app.

## Pilih salah satu

| Opsi | Biaya | Cocok untuk |
|------|-------|-------------|
| **A. Cloudflare Tunnel + laptop/PC rumah** | Gratis | Pilot Tazkia 1–2 minggu, demo 5 Jan, PC nyala saat dipakai |
| **B. Oracle Cloud (Always Free VM)** | Gratis | Domain `.my.id` → IP tetap, mirip VPS tanpa bayar |
| **C. Render / Railway / Fly.io** | Gratis terbatas / berbayar kecil | Kalau tidak mau kelola VM; cek disk persisten + tidak sleep |
| **D. Minta subdomain ke IT Tazkia** | Tergantung sekolah | Paling rapi kalau ada server kampus |

---

## A. Gratis: domain .my.id + Cloudflare Tunnel + PC kamu

Cara ini: server jalan di laptop/PC kamu (`Mulai-Undangan.cmd` atau Docker), internet mengakses lewat tunnel HTTPS.

### 1. Domain ke Cloudflare (disarankan)

1. Daftar akun di [Cloudflare](https://dash.cloudflare.com) (gratis).
2. **Add site** → masukkan domain `namamu.my.id`.
3. Di panel penyedia domain `.my.id` (tempat kamu daftar), **ganti nameserver** ke yang Cloudflare berikan (biasanya 2–4 NS).
4. Tunggu DNS aktif (bisa beberapa jam).

### 2. Pasang `cloudflared` di Windows

- Unduh [cloudflared untuk Windows](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/).
- Login: `cloudflared tunnel login` (buka browser, pilih domain).

### 3. Buat tunnel

```powershell
cloudflared tunnel create ruangaman
cloudflared tunnel route dns ruangaman ruangaman.namamu.my.id
```

Ganti `ruangaman.namamu.my.id` dengan subdomain yang kamu mau.

Buat file `%USERPROFILE%\.cloudflared\config.yml` (contoh):

```yaml
tunnel: <TUNNEL_ID dari perintah create>
credentials-file: C:\Users\USER\.cloudflared\<TUNNEL_ID>.json

ingress:
  - hostname: ruangaman.namamu.my.id
    service: http://127.0.0.1:4318
  - service: http_status:404
```

### 4. Jalankan RuangAman (mode undangan, bukan --demo)

Di folder proyek, buat `.env` dari `.env.example`:

```env
APP_ORIGIN=https://ruangaman.namamu.my.id
PORT=4318
DATA_DIR=./data
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

Jalankan server persisten (bukan `npm run demo`):

```powershell
# atau double-click Mulai-Undangan.cmd setelah .env diisi
node server.mjs
```

Di terminal lain:

```powershell
cloudflared tunnel run ruangaman
```

### 5. Google OAuth

Di Google Cloud Console → OAuth client → **Authorized redirect URI**:

`https://ruangaman.namamu.my.id/auth/google/callback`

Harus **persis** sama dengan `APP_ORIGIN` + path itu.

### Kekurangan opsi A

- PC harus **nyala** dan internet stabil saat teman buka situs.
- Laptop tidur = situs mati.
- Untuk uji sore hari / presentasi: cukup; untuk 24/7: pilih B atau C.

---

## B. “VPS gratis”: Oracle Cloud Always Free

Panduan lengkap: [oracle-cloud-vm.md](oracle-cloud-vm.md) — daftar, buat VM ARM, buka port 80/443, pasang Docker, isi `.env`, arahkan DNS `.my.id`, jalankan `docker compose`.

Ringkas:

1. Daftar [Oracle Cloud Free Tier](https://www.oracle.com/cloud/free/).
2. Buat VM **Ampere ARM** (Ubuntu 22.04/24.04).
3. Buka port **80** dan **443** di Security List Oracle.
4. SSH ke VM → pasang Docker → clone repo → `.env` → ganti domain di `Caddyfile`.
5. DNS `.my.id`: record **A** ke IP publik VM.
6. `docker compose up -d --build`, ambil kode Owner dari log.

Ini paling mirip “punya VPS” tanpa bayar bulanan.

---

## C. Platform (Render / Railway)

Cari yang mendukung:

- **Docker** atau Node long-running process
- **Volume / disk persisten** (kalau tidak, database hilang tiap redeploy)
- **Tidak auto-sleep** (tier gratis sering tidur → chat terasa mati)

Deploy image dari `Dockerfile` proyek ini, set env sama seperti `.env`, lalu arahkan CNAME subdomain `.my.id` ke URL platform (jika mereka izinkan custom domain).

---

## Yang tidak perlu ditanya lagi ke teman (cukup ke kamu)

- Domain `.my.id` **sudah cukup** — tidak wajib beli VPS dulu.
- Mereka tetap perlu **Google OAuth** (siapa yang pegang akun Cloud Console) dan **siapa moderator** saat uji.

## Ringkas untuk deadline demo

1. **Cepat (hari ini):** Ops **A** — tunnel + PC nyala saat tes; bagikan link `https://ruangaman....my.id`.
2. **Lebih mantap (beberapa hari):** Ops **B** — VM gratis + Docker.

Lihat juga: [hosting-checklist.md](hosting-checklist.md), [pilot.md](pilot.md).