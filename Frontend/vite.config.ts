import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Frontend berjalan di http://localhost:5173.
 * Backend tetap di http://localhost:3000 dengan prefix /api/v1.
 *
 * Base URL API diatur lewat .env:
 *   VITE_API_BASE_URL=http://localhost:3000/api/v1
 *
 * Tidak ada proxy di sini. Karena frontend dan backend berbeda origin,
 * backend perlu mengizinkan CORS dari http://localhost:5173.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
  },
});
