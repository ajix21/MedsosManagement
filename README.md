# Buzz — Social Media Manager

Web app untuk mengelola posting media sosial (Facebook, X, Instagram, TikTok) via Buffer.com API.

---

## Prasyarat

| Tool | Versi |
|------|-------|
| Node.js | 20+ |
| MySQL | 8.0+ |
| npm | 9+ |
| Docker & Docker Compose | (production saja) |

---

## Instalasi & Testing di Windows (Development)

### 1. Install Dependencies

```powershell
cd buzz
npm install
```

### 2. Buat File `.env`

Buat file `.env` di root project (`buzz\.env`):

```env
# Database — sesuaikan dengan MySQL kamu
DATABASE_URL="mysql://root:password@localhost:3306/buffer_manager"

# NextAuth — generate random string minimal 32 karakter
NEXTAUTH_SECRET="isi-random-string-minimal-32-karakter-di-sini"
NEXTAUTH_URL="http://localhost:3000"

# Enkripsi API key Buffer — HARUS 64 karakter hex (32 bytes)
ENCRYPT_KEY="isi-64-karakter-hex-di-sini"
```

**Generate nilai secret di PowerShell:**

```powershell
# NEXTAUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# ENCRYPT_KEY (harus tepat 64 karakter hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3. Buat Database MySQL

```sql
CREATE DATABASE buffer_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Jalankan Migrasi & Seed

```powershell
# Push schema ke database
npx prisma db push

# Generate Prisma client
npx prisma generate

# Seed admin user awal
npm run seed
```

Output seed: `Seed selesai: admin@example.com / admin123`

### 5. Jalankan Dev Server

```powershell
npm run dev
```

Buka `http://localhost:3000`

### 6. Login Pertama

- **Email:** `admin@example.com`
- **Password:** `admin123`

> Ganti password segera di Settings → Profile setelah login.

---

## Alur Penggunaan

1. **Settings → Buffer Accounts** — tambah akun Buffer dengan API key dari [buffer.com](https://buffer.com)
2. **Sync Channels** — klik tombol Sync untuk menarik daftar channel (Facebook page, Twitter, dll)
3. **Composer** — buat post baru, pilih channel, jadwalkan atau kirim sekarang
4. **Queue** — lihat semua post terjadwal, bisa hapus/reschedule
5. **Drafts** — lihat draft yang belum dipublish
6. **History** — riwayat post yang sudah terkirim
7. **Analytics** — klik Sync untuk tarik data analitik dari Buffer (auto-sync setiap 6 jam)
8. **Bulk Upload** — upload CSV untuk posting massal (format: `content,scheduled_at,channel_ids`)

---

## Production di Docker (Home Server)

### 1. Copy Project ke Server

```bash
scp -r buzz/ user@ip-server:~/
```

### 2. Buat Database di MySQL yang Ada

```sql
CREATE DATABASE buffer_manager CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Cek Nama Docker Network MySQL

```bash
docker network ls
# Cari network yang dipakai container MySQL

docker inspect nama-container-mysql | grep -A5 Networks
```

### 4. Edit `docker-compose.yml`

Ganti semua placeholder nilai:

```yaml
services:
  buzz:
    environment:
      DATABASE_URL: "mysql://root:PASSWORD_MYSQL@nama-container-mysql:3306/buffer_manager"
      NEXTAUTH_SECRET: "random-string-minimal-32-karakter"
      NEXTAUTH_URL: "http://IP_SERVER:3100"
      ENCRYPT_KEY: "64-karakter-hex"
    networks:
      - nama-network-docker-mysql

  migrate:
    environment:
      DATABASE_URL: "mysql://root:PASSWORD_MYSQL@nama-container-mysql:3306/buffer_manager"
    networks:
      - nama-network-docker-mysql

networks:
  nama-network-docker-mysql:
    external: true
```

> **Penting:** Nama host di `DATABASE_URL` harus nama container MySQL (bukan `localhost`), karena keduanya berada dalam Docker network yang sama.

### 5. Generate Secret Values

```bash
# Di server atau PC lokal
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # NEXTAUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"      # ENCRYPT_KEY
```

### 6. Build dan Jalankan

```bash
cd buzz
docker compose up -d --build
```

### 7. Verifikasi

```bash
# Status container
docker compose ps

# Logs real-time
docker compose logs -f buzz

# Buka di browser
http://IP_SERVER:3100
```

### 8. Seed Admin (Pertama Kali)

```bash
# Dari mesin yang bisa akses DB production
DATABASE_URL="mysql://root:PASSWORD@IP_SERVER:3306/buffer_manager" npm run seed
```

---

## Update / Redeploy

```bash
# Pull kode terbaru lalu rebuild
docker compose down
docker compose up -d --build
```

---

## Struktur Folder

```
buzz/
├── prisma/
│   ├── schema.prisma       # Schema database (8 model)
│   └── seed.ts             # Seed admin user
├── src/
│   ├── app/
│   │   ├── (auth)/login/   # Halaman login
│   │   ├── (dashboard)/    # Semua halaman utama
│   │   └── api/            # API routes
│   ├── components/         # Komponen UI reusable
│   ├── lib/
│   │   ├── buffer-client.ts  # Integrasi Buffer GraphQL API
│   │   ├── cron.ts           # Analytics sync otomatis setiap 6 jam
│   │   ├── encrypt.ts        # Enkripsi AES-256-CBC untuk API key
│   │   └── prisma.ts         # Prisma client singleton
│   ├── auth.ts             # NextAuth.js config (Node.js — Prisma)
│   └── auth.config.ts      # NextAuth.js config (Edge — tanpa Prisma)
├── uploads/                # File media yang diupload (auto-created)
├── Dockerfile
├── docker-compose.yml
└── .env                    # Jangan di-commit ke git!
```

---

## Environment Variables

| Variable | Wajib | Keterangan |
|----------|-------|------------|
| `DATABASE_URL` | ✅ | MySQL connection string |
| `NEXTAUTH_SECRET` | ✅ | Secret JWT, min 32 karakter |
| `NEXTAUTH_URL` | ✅ | URL lengkap app termasuk port |
| `ENCRYPT_KEY` | ✅ | Tepat 64 karakter hex (32 bytes) |

---

## Perintah Berguna

```powershell
# Development
npm run dev              # Dev server (localhost:3000)
npm run build            # Build production
npm test                 # Unit tests

# Database
npx prisma db push       # Apply schema tanpa migration history
npx prisma generate      # Regenerate Prisma client
npx prisma studio        # GUI database browser
npm run seed             # Seed admin: admin@example.com / admin123

# Docker
docker compose up -d --build   # Build & jalankan
docker compose down            # Stop
docker compose logs -f buzz    # Logs real-time
```

---

## Troubleshooting

**Login gagal atau redirect loop**
- Pastikan `NEXTAUTH_SECRET` terisi dan `NEXTAUTH_URL` sesuai URL yang diakses di browser

**`ENCRYPT_KEY` error saat tambah Buffer account**
- Key harus tepat 64 karakter hex. Generate ulang dengan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

**Buffer API error / Unauthorized**
- Pastikan API key Buffer valid. Cek di buffer.com → Settings → API
- Rate limit: 100 request / 15 menit

**Upload file gagal**
- Batas ukuran: gambar max 15MB, video max 100MB, max 4 file per post
- Docker: pastikan volume `./uploads:/app/uploads` terpasang

**Docker: cannot connect to MySQL**
- Nama host di `DATABASE_URL` harus nama container MySQL, bukan `localhost`
- Pastikan network di `docker-compose.yml` sama dengan network container MySQL
