# KANOT.KNA.153

**Aplikasi web digitalisasi kantor Notaris & PPAT.** Mengganti pencatatan manual dan Excel dengan satu sistem terpusat yang cepat, rapi, aman, dan dapat dipantau dari mana saja lewat browser.

![Next.js](https://img.shields.io/badge/Next.js-16-black) ![React](https://img.shields.io/badge/React-19-black) ![Express](https://img.shields.io/badge/Express-5-black) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-black)

---

## Daftar Isi

1. [Latar Belakang dan Tujuan](#latar-belakang-dan-tujuan)
2. [Fitur](#fitur)
3. [Teknologi dan Framework](#teknologi-dan-framework)
4. [Arsitektur](#arsitektur)
5. [Keamanan](#keamanan)
6. [Yang Perlu Di-install](#yang-perlu-di-install)
7. [Konfigurasi `.env`](#konfigurasi-env)
8. [Cara Menjalankan](#cara-menjalankan)
9. [Demonstrasi Penggunaan](#demonstrasi-penggunaan)
10. [Struktur Proyek](#struktur-proyek)
11. [Referensi API](#referensi-api)
12. [Peran dan Hak Akses](#peran-dan-hak-akses)
13. [Backup dan Pemulihan](#backup-dan-pemulihan)
14. [Deployment ke Server](#deployment-ke-server)
15. [Troubleshooting](#troubleshooting)

---

## Latar Belakang dan Tujuan

Pekerjaan kantor Notaris sarat administrasi: buku tamu klien, reportorium akta, daftar wasiat, legalisasi dan waarmerking, registrasi PT/CV/Yayasan, klapper (indeks abjad), hingga laporan bulanan. Di banyak kantor semua itu masih dicatat di buku fisik atau lembar Excel yang terpisah-pisah. Akibatnya:

- pencarian data lama lambat dan rawan salah,
- nomor akta harus dihitung manual setiap bulan,
- laporan bulanan disusun ulang secara manual,
- data tidak dapat dipantau saat Notaris tidak berada di kantor,
- data pribadi klien (NIK, alamat, telepon) tersimpan tanpa perlindungan yang layak.

**KANOT** dibuat untuk menyelesaikan hal itu. Karena berbasis website, aplikasi ini:

- **Cepat**: nomor otomatis per bulan, pencarian instan, dan laporan PDF/Excel sekali klik.
- **Efisien**: tidak perlu lagi Excel atau alat tradisional; klapper terisi otomatis dari buku induknya.
- **Dapat dipantau jarak jauh**: cukup buka browser. Notaris bisa melihat dashboard, progres berkas, dan aktivitas tim dari mana saja.
- **Aman**: karena menyimpan data pribadi yang sangat krusial, keamanan menjadi bagian inti sistem. Lihat [Keamanan](#keamanan).

---

## Fitur

| Modul | Kegunaan |
|---|---|
| **Dashboard** | Ringkasan klien, berkas aktif, aktivitas terbaru, grafik 12 bulan, tim online. Total klien dapat dilihat per bulan pilihan. |
| **Buku Tamu Klien** | Registrasi kunjungan, jam masuk/keluar, status, data identitas (tempat/tanggal lahir, pekerjaan). NIK, telepon, dan alamat dienkripsi. |
| **Progres Pekerjaan** | Pantau berkas klien, checklist persyaratan otomatis dari templat, riwayat berkas masuk (tanggal dan jam), penanda terlambat. |
| **Reportorium** | Buku Akta, Wasiat, Protes, Surat Dibukukan (Waarmerking), Surat Disahkan (Legalisasi), Copie Collationnee. |
| **Registrasi** | Buku PT, CV, Yayasan, Adopsi Anak, Hibah. |
| **Klapper** | Indeks abjad Akta dan Legalisasi, terisi otomatis. |
| **Daftar Surat** | Surat masuk dan surat keluar kantor. |
| **Tim Kolaborasi** | Notaris menambah staf, mereset kata sandi, dan menonaktifkan akun. |
| **Profil** | Setiap pengguna dapat mengubah nama, username, dan kata sandi sendiri. |
| **Laporan** | Ekspor **PDF** dan **Excel** untuk setiap buku, serta **verifikasi (penguncian) periode** bulanan. |
| **Riwayat Aktivitas** | Jejak audit siapa melakukan apa dan kapan. |

Kemampuan yang menghemat waktu:

- **Nomor otomatis per bulan.** Kolom nomor dikosongkan saja; sistem mengisi urutan berikutnya dan kembali ke 1 setiap berganti bulan.
- **NIHIL bulanan.** Bulan tanpa data bisa ditandai NIHIL. Sistem menolak jika bulan itu sudah berisi data, dan membatalkan NIHIL otomatis bila data kemudian diisi.
- **Templat persyaratan.** Pilih jenis layanan dan checklist persyaratan terisi sendiri.
- **Pencarian, filter bulan/tahun, dan pilihan jumlah baris** (10/25/50/100) di setiap tabel.

---

## Teknologi dan Framework

### Frontend

| Teknologi | Versi | Peran |
|---|---|---|
| **Next.js** (App Router) | 16.4.5 | Framework React: rendering halaman, routing, dan lapisan proxy ke API |
| **React** | 19.3.0 | Pustaka antarmuka |
| **TypeScript** | 5 | Bahasa dengan pengecekan tipe |
| **Tailwind CSS** | 4 | Styling utilitas |
| **ESLint** | 9 | Pengecekan kualitas kode |

### Backend

| Teknologi | Versi | Peran |
|---|---|---|
| **Node.js** | 20.9 atau lebih baru | Runtime JavaScript |
| **Express** | 5.x | Framework REST API |
| **PostgreSQL** | 13 atau lebih baru (diuji pada 16) | Database relasional |
| **pg** | 8.x | Driver PostgreSQL (query berparameter) |
| **Zod** | 4.x | Validasi data masuk |

Pustaka pendukung backend: `bcrypt`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `exceljs`, `pdfkit` (penjelasan lengkap di [Yang Perlu Di-install](#yang-perlu-di-install)).

---

## Arsitektur

```
 Browser (Notaris / Staf)
        │  HTTPS
        ▼
 ┌───────────────────────────────┐
 │ Next.js (frontend)            │   • Halaman dashboard (React)
 │  - proxy.ts: penjaga halaman  │   • Cookie sesi HttpOnly
 │  - /api/backend/*: proxy API  │   • Token TIDAK pernah dibaca JavaScript
 └───────────────┬───────────────┘
                 │  Authorization: Bearer <JWT>  (server ke server)
                 ▼
 ┌───────────────────────────────┐
 │ Express (backend REST API)    │   • Validasi, izin, enkripsi, audit
 └───────────────┬───────────────┘
                 ▼
          PostgreSQL
```

Browser **tidak pernah** berbicara langsung dengan backend. Semua permintaan lewat proxy Next.js yang menambahkan token dari cookie `HttpOnly`. Dengan begitu token tidak bisa dicuri lewat skrip berbahaya (XSS).

---

## Keamanan

### Mengapa keamanan jadi prioritas

Maraknya pembobolan situs oleh peretas menunjukkan bahwa aplikasi yang menyimpan data pribadi tidak boleh hanya "jalan". Kantor Notaris menyimpan data yang sangat krusial: NIK, alamat, nomor telepon, tempat dan tanggal lahir, hingga isi register akta. Kebocoran data seperti ini dapat dipakai untuk penipuan identitas dan merusak kepercayaan klien. Karena itu KANOT dirancang dengan prinsip **berlapis**: jika satu lapisan gagal, lapisan lain tetap melindungi data.

### Ringkasan lapisan keamanan

| Lapisan | Perlindungan | Ancaman yang dicegah |
|---|---|---|
| Kata sandi | Hash **bcrypt** (12 putaran), tidak pernah disimpan polos | Pencurian database, brute force offline |
| Login | Pesan galat sama untuk username/sandi salah, dan waktu respons disamakan dengan hash palsu | Enumerasi akun |
| Sesi | **JWT HS256** dikunci algoritmanya, masa berlaku 8 jam, disimpan di cookie **HttpOnly + SameSite=Lax** (+ Secure di produksi) | XSS mencuri token, CSRF, pemalsuan token |
| Sesi lama | Token otomatis tidak berlaku setelah kata sandi diubah atau direset | Sesi yang dibajak tetap hidup |
| Data pribadi | **AES-256-GCM** untuk NIK, telepon, alamat | Kebocoran data jika database dicuri |
| Pencarian NIK | **Blind index HMAC-SHA256**, tanpa mendekripsi data | Menjaga data tetap terenkripsi tetapi bisa dicari |
| Tampilan NIK | Disamarkan (`3571********02`), terbuka penuh hanya saat mengedit | Pengintip layar, kebocoran lewat daftar |
| Otorisasi | Peran **Notaris/Staf** + izin per buku, ditegakkan **di backend** | Akses tidak sah walau UI dimanipulasi |
| Input | Validasi **Zod** pada semua request | Data rusak, injeksi |
| Database | Query **berparameter** (`$1, $2`); nama tabel/kolom hanya dari konfigurasi server | **SQL injection** |
| Header HTTP | **Helmet** | Clickjacking, sniffing, dll. |
| CORS | Hanya origin yang diizinkan | Pemanggilan dari situs lain |
| Penyalahgunaan | **Rate limit** login dan ubah sandi (10 gagal per 15 menit) | Tebak sandi massal |
| Proxy frontend | **Allowlist** rute, tolak `..`, cek origin pada POST/PATCH/DELETE | Path traversal, CSRF |
| Integritas | Hapus-lunak, **periode terkunci** setelah verifikasi, nomor unik per bulan | Perubahan data yang sudah dilaporkan |
| Jejak audit | Setiap login, ubah, hapus, ekspor tercatat | Pelacakan penyalahgunaan |
| Konfigurasi | Server menolak start jika rahasia kosong atau terlalu lemah | Kunci default/lemah |
| Backup | Dump database **terenkripsi AES-256-GCM** | Kebocoran berkas backup |

### Penjelasan dan cuplikan kode

**1. Kata sandi: bcrypt dan anti-enumerasi** (`backend/utils/crypto.js`)

```js
const PUTARAN_BCRYPT = 12;
// Hash palsu dipakai saat username tidak ada, agar waktu respons
// tidak membocorkan apakah sebuah username terdaftar.
const HASH_PALSU = bcrypt.hashSync('kanot-hash-palsu', PUTARAN_BCRYPT);
```

Login selalu menjawab `Username atau password salah` baik username-nya tidak ada maupun sandinya keliru.

**2. Enkripsi data pribadi: AES-256-GCM** (`backend/utils/crypto.js`)

```js
const iv = crypto.randomBytes(12);                         // IV acak tiap data
const cipher = crypto.createCipheriv('aes-256-gcm', kunciEnkripsi, iv);
// hasil: v1:<iv>:<auth tag>:<data>  -> terdeteksi jika data diubah (integritas)
```

GCM menyediakan enkripsi sekaligus pengecekan keutuhan: data terenkripsi yang diutak-atik akan gagal didekripsi.

**3. Pencarian tanpa membuka data: blind index**

```js
// NIK dicari lewat hash HMAC, bukan dengan mendekripsi seluruh tabel.
crypto.createHmac('sha256', env.hmacKey).update(bersih).digest('hex');
```

**4. Sesi: JWT yang dikunci dan cookie HttpOnly**

```js
// backend/utils/jwt.js
jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: '8h' });
jwt.verify(token, secret, { algorithms: ['HS256'] });   // tolak algoritma lain

// frontend/lib/server/backend.ts
{ httpOnly: true, sameSite: "lax", secure: <true di produksi>, path: "/" }
```

**5. Token lama mati setelah kata sandi berubah** (`backend/middleware/authMiddleware.js`)

```js
if (akun.password_diubah_pada && payload.iat < diubah) {
  throw new AppError('Sesi berakhir karena kata sandi diubah. Silakan masuk kembali', 401);
}
```

Jika staf lupa sandi dan Notaris meresetnya, atau pengguna mengganti sandinya sendiri, semua sesi lama otomatis tidak berlaku.

**6. Otorisasi di server, bukan hanya di tampilan**

Tombol yang disembunyikan di UI hanyalah kemudahan. Penegakan sebenarnya ada di backend (`requireRole('Notaris')`, `requirePermission(...)`). Contoh: Staf yang memanggil `DELETE` langsung ke API tetap ditolak `403`.

**7. Proxy frontend yang ketat** (`frontend/app/api/backend/[...path]/route.ts`)

- hanya awalan rute yang di-*allowlist* yang diteruskan,
- path berisi `..` ditolak,
- metode yang mengubah data (POST/PATCH/DELETE) wajib berasal dari origin yang sama,
- `401` dari backend otomatis menghapus cookie.

**8. Penjaga halaman** (`frontend/proxy.ts`)

Halaman `/dashboard/*` tidak dapat dibuka tanpa cookie sesi; pengguna dialihkan ke halaman login.

**9. Rahasia wajib kuat** (`backend/config/env.js`)

Server menolak start jika `JWT_SECRET` atau `HMAC_KEY` kurang dari 32 karakter, atau `ENCRYPTION_KEY` bukan 64 karakter heksadesimal.

**10. Galat tidak membocorkan isi server** (`backend/middleware/errorHandler.js`)

Galat tak terduga hanya dijawab `Terjadi kesalahan pada server`; detail teknis tidak dikirim ke klien. Galat database dipetakan ke pesan aman.

### Batasan yang perlu diketahui

Transparan soal apa yang **belum** dilindungi:

- Tempat lahir, tanggal lahir, dan pekerjaan disimpan biasa (tidak dienkripsi), berbeda dengan NIK/telepon/alamat.
- Belum ada autentikasi dua faktor (2FA).
- Pembatas laju dihitung per alamat IP server frontend kecuali `TRUST_PROXY_HEADERS` diaktifkan di belakang reverse proxy tepercaya.
- JWT bersifat stateless; token yang dicuri tetap berlaku hingga kedaluwarsa (maksimal 8 jam) kecuali kata sandi diganti.
- **HTTPS wajib** pada penggunaan nyata. Tanpa HTTPS, enkripsi di database tidak melindungi data yang lewat jaringan.
- Jaga kerahasiaan `.env` dan simpan salinan kunci `ENCRYPTION_KEY` dengan aman. **Jika kunci hilang, data terenkripsi tidak dapat dipulihkan.**

---

## Yang Perlu Di-install

### Perangkat lunak

| Perangkat lunak | Keterangan |
|---|---|
| **Node.js** | Versi **20.9 atau lebih baru** (disyaratkan Next.js 16). Sudah termasuk **npm**. |
| **PostgreSQL** | Versi 13 atau lebih baru. Sertakan alat `psql` dan `pg_dump` (untuk backup). |
| **Git** | Untuk mengunduh kode. |

### Dependensi backend (`backend/`)

Semuanya terpasang otomatis dengan `npm install`. Daftar ini menjelaskan fungsi masing-masing:

| Paket | Fungsi |
|---|---|
| `express` | Framework REST API |
| `cors` | Mengatur origin mana yang boleh memanggil API |
| `helmet` | Menambah header keamanan HTTP |
| `express-rate-limit` | Pembatas percobaan login dan ubah sandi |
| `bcrypt` | Hash kata sandi |
| `jsonwebtoken` | Pembuatan dan verifikasi token sesi |
| `zod` | Validasi data masuk |
| `pg` | Koneksi dan query PostgreSQL |
| `dotenv` | Membaca konfigurasi dari `.env` |
| `exceljs` | Membuat laporan Excel |
| `pdfkit` | Membuat laporan PDF |

Jika ingin memasang satu per satu:

```bash
npm install express cors helmet express-rate-limit bcrypt jsonwebtoken zod pg dotenv exceljs pdfkit
```

> **Catatan Windows:** `bcrypt` memakai modul native. Jika pemasangan gagal, gunakan pengganti murni JavaScript `bcryptjs` (kompatibel API).

### Dependensi frontend (`frontend/`)

| Paket | Fungsi |
|---|---|
| `next`, `react`, `react-dom` | Framework dan pustaka antarmuka |
| `typescript`, `@types/*` | Pengecekan tipe |
| `tailwindcss`, `@tailwindcss/turbopack` | Styling |
| `eslint`, `eslint-config-next` | Kualitas kode |

Semua terpasang dengan `npm install`.

### Perintah pendukung (skrip npm)

**Backend**

| Perintah | Fungsi |
|---|---|
| `npm install` | Memasang semua dependensi |
| `npm run migrate` | Menerapkan pembaruan struktur database (`patch_bagian4.sql`). Aman diulang. |
| `npm run seed` | Membuat akun Notaris pertama |
| `npm run dev` | Menjalankan server dengan auto-reload |
| `npm start` | Menjalankan server |

**Frontend**

| Perintah | Fungsi |
|---|---|
| `npm install` | Memasang dependensi |
| `npm run dev` | Mode pengembangan |
| `npm run build` | Build produksi |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | Mengecek kualitas kode |

---

## Konfigurasi `.env`

### Backend: `backend/.env`

Salin dari `backend/.env.example`, lalu isi.

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DB_USER`, `DB_PASSWORD` | Ya | Akun PostgreSQL |
| `DB_HOST`, `DB_NAME`, `DB_PORT` | Ya | Alamat dan nama database (contoh: `localhost`, `kanot`, `5432`) |
| `JWT_SECRET` | Ya | Minimal 32 karakter acak |
| `ENCRYPTION_KEY` | Ya | **64 karakter heksadesimal** (32 byte), kunci enkripsi data pribadi |
| `HMAC_KEY` | Ya | Minimal 32 karakter acak, untuk pencarian NIK |
| `PORT` | Tidak | Default `5000` |
| `CORS_ORIGIN` | Tidak | Asal frontend yang diizinkan. Default `http://localhost:3000` |
| `JWT_EXPIRES_IN` | Tidak | Default `8h` |
| `NAMA_KANTOR` | Tidak | Tampil di kop laporan |
| `TRUST_PROXY` | Tidak | Jumlah proxy tepercaya di depan backend |
| `SEED_USERNAME`, `SEED_PASSWORD`, `SEED_NAMA` | Untuk seed | Akun Notaris pertama. Hapus `SEED_PASSWORD` setelah dipakai |
| `BACKUP_KEY`, `BACKUP_DIR` | Untuk backup | Kunci dan folder backup |

Membuat nilai acak (jalankan **tiga kali**, satu hasil untuk tiap kunci):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Frontend: `frontend/.env.local`

Salin dari `frontend/.env.example`.

| Variabel | Wajib | Keterangan |
|---|---|---|
| `BACKEND_URL` | **Ya** | Alamat backend, contoh `http://localhost:5000`. Tanpa ini login selalu gagal. |
| `APP_ORIGIN` | Produksi | Alamat situs, contoh `https://kanot.contoh.id` |
| `TRUST_PROXY_HEADERS` | Tidak | `true` hanya jika di belakang reverse proxy tepercaya |
| `COOKIE_SECURE` | Tidak | Cookie otomatis Secure di produksi; isi `false` hanya jika belum memakai HTTPS |

> **Jangan pernah meng-commit `.env`.** File itu sudah dikecualikan di `.gitignore`.

---

## Cara Menjalankan

### 1. Unduh kode

```bash
git clone <url-repository>
cd KANOT.KNA.153
```

### 2. Siapkan database

```bash
createdb kanot
psql -U <user> -d kanot -f backend/database/databse.sql
```

### 3. Jalankan backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
# isi .env (lihat bagian Konfigurasi)

npm run migrate             # menerapkan pembaruan struktur database
npm run seed                # membuat akun Notaris pertama
npm run dev                 # http://localhost:5000
```

Pastikan `http://localhost:5000/api/health` menjawab `"status":"ok"`.

### 4. Jalankan frontend

Di terminal lain:

```bash
cd frontend
npm install
cp .env.example .env.local  # Windows: copy .env.example .env.local
npm run dev                 # http://localhost:3000
```

Buka `http://localhost:3000` dan masuk dengan akun hasil seed.

> **Setelah memperbarui kode:** jalankan `npm install` di kedua folder, lalu `npm run migrate` di folder `backend`, kemudian restart backend.

---

## Demonstrasi Penggunaan

### Alur lewat antarmuka

1. **Masuk** sebagai Notaris di `http://localhost:3000`.
2. **Buku Tamu**: klik *Registrasi Klien Baru*, isi data klien. NIK tersimpan terenkripsi dan tampil tersamar di daftar.
3. **Progres Berkas**: pilih jenis layanan, lihat pratinjau persyaratan dari templat, simpan. Centang berkas yang masuk, lalu tanggal dan jam tercatat otomatis.
4. **Buku Daftar Akta**: kosongkan kolom *Nomor Akta*; sistem mengisi urutan berikutnya bulan itu.
5. **Filter** bulan dan tahun, lalu klik **PDF** atau **Excel** untuk mengunduh laporan.
6. **Tim Kolaborasi**: tambah staf cukup dengan nama, username, dan kata sandi. Staf langsung dapat mengakses semua buku.
7. **Profil**: setiap pengguna dapat mengganti nama, username, dan kata sandi.

### Alur lewat API

Contoh memakai `curl` langsung ke backend (di aplikasi, panggilan ini lewat proxy Next.js).

**Login**

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"notaris","password":"<kata-sandi>"}'
# -> { "success": true, "data": { "token": "<JWT>", "user": { ... } } }
```

**Catat akta, nomor terisi otomatis**

```bash
TOKEN="<JWT dari login>"
curl -X POST http://localhost:5000/api/reportorium/akta \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"tanggal_akta":"2026-09-03","sifat_akta":"Jual Beli","nama_klien":"Siti Aminah",
       "tempat_lahir":"Malang","tanggal_lahir":"1990-05-17","pekerjaan":"Wiraswasta"}'
# nomor_akta otomatis "1" (urut pertama pada September 2026)
# Akta berikutnya di bulan yang sama: "2". Bulan baru: kembali ke "1".
```

**NIHIL ditolak jika bulan sudah berisi data**

```bash
curl -X POST http://localhost:5000/api/registrasi/cv/nihil \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"bulan":9,"tahun":2026}'
# 409: bulan tersebut sudah memiliki data, tidak dapat ditandai NIHIL
```

**Unduh laporan Excel**

```bash
curl -L -o laporan.xlsx -H "Authorization: Bearer $TOKEN" \
  "http://localhost:5000/api/laporan/export?jenis_buku=akta&bulan=9&tahun=2026&format=xlsx"
```

**Hak akses ditegakkan server: Staf tidak bisa menghapus**

```bash
curl -X DELETE http://localhost:5000/api/buku-tamu/1 -H "Authorization: Bearer <TOKEN-STAF>"
# 403: Anda tidak memiliki hak akses untuk fitur ini
```

Koleksi Postman tersedia di `backend/docs/kanot.postman_collection.json`.

---

## Struktur Proyek

```
KANOT.KNA.153/
├── backend/
│   ├── app.js, server.js          # aplikasi Express dan titik masuk
│   ├── config/                    # env.js (validasi), db.js, bukuConfig.js (definisi buku)
│   ├── routes/                    # daftar endpoint
│   ├── controllers/               # logika per fitur
│   ├── models/                    # query database
│   ├── services/                  # audit, ekspor PDF/Excel, rekap, klapper
│   ├── middleware/                # auth, validasi, rate limit, error handler
│   ├── validators/                # skema Zod
│   ├── utils/                     # crypto (AES/bcrypt/HMAC), jwt
│   ├── database/                  # databse.sql, patch_*.sql, migrate.js, seeds/
│   ├── scripts/backup.js          # backup & pemulihan terenkripsi
│   └── docs/                      # koleksi Postman
└── frontend/
    ├── app/
    │   ├── page.tsx               # halaman login
    │   ├── api/                   # proxy backend, login, logout, cek sesi
    │   └── dashboard/             # seluruh halaman aplikasi
    ├── components/                # BukuData, KlapperIndex, komponen umum
    ├── lib/                       # api client, format, konfigurasi buku, hook
    └── proxy.ts                   # penjaga halaman (butuh sesi)
```

Desain **berbasis konfigurasi**: semua buku reportorium dan registrasi didefinisikan sekali di `backend/config/bukuConfig.js` (kolom, tipe, wajib, laporan) dan di `frontend/lib/buku-config.ts`. Menambah kolom atau buku baru cukup mengubah konfigurasi dan menambah kolom di database.

---

## Referensi API

Semua rute berawalan `/api` dan (kecuali `health` dan `login`) memerlukan token.

| Grup | Endpoint utama |
|---|---|
| Auth | `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` · `PATCH /auth/profil` · `PATCH /auth/password` |
| Tim (Notaris) | `GET/POST /tim` · `PATCH /tim/:id/status` · `PATCH /tim/:id/password` · `PATCH /tim/:id/izin` |
| Buku Tamu | `GET/POST /buku-tamu` · `GET /buku-tamu/cari` · `GET/PATCH/DELETE /buku-tamu/:id` · `PATCH /buku-tamu/:id/jam-keluar` |
| Surat | `GET/POST /surat` · `PATCH/DELETE /surat/:id` |
| Progres | `GET/POST /progres` · `GET/PATCH/DELETE /progres/:id` · `/progres/:id/checklist` · `/progres/template` · `/progres/jenis-layanan` |
| Reportorium | `/reportorium/:jenis` (`akta`, `wasiat`, `protes`, `surat-dibukukan`, `surat-disahkan`, `copie-collationne`) · `POST /:jenis/nihil` · `GET /:jenis/periode` |
| Registrasi | `/registrasi/:jenis` (`pt`, `cv`, `yayasan`, `adopsi`, `hibah`) · `POST /:jenis/nihil` |
| Klapper | `GET /klapper/:jenis` (`akta`, `legalisasi`) · `GET /klapper/:jenis/huruf` |
| Laporan | `GET /laporan/export` · `GET /laporan/rekap` · `POST /laporan/verifikasi` · `POST /laporan/batal-verifikasi` |
| Lainnya | `GET /dashboard` · `GET /audit` · `GET /buku/cari` · `GET /health` |

Format respons seragam: `{ "success": true|false, "message": "...", "data": ..., "meta": { ...paginasi } }`.

---

## Peran dan Hak Akses

| Kemampuan | Notaris | Staf |
|---|:---:|:---:|
| Melihat dashboard, mengisi buku, mencatat kunjungan | ✔ | ✔ |
| Mengubah data | ✔ | ✔ (sesuai izin buku) |
| **Menghapus** data | ✔ | ✘ |
| Ekspor PDF/Excel | ✔ | ✘ |
| Verifikasi/kunci periode | ✔ | ✘ |
| Kelola tim dan reset kata sandi staf | ✔ | ✘ |
| Melihat riwayat aktivitas | ✔ | ✘ |
| Ubah nama, username, kata sandi sendiri | ✔ | ✔ |

Staf yang ditambahkan Notaris otomatis mendapat akses ke semua buku.

---

## Backup dan Pemulihan

Backup berupa dump PostgreSQL yang **dienkripsi AES-256-GCM**. Isi `BACKUP_KEY` di `.env`. Alat `pg_dump` dan `pg_restore` harus tersedia di PATH (atau atur `PG_DUMP_PATH` / `PG_RESTORE_PATH`).

```bash
cd backend
node scripts/backup.js buat                           # membuat backup terenkripsi
node scripts/backup.js uji <berkas.dump.enc>          # menguji pemulihan di database sementara
node scripts/backup.js pulihkan <berkas.dump.enc> <nama_database>
```

---

## Deployment ke Server

Daftar periksa sebelum dipakai nyata:

- [ ] Pasang **HTTPS** (mis. Nginx/Caddy + sertifikat). Ini wajib.
- [ ] `NODE_ENV=production` agar cookie bersifat Secure dan proxy dipercaya dengan benar.
- [ ] Atur `APP_ORIGIN` (frontend) dan `CORS_ORIGIN` (backend) ke domain sebenarnya.
- [ ] Jika di belakang reverse proxy: atur `TRUST_PROXY=1` (backend) dan `TRUST_PROXY_HEADERS=true` (frontend).
- [ ] Gunakan kunci acak yang kuat dan **simpan cadangan `ENCRYPTION_KEY`** di tempat aman.
- [ ] Hapus `SEED_PASSWORD` dari `.env` setelah akun pertama dibuat.
- [ ] Batasi akses jaringan ke port database dan backend (hanya frontend yang perlu menjangkau backend).
- [ ] Jadwalkan backup rutin dan uji pemulihannya secara berkala.
- [ ] Build frontend: `npm run build` lalu `npm start`.

---

## Troubleshooting

| Gejala | Penyebab dan solusi |
|---|---|
| `Cannot find module 'cors'` (atau paket lain) | Dependensi belum terpasang. Jalankan `npm install` di folder tersebut. |
| `Variabel .env belum diisi: ...` | `backend/.env` belum lengkap. Lihat [Konfigurasi](#konfigurasi-env). |
| Login: "Konfigurasi server belum lengkap" | `frontend/.env.local` belum ada atau `BACKEND_URL` kosong. Restart `npm run dev` setelah mengisi. |
| Login: "Server backend tidak dapat dihubungi" | Backend belum berjalan atau `BACKEND_URL` salah. |
| `column "..." does not exist` / error 500 setelah pembaruan | Migrasi belum dijalankan. Jalankan `npm run migrate` (atau `node database/migrate.js`) lalu restart backend. |
| `Missing script: "migrate"` | `package.json` backend lama. Perbarui berkas, atau jalankan `node database/migrate.js`. |
| "Terlalu banyak percobaan login gagal" | Batas 10 gagal per 15 menit. Tunggu atau restart backend. |
| Login berhasil lalu kembali ke halaman login (server produksi) | Cookie Secure butuh HTTPS. Pasang HTTPS, atau isi `COOKIE_SECURE=false` hanya untuk pengujian. |
| Dashboard menampilkan 401 di console | Sesi/cookie lama sudah tidak sah. Buka `/` dan masuk kembali. |
| `bcrypt` gagal terpasang di Windows | Gunakan `bcryptjs` sebagai pengganti. |

---

## Lisensi

`aeroafril`