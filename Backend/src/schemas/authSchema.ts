// src/schemas/authSchema.ts
import { z } from 'zod';

// Field dasar yang dipakai ulang oleh beberapa schema.
// bcrypt hanya memproses 72 byte pertama, jadi password dibatasi di situ.
const passwordSchema = z
  .string({ required_error: 'password wajib diisi', invalid_type_error: 'password harus berupa teks' })
  .min(8, 'password minimal 8 karakter')
  .max(72, 'password maksimal 72 karakter');

const nameSchema = z
  .string({ required_error: 'name wajib diisi', invalid_type_error: 'name harus berupa teks' })
  .trim()
  .min(3, 'name minimal 3 karakter')
  .max(100, 'name maksimal 100 karakter');

const emailSchema = z
  .string({ required_error: 'email wajib diisi', invalid_type_error: 'email harus berupa teks' })
  .trim()
  .toLowerCase()
  .email('format email tidak valid')
  .max(150, 'email maksimal 150 karakter');

// Body schema.
// CATATAN: schema register SENGAJA tidak punya field `role`.
// Role diberikan server saat register (selalu 'customer'). Kalau `role`
// diterima dari body, siapa pun bisa mendaftarkan diri sebagai admin.
export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
  })
  // .strict() menolak kunci tak dikenal, termasuk percobaan mengirim `role`.
  .strict({ message: 'body hanya boleh berisi name, email, dan password' });

export const loginSchema = z
  .object({
    email: emailSchema,
    // Di login cukup dicek tidak kosong; aturan panjang hanya berlaku saat register.
    password: z
      .string({ required_error: 'password wajib diisi', invalid_type_error: 'password harus berupa teks' })
      .min(1, 'password wajib diisi'),
  })
  .strict({ message: 'body hanya boleh berisi email dan password' });

// Dipakai POST /users (khusus admin): satu-satunya tempat `role` boleh dikirim lewat body.
export const createUserSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    role: z.enum(['admin', 'owner', 'customer'], {
      errorMap: () => ({ message: 'role harus salah satu dari: admin, owner, customer' }),
    }),
  })
  .strict({ message: 'body hanya boleh berisi name, email, password, dan role' });

// Tipe turunan dari schema di atas.
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;