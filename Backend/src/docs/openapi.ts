// src/docs/openapi.ts
import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  createStallSchema,
  idParamSchema,
  stallQuerySchema,
  updateStallSchema,
} from '../schemas/stallSchema.ts';
import { loginSchema, registerSchema } from '../schemas/authSchema.ts';
import { createReviewSchema } from '../schemas/reviewSchema.ts';

const registry = new OpenAPIRegistry();

// ------------------------------------------------------------ keamanan (JWT)
registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: 'Token JWT dari endpoint POST /api/v1/auth/login. Isi hanya tokennya (tanpa kata Bearer).',
});
const secured = [{ bearerAuth: [] }];

// ------------------------------------------------------------------ schema
const errorSchema = registry.register(
  'ErrorResponse',
  z.object({
    status: z.string().openapi({ example: 'fail' }),
    message: z.string().openapi({ example: 'Validasi gagal' }),
    errors: z
      .array(z.object({ field: z.string(), message: z.string() }))
      .optional()
      .openapi({ example: [{ field: 'name', message: 'name minimal 3 karakter' }] }),
  }),
);

const stallSchema = registry.register(
  'Stall',
  z.object({
    id: z.number().openapi({ example: 1 }),
    ownerId: z.number().openapi({ example: 2 }),
    name: z.string().openapi({ example: 'Warung Bu Tini' }),
    category: z.string().nullable().openapi({ example: 'Kwetiau' }),
    location: z.string().nullable().openapi({ example: 'Kantin FKIP' }),
    description: z.string().nullable().openapi({ example: 'Kedai kwetiau goreng & kuah' }),
    avgRating: z.number().openapi({ example: 4.5 }),
    reviewCount: z.number().openapi({ example: 2 }),
    isPopular: z.boolean().openapi({ example: false }),
  }),
);

const menuSchema = registry.register(
  'Menu',
  z.object({
    id: z.number().openapi({ example: 1 }),
    stallId: z.number().openapi({ example: 2 }),
    name: z.string().openapi({ example: 'Kwetiau Goreng Spesial' }),
    price: z.number().openapi({ example: 15000 }),
    isAvailable: z.boolean().openapi({ example: true }),
  }),
);

const authUserSchema = registry.register(
  'AuthUser',
  z.object({
    id: z.number().openapi({ example: 1 }),
    name: z.string().openapi({ example: 'Admin Kantin' }),
    email: z.string().openapi({ example: 'admin@kantin.test' }),
    role: z.enum(['admin', 'owner', 'customer']).openapi({ example: 'admin' }),
  }),
);

const reviewSchema = registry.register(
  'Review',
  z.object({
    id: z.number().openapi({ example: 1 }),
    stallId: z.number().openapi({ example: 1 }),
    rating: z.number().openapi({ example: 5 }),
    comment: z.string().nullable().openapi({ example: 'Kwetiaunya enak banget!' }),
    likeCount: z.number().openapi({ example: 0 }),
    createdAt: z.string().nullable().openapi({ example: '2026-10-24T08:00:00.000Z' }),
    user: z.object({ id: z.number().openapi({ example: 12 }), name: z.string().openapi({ example: 'Bagas Pratama' }) }),
  }),
);

const reportSchema = registry.register(
  'ReportSummary',
  z.object({
    totalUsers: z.number().openapi({ example: 15 }),
    totalStalls: z.number().openapi({ example: 10 }),
    totalReviews: z.number().openapi({ example: 20 }),
    averageRating: z.number().openapi({ example: 4.2 }),
    stallsByCategory: z.array(z.object({ category: z.string().nullable(), total: z.number() })),
  }),
);

// Schema BODY yang dipakai validasi didaftarkan juga sebagai komponen (satu sumber kebenaran).
const stallInput = registry.register('StallInput', createStallSchema);
const stallUpdate = registry.register('StallUpdate', updateStallSchema);
const registerInput = registry.register('RegisterInput', registerSchema);
const loginInput = registry.register('LoginInput', loginSchema);
const reviewInput = registry.register('ReviewInput', createReviewSchema);

