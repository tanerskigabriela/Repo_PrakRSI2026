# Kantin Kampus: Sistem Review Kantin

Tugas 4 Praktikum RSI: Frontend React & Integrasi Backend.

Nama: Tanerski Gabriela Gienaldi
NIM: L0225012

## Teknologi

- Frontend: React + TypeScript (Vite), React Router
- Metode integrasi: Fetch API
- Backend: Express.js + TypeScript (REST API dari Tugas 2 dan Tugas 3)
- Database: Microsoft SQL Server
- Autentikasi: JWT (JSON Web Token)

## Deskripsi

Aplikasi web untuk menampilkan dan mengelola data warung kantin kampus. Frontend berkomunikasi dengan backend Express.js melalui Fetch API untuk menampilkan daftar dan detail warung, mengelola data warung (CRUD), serta registrasi, login, dan pengecekan sesi pengguna berbasis JWT.

## Fitur

- Daftar warung dari GET /stalls dengan pencarian, filter kategori, dan pagination.
- Detail warung dari GET /stalls/:id.
- Tambah, ubah, dan hapus warung lewat form modal, sesuai role pengguna.
- Registrasi, login, dan pemulihan sesi lewat GET /auth/me.
- Tampilan fitur pengelolaan yang menyesuaikan role (public, customer, owner, admin).
- Loading state (skeleton), empty state, dan error state dengan tombol "Coba lagi".
- Validasi form di sisi klien dan penampilan pesan validasi dari backend.

## Hak akses berdasarkan role

- Public (belum login): melihat daftar dan detail warung, registrasi, dan login.
- Customer: melihat daftar dan detail warung, tanpa akses pengelolaan.
- Owner: menambah warung dan mengubah warung miliknya sendiri.
- Admin: menambah, mengubah, dan menghapus semua warung.

Pengaturan tampilan ada di Frontend/src/utils/permissions.ts. Penjagaan sebenarnya tetap dilakukan backend (authenticate, authorize, lalu validasi), dan pesan 401/403 dari backend ditampilkan apa adanya.

## Struktur proyek

```
.
├── Backend/              REST API Express.js + SQL Server
│   ├── db/               Skrip SQL (00 sampai 05)
│   └── src/              routes, controllers, services, middlewares, dll.
└── Frontend/             Aplikasi React
    └── src/
        ├── api/          client.ts (wrapper Fetch), auth.ts, stalls.ts
        ├── components/   AuthShell, Navbar, StallFormModal
        ├── context/      AuthContext (sesi dan token)
        ├── pages/        Stalls, StallDetail, Login, Register, NotFound
        ├── types/        Tipe data TypeScript
        └── utils/        permissions.ts (aturan role)
```

## Cara menjalankan

### Prasyarat

- Node.js 18 atau lebih baru
- Microsoft SQL Server (lokal) dengan SQL Authentication aktif

### 1. Database

Jalankan skrip di folder Backend/db/ secara berurutan:

1. 00-setup-mixed-mode.sql
2. 01-create-database-and-user.sql
3. 02-schema.sql
4. 03-seed.sql
5. 04-seed-likes-flags-audit.sql
6. 05-seed-password-hashes.sql

### 2. Backend

```bash
cd Backend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
# isi kredensial database dan JWT_SECRET di file .env
npm install
npm run dev
```

Backend berjalan di http://localhost:3000. Dokumentasi API (Swagger) ada di http://localhost:3000/api-docs.

Isi file .env backend:

- DB_SERVER dan DB_PORT: alamat SQL Server (bawaan localhost dan 1433).
- DB_USER, DB_PASSWORD, DB_NAME: kredensial dan nama database.
- DB_ENCRYPT dan DB_TRUST_SERVER_CERTIFICATE: opsi koneksi. Untuk SQL Server lokal biasanya false dan true.
- JWT_SECRET: kunci penandatangan token. Isi dengan teks acak milikmu sendiri.
- JWT_EXPIRES_IN: masa berlaku token (bawaan 2h).
- BCRYPT_SALT_ROUNDS: jumlah salt round bcrypt (bawaan 10).

### 3. Frontend

```bash
cd Frontend
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Frontend berjalan di http://localhost:5173. Backend sudah mengizinkan CORS untuk alamat tersebut.

Isi file .env frontend:

- VITE_API_BASE_URL: alamat API backend, bawaannya http://localhost:3000/api/v1

Skrip lain di Frontend: npm run build, npm run typecheck, dan npm run lint.

## Akun uji

Password semua akun: rahasia123

- admin@kantin.test (Admin)
- tini@kantin.test (Owner)
- bagas@student.test (Customer)

Akun yang didaftarkan lewat halaman registrasi otomatis berperan customer. Peran owner dan admin hanya dapat diberikan oleh administrator.

## Endpoint yang diintegrasikan

Base URL: http://localhost:3000/api/v1

- GET /stalls: daftar warung (public)
- GET /stalls/:id: detail warung (public)
- POST /stalls: tambah warung (owner dan admin)
- PUT /stalls/:id: ubah warung (admin, atau owner pemilik warung)
- DELETE /stalls/:id: hapus warung (admin)
- POST /auth/register: registrasi (public)
- POST /auth/login: login (public)
- GET /auth/me: informasi pengguna yang sedang login (perlu token)

## Cara kerja integrasi

HTTP client: src/api/client.ts membungkus Fetch API. Fungsinya menambahkan header Authorization: Bearer <token>, menyusun query string, mem-parsing JSON, dan melempar ApiError untuk status non-2xx. Request lama dibatalkan dengan AbortController saat pengguna mengetik pencarian atau berpindah halaman.

Autentikasi: token JWT disimpan di localStorage dengan nama kantin_token. Saat aplikasi dibuka, AuthContext memanggil GET /auth/me untuk memulihkan sesi. Respons 401 pada request yang membawa token menghapus token dan mengembalikan sesi ke kondisi tamu. Logout menghapus token di sisi klien karena JWT bersifat stateless.

Validasi dan error: form memeriksa aturan yang sama dengan backend sebelum mengirim request. Respons 400 dari backend berisi errors dengan field dan message, lalu ditampilkan di bawah input terkait, sedangkan pesan umum tampil di alert. Kegagalan koneksi, 404, 401, dan 403 punya pesan tersendiri.

## Catatan

- File .env tidak disertakan di repository. Salin dari .env.example dan isi sendiri.
- localStorage rentan terhadap XSS. Alternatifnya cookie httpOnly, tetapi tidak dipakai karena backend memakai header Bearer.