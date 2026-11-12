# Kantin Kampus — Frontend React + TypeScript

Frontend Tugas 4 untuk direktori warung kantin kampus. Dibangun ulang dari nol
dengan **React 19**, **TypeScript**, **Vite**, dan **Fetch API**.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

Perintah lain:

```bash
npm run typecheck   # cek TypeScript
npm run build       # typecheck + build produksi
npm run preview     # pratinjau hasil build
npm run lint        # oxlint
```

## Konfigurasi API

Backend yang dipakai:

```text
http://localhost:3000/api/v1
```

Frontend:

```text
http://localhost:5173
```

Isi `.env`:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

Nilai default di `src/api/client.ts` juga sudah memakai URL tersebut, jadi
aplikasi tetap berjalan meskipun `.env` belum dibuat.

### CORS

Karena frontend (`5173`) dan backend (`3000`) berbeda origin, backend harus
mengizinkan request dari frontend. Contoh di backend Express:

```bash
npm install cors
```

```ts
import cors from 'cors';

app.use(
  cors({
    origin: 'http://localhost:5173',
  }),
);
```

Tanpa CORS, browser akan memblokir request meskipun `.env` sudah benar.

## Fitur

- Login, register, dan pengecekan user aktif lewat `/auth/login`,
  `/auth/register`, dan `/auth/me`.
- JWT disimpan di `localStorage` dengan key `kantin_token`.
- Header `Authorization: Bearer <token>` dikirim otomatis oleh satu HTTP client.
- Daftar warung dengan pencarian, filter kategori, dan paginasi.
- Halaman detail warung dengan penanganan 404 dan tombol retry.
- CRUD warung melalui modal:
  - **Admin**: tambah, ubah, dan hapus semua warung.
  - **Owner**: tambah dan ubah warung miliknya sendiri.
  - **Customer/Public**: hanya melihat.
- Loading skeleton, empty state, dan error state di daftar maupun detail.
- Penanganan 401 (hapus token) dan 403 (tampilkan pesan backend).

## Akun uji

Semua akun memakai password `rahasia123`.

| Peran | Email |
|---|---|
| Admin | `admin@kantin.test` |
| Owner | `tini@kantin.test` |
| Customer | `bagas@student.test` |

## Struktur

```text
src/
├── api/
│   ├── client.ts        # fetch wrapper, base URL, token, error handling
│   ├── auth.ts          # login, register, getMe
│   └── stalls.ts        # list, detail, create, update, delete
├── components/
│   ├── AuthShell.tsx    # layout halaman login/register
│   ├── Navbar.tsx
│   └── StallFormModal.tsx
├── context/
│   └── AuthContext.tsx  # sesi, token, login, logout, restore
├── pages/
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── StallsPage.tsx
│   ├── StallDetailPage.tsx
│   └── NotFoundPage.tsx
├── types/
│   └── index.ts
├── utils/
│   └── permissions.ts
├── App.tsx
├── main.tsx
└── index.css
```

## Catatan backend

- `POST /auth/register` hanya mengembalikan data user, bukan token. Karena itu
  setelah registrasi pengguna diarahkan ke halaman login.
- `ownerId` tidak pernah dikirim dari frontend. Backend mengambil pemilik
  warung dari JWT.
- Validasi form mengikuti aturan backend: nama 3–100 karakter, kategori
  maksimal 50, lokasi maksimal 100, deskripsi maksimal 1000.
