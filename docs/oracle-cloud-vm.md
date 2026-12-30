# Oracle Cloud Always Free — deploy RuangAman

Panduan ini untuk opsi **B**: VM gratis Oracle Cloud + Docker + Caddy, dengan domain `.my.id`.

## 1. Daftar Oracle Cloud Free Tier

1. Buka https://www.oracle.com/cloud/free/
2. Daftar akun (kartu kredit kadang diminta untuk verifikasi; Always Free tidak tagih).
3. Pilih region terdekat (contoh: **Singapore** atau **Jakarta** kalau tersedia).

## 2. Buat VM (Compute instance)

Di menu **Compute → Instances → Create instance**:

- **Image:** Ubuntu 22.04 atau 24.04
- **Shape:** `VM.Standard.A1.Flex` (Ampere ARM, Always Free) — 1 OCPU / 6 GB RAM cukup
  - Kalau stok ARM penuh, pakai `VM.Standard.E2.1.Micro` (Always Free)
- **Add SSH key:** pilih *Generate a key pair* atau tempel public key dari `C:\Users\USER\.ssh\id_rsa.pub`
- **Boot volume:** default (50 GB)

Catat **Public IP address** VM.

## 3. Buka firewall Oracle

Oracle punya **dua** firewall: Security List (cloud) dan iptables (di VM).

Di **Networking → VCN → Security Lists → Default Security List**, tambahkan:

| Rule | Source | Destination Port |
|------|--------|------------------|
| Ingress | 0.0.0.0/0 | TCP 80 |
| Ingress | 0.0.0.0/0 | TCP 443 |

## 4. Masuk ke VM

```powershell
ssh -i C:\Users\USER\.ssh\id_rsa ubuntu@&lt;PUBLIC_IP&gt;
```

Di VM:

```bash
sudo -i
apt-get update && apt-get upgrade -y
apt-get install -y ca-certificates curl git
```

## 5. Pasang Docker

```bash
curl -fsSL https://get.docker.com | sh
systemctl enable docker
```

## 6. Ambil kode RuangAman

```bash
cd /opt
git clone https://github.com/allhnfff/-ruangaman.git
cd ruangaman
```

Kalau repo belum bisa diakses (privat), gunakan token atau tambahkan SSH deploy key.

## 7. Isi `.env`

```bash
cp .env.example .env
nano .env
```

Contoh:

```env
APP_ORIGIN=https://ruangaman.namamu.my.id
PORT=4318
DATA_DIR=/app/data
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
```

## 8. Arahkan domain `.my.id`

Di panel DNS domain (Cloudflare / penyedia domain):

| Type | Name | Value |
|------|------|-------|
| A | `ruangaman` | `<PUBLIC_IP>` |

Tunggu propagasi DNS (bisa beberapa menit sampai beberapa jam).

## 9. Ganti domain di `Caddyfile`

```bash
nano Caddyfile
```

Isi:

```
ruangaman.namamu.my.id {
    reverse_proxy app:4318 {
        header_up X-Real-IP {remote_host}
        flush_interval -1
    }
}
```

## 10. Jalankan

```bash
docker compose up -d --build
docker compose logs -f app
```

Tunggu sampai muncul:

```
Undangan pengelola, sekali pakai, berlaku 15 menit: ...
RuangAman · undangan https://ruangaman.namamu.my.id
```

Simpan kode undangan itu untuk masuk pertama kali sebagai Owner.

## 11. Google OAuth

Di Google Cloud Console, buat OAuth Client ID tipe **Web application**, lalu tambahkan:

- **Authorized redirect URI:** `https://ruangaman.namamu.my.id/auth/google/callback`
- **Authorized JavaScript origin:** `https://ruangaman.namamu.my.id`

Masukkan Client ID + Secret ke `.env` di VM, lalu restart:

```bash
docker compose restart app
```

## 12. Buka halaman Owner

1. Buka `https://ruangaman.namamu.my.id`
2. Klik **Masuk dengan akun** → **Masuk dengan Google**
3. Masukkan kode undangan Owner dari log
4. Di halaman Owner → **Undang peserta** untuk membuat kode bagi peserta baru

## 13. Uji

- Login dua akun Google (Owner + peserta)
- Kirim chat di Safe Talk
- Cek SSE: badge pill di Safe Talk berubah `Live`
- Uji DM dua akun dewasa

## Troubleshooting

| Masalah | Cek |
|---------|-----|
| `504` / tidak bisa dibuka | Security List port 80/443 sudah dibuka? `docker compose ps`? |
| HTTPS gagal | DNS A record sudah mengarah ke IP? `dig ruangaman.namamu.my.id` |
| Google redirect error | Redirect URI di Google harus persis sama dengan `APP_ORIGIN` + `/auth/google/callback` |
| Database hilang saat rebuild | Pastikan volume `ruangaman-data` ada: `docker volume ls` |
| VM ARM tidak tersedia | Ganti shape ke `VM.Standard.E2.1.Micro` (Always Free) |

## Backup database

```bash
docker run --rm -v ruangaman_ruangaman-data:/data -v $(pwd):/backup alpine \
  tar czf /backup/ruangaman-data-$(date +%F).tar.gz -C /data .
```

Lihat juga: [hosting-tanpa-vps.md](hosting-tanpa-vps.md), [hosting-checklist.md](hosting-checklist.md).