const success = <T extends z.ZodTypeAny>(data: T) => z.object({ status: z.literal('success'), data });

const stallListResponse = registry.register(
  'StallListResponse',
  z.object({
    status: z.literal('success'),
    meta: z.object({
      page: z.number().openapi({ example: 1 }),
      limit: z.number().openapi({ example: 10 }),
      total: z.number().openapi({ example: 10 }),
    }),
    data: z.array(stallSchema),
  }),
);
const stallDetailResponse = registry.register('StallDetailResponse', success(stallSchema));
const menuListResponse = registry.register('MenuListResponse', success(z.array(menuSchema)));
const registerResponse = registry.register('RegisterResponse', success(z.object({ user: authUserSchema })));
const loginResponse = registry.register(
  'LoginResponse',
  success(
    z.object({
      token: z.string().openapi({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
      tokenType: z.literal('Bearer'),
      expiresIn: z.string().openapi({ example: '2h' }),
      user: authUserSchema,
    }),
  ),
);
const meResponse = registry.register('MeResponse', success(authUserSchema));
const reviewResponse = registry.register('ReviewResponse', success(reviewSchema));
const reportResponse = registry.register(
  'ReportResponse',
  z.object({
    status: z.literal('success'),
    meta: z.object({ requestedBy: z.string().openapi({ example: 'admin@kantin.test' }) }),
    data: reportSchema,
  }),
);

// Respons error yang dipakai berulang.
const json = (schema: z.ZodTypeAny) => ({ 'application/json': { schema } });
const err = (description: string) => ({ description, content: json(errorSchema) });
const r400 = { 400: err('Validasi gagal (query/params/body tidak sesuai aturan)') };
const r401 = { 401: err('Token tidak ada, kedaluwarsa, atau signature tidak cocok') };
const r403 = { 403: err('Role dari token (atau kepemilikan data) tidak memenuhi syarat') };
const r404 = { 404: err('Data tidak ditemukan') };
const r409 = { 409: err('Data bentrok dengan data yang sudah ada') };
const r500 = { 500: err('Kesalahan pada server') };

// ------------------------------------------------------------------ routes
registry.registerPath({
  method: 'get',
  path: '/health',
  summary: 'Cek kesehatan server & database',
  tags: ['Health'],
  responses: {
    200: {
      description: 'Server dan database terhubung',
      content: json(z.object({ status: z.literal('success'), message: z.string() })),
    },
    ...r500,
  },
});

// ---- Auth
registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/register',
  summary: 'Daftar akun baru (role selalu customer)',
  tags: ['Auth'],
  request: { body: { description: 'Data pendaftaran', content: json(registerInput) } },
  responses: {
    201: { description: 'Akun berhasil dibuat', content: json(registerResponse) },
    ...r400,
    ...r409,
    ...r500,
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/auth/login',
  summary: 'Login dan terima token JWT',
  tags: ['Auth'],
  request: { body: { description: 'Kredensial login', content: json(loginInput) } },
  responses: {
    200: { description: 'Login berhasil, token dikembalikan', content: json(loginResponse) },
    ...r400,
    401: err('Email atau password salah'),
    ...r500,
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/me',
  summary: 'Identitas dari token (semua role yang login)',
  tags: ['Auth'],
  security: secured,
  responses: { 200: { description: 'Data user dari token', content: json(meResponse) }, ...r401, ...r500 },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/auth/profile',
  summary: 'Profil terbaru dari database (semua role yang login)',
  tags: ['Auth'],
  security: secured,
  responses: {
    200: { description: 'Profil user', content: json(meResponse) },
    ...r401,
    ...r404,
    ...r500,
  },
});

// ---- Stalls (publik)
registry.registerPath({
  method: 'get',
  path: '/api/v1/stalls',
  summary: 'Daftar warung (publik)',
  description: 'Daftar warung dengan filter `search`/`category` dan pagination.',
  tags: ['Stalls'],
  request: { query: stallQuerySchema },
  responses: { 200: { description: 'Daftar warung + meta pagination', content: json(stallListResponse) }, ...r400, ...r500 },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/stalls/{id}',
  summary: 'Detail warung (publik)',
  tags: ['Stalls'],
  request: { params: idParamSchema },
  responses: { 200: { description: 'Detail warung', content: json(stallDetailResponse) }, ...r400, ...r404, ...r500 },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/stalls/{id}/menus',
  summary: 'Daftar menu sebuah warung (publik)',
  tags: ['Stalls'],
  request: { params: idParamSchema },
  responses: { 200: { description: 'Daftar menu', content: json(menuListResponse) }, ...r400, ...r404, ...r500 },
});

// ---- Stalls (terlindungi)
registry.registerPath({
  method: 'post',
  path: '/api/v1/stalls',
  summary: 'Tambah warung (owner, admin)',
  description: 'Pemilik warung (`ownerId`) diambil dari token, bukan dari body.',
  tags: ['Stalls'],
  security: secured,
  request: { body: { description: 'Data warung baru', content: json(stallInput) } },
  responses: {
    201: { description: 'Warung berhasil dibuat', content: json(stallDetailResponse) },
    ...r400,
    ...r401,
    ...r403,
    ...r409,
    ...r500,
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/v1/stalls/{id}',
  summary: 'Update warung (owner miliknya, admin)',
  tags: ['Stalls'],
  security: secured,
  request: {
    params: idParamSchema,
    body: { description: 'Data warung yang diubah (boleh sebagian)', content: json(stallUpdate) },
  },
  responses: {
    200: { description: 'Warung ter-update', content: json(stallDetailResponse) },
    ...r400,
    ...r401,
    403: err('Role tidak sesuai, atau owner mengubah warung milik orang lain'),
    ...r404,
    ...r409,
    ...r500,
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/v1/stalls/{id}',
  summary: 'Hapus warung (admin)',
  tags: ['Stalls'],
  security: secured,
  request: { params: idParamSchema },
  responses: {
    200: { description: 'Warung terhapus', content: json(stallDetailResponse) },
    ...r400,
    ...r401,
    ...r403,
    ...r404,
    ...r409,
    ...r500,
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/stalls/{id}/reviews',
  summary: 'Tambah review (semua role yang login)',
  description: 'Penulis review diambil dari token. Satu user hanya boleh satu review per warung.',
  tags: ['Reviews'],
  security: secured,
  request: {
    params: idParamSchema,
    body: { description: 'Rating dan komentar', content: json(reviewInput) },
  },
  responses: {
    201: { description: 'Review berhasil dibuat', content: json(reviewResponse) },
    ...r400,
    ...r401,
    ...r404,
    409: err('Kamu sudah pernah memberi review untuk warung ini'),
    ...r500,
  },
});

// ---- Admin
registry.registerPath({
  method: 'get',
  path: '/api/v1/admin/reports',
  summary: 'Ringkasan laporan (admin)',
  tags: ['Admin'],
  security: secured,
  responses: { 200: { description: 'Ringkasan data', content: json(reportResponse) }, ...r401, ...r403, ...r500 },
});

// ----------------------------------------------------------------- generate
// Dokumen OpenAPI 3.0 dihasilkan IN-MEMORY (tanpa file), lalu disajikan swagger-ui-express di /docs.
const generator = new OpenApiGeneratorV3(registry.definitions);

export const openApiDocument = generator.generateDocument({
  openapi: '3.0.0',
  info: {
    title: 'Review Kantin API',
    version: '3.0.0',
    description:
      'REST API Review Kantin dengan validasi zod, autentikasi JWT, dan otorisasi role (admin, owner, customer). ' +
      'Klik Authorize lalu tempel token dari POST /api/v1/auth/login. Dokumentasi ini dibangkitkan dari schema zod.',
  },
  servers: [{ url: 'http://localhost:3000' }],
});