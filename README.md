# Sistem Review Kantin — Tugas 5 (Validasi, Error Handling & Audit Log)

Melanjutkan proyek **Sistem Review Kantin** dari Tugas 4 dengan implementasi lengkap **Audit Log**, **Append-Only Database Protection**, **Filter & Pagination**, serta **Frontend Audit Log + Modal Detail**.

## Fitur Tugas 5 yang Diimplementasikan

### 1. Database (SQL Server)
- Script baru: [`Backend/db/06-audit-append-only.sql`](Backend/db/06-audit-append-only.sql)
  - Trigger `dbo.TR_AUDIT_LOGS_AppendOnly` (`INSTEAD OF UPDATE, DELETE`) yang melempar error `50010: 'AUDIT_LOGS bersifat append-only.'`.
  - Pembatasan hak akses user aplikasi (`praktikum_user`): `GRANT SELECT, INSERT` dan `DENY UPDATE, DELETE` pada `dbo.AUDIT_LOGS`.
  - Index pendukung untuk pengurutan `created_at DESC, id DESC` dan filter `user_id, target_table, target_id`.

### 2. Backend (Express.js + TypeScript + Drizzle ORM + Zod)
- **Audit LOGIN & LOGOUT (best-effort)**:
  - `POST /api/v1/auth/login` mencatat audit `LOGIN` (`targetTable: "USERS"`, `targetId: user.id`) dengan metadata `{ role, ip_address, user_agent, result: "success" | "failed" }`.
  - `POST /api/v1/auth/logout` (protected) mencatat audit `LOGOUT` dengan metadata `{ role, ip_address, user_agent, result: "success" }`.
  - Kegagalan menulis audit tidak menggagalkan proses autentikasi. Password, token, dan cookie tidak pernah dicatat.
- **Audit Mutasi Transaksional (termasuk Bonus `STALLS` +5 & `REVIEWS` +5, serta baseline `MENU_ITEMS`)**:
  - `CREATE_STALL`, `UPDATE_STALL`, `DELETE_STALL` (`STALLS`)
  - `CREATE_REVIEW`, `DELETE_REVIEW` (`REVIEWS`)
  - `CREATE_MENU`, `UPDATE_MENU`, `DELETE_MENU` (`MENU_ITEMS`)
  - Seluruh audit mutasi ditulis di dalam `db.transaction(async (tx) => ...)` yang sama dengan mutasi datanya.
- **Endpoint Audit Log (Admin-Only)**:
  - `GET /api/v1/audit-logs` (juga tersedia di alias `GET /api/audit-logs`):
    - Validasi query ketat dengan Zod (`.strict()` menolak parameter tidak dikenal dengan HTTP 400).
    - Mendukung `page`, `pageSize` (1..100), `action`, `targetTable`, `targetId`, `userId`, `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`).
    - Semua filter digabung dengan logika `AND`, diurutkan `created_at DESC, id DESC`, pagination di database, JOIN `USERS` untuk `userName` & `userEmail`.
  - `GET /api/v1/audit-logs/:id` (alias `GET /api/audit-logs/:id`):
    - Mengembalikan `{ status: "success", data: { ... } }` atau `404` jika catatan tidak ditemukan.
  - Tanpa token → `401`; role `owner`/`customer` → `403`.
  - Endpoint `POST /audit-logs` dihapus sehingga audit hanya ditulis oleh backend.

### 3. Frontend (React + TypeScript + Vite)
- Menu navigasi **Audit Log** khusus untuk role `admin` (`/audit-logs`).
- Filter lengkap: `action`, `targetTable`, `targetId`, `userId`, `from`, `to`, dan `pageSize`.
- Pagination berbasis respons server (`page`, `pageSize`, `total`, `totalPages`).
- **Modal Detail** (`AuditLogDetailModal`) yang memanggil `GET /api/v1/audit-logs/:id` dan menampilkan `ip_address`, `user_agent`, `result`, `role`, serta JSON `metadata` lengkap.
- Tombol **Keluar** memanggil `POST /api/v1/auth/logout` (best-effort) sebelum menghapus sesi lokal.

## Cara Menjalankan

1. **Setup Database SQL Server** (jalankan berurutan di SSMS atau `sqlcmd`):
   ```powershell
   sqlcmd -S localhost -E -C -i Backend/db/01-create-database-and-user.sql
   sqlcmd -S localhost -E -C -i Backend/db/02-schema.sql
   sqlcmd -S localhost -E -C -i Backend/db/03-seed.sql
   sqlcmd -S localhost -E -C -i Backend/db/04-seed-likes-flags-audit.sql
   sqlcmd -S localhost -E -C -i Backend/db/05-seed-password-hashes.sql
   sqlcmd -S localhost -E -C -i Backend/db/06-audit-append-only.sql
   ```
2. **Backend**:
   ```powershell
   cd Backend
   copy .env.example .env
   npm install
   npm run dev
   ```
3. **Frontend**:
   ```powershell
   cd Frontend
   copy .env.example .env
   npm install
   npm run dev
   ```
