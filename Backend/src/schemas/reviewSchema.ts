// src/schemas/reviewSchema.ts
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z); // aman dipanggil berulang

/**
 * Body untuk membuat review.
 *
 * `userId` dan `stallId` SENGAJA tidak ada di sini. Penulis selalu diambil dari
 * `req.user` dan warung dari path `/stalls/:id` — kalau berasal dari body,
 * siapa pun bisa menulis review seolah-olah dia orang lain.
 */
export const createReviewSchema = z
  .object({
    rating: z
      .number({ required_error: 'rating wajib diisi', invalid_type_error: 'rating harus berupa angka' })
      .int('rating harus bilangan bulat')
      .min(1, 'rating minimal 1')
      .max(5, 'rating maksimal 5')
      .openapi({ example: 4, description: 'Rating 1 sampai 5' }),
    comment: z
      .string({ invalid_type_error: 'comment harus berupa teks' })
      .trim()
      .max(1000, 'comment maksimal 1000 karakter')
      .nullable()
      .optional()
      .openapi({ example: 'Kwetiaunya enak banget!', description: 'Komentar opsional' }),
  })
  .strict({ message: 'body hanya boleh berisi rating dan comment' });

// Query untuk GET /reviews (filter opsional per warung).
export const reviewQuerySchema = z.object({
  stallId: z.coerce
    .number({ invalid_type_error: 'stallId harus berupa angka' })
    .int('stallId harus bilangan bulat')
    .positive('stallId harus lebih dari 0')
    .optional(),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ReviewQuery = z.infer<typeof reviewQuerySchema>;