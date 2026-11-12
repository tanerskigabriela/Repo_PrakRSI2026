import type { ApiErrorBody, ApiFieldError } from '../types';

const DEFAULT_BASE_URL = 'http://localhost:3000/api/v1';
const TOKEN_KEY = 'kantin_token';

/**
 * Base URL backend. Bisa diubah lewat `.env`:
 * VITE_API_BASE_URL=http://localhost:3000/api/v1
 */
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL
).replace(/\/+$/, '');

export const tokenStorage = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  readonly status: number;
  readonly errors: ApiFieldError[];

  constructor(message: string, status = 0, errors: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

type QueryValue = string | number | boolean | null | undefined;
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
  auth?: boolean;
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Permintaan tidak valid.',
  401: 'Sesi kamu sudah berakhir. Silakan masuk lagi.',
  403: 'Kamu tidak memiliki izin untuk melakukan tindakan ini.',
  404: 'Data yang diminta tidak ditemukan.',
  409: 'Data bertentangan dengan data yang sudah ada.',
  422: 'Data yang dikirim belum valid.',
  500: 'Terjadi kesalahan pada server.',
  502: 'Server sedang tidak dapat diakses.',
  503: 'Server sedang tidak tersedia.',
};

function defaultMessage(status: number): string {
  return STATUS_MESSAGES[status] ?? `Permintaan gagal (HTTP ${status}).`;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${cleanPath}`;

  if (!query) return url;

  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null) return;

    const text = String(value).trim();
    if (text.length === 0) return;

    params.set(key, text);
  });

  const queryString = params.toString();
  return queryString ? `${url}?${queryString}` : url;
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as { status?: unknown; message?: unknown };

  return (
    (candidate.status === 'fail' || candidate.status === 'error') &&
    typeof candidate.message === 'string'
  );
}

function extractFieldErrors(value: unknown): ApiFieldError[] {
  if (typeof value !== 'object' || value === null) return [];

  const errors = (value as { errors?: unknown }).errors;
  if (!Array.isArray(errors)) return [];

  return errors.flatMap((item): ApiFieldError[] => {
    if (typeof item !== 'object' || item === null) return [];

    const candidate = item as { field?: unknown; message?: unknown };
    if (typeof candidate.field !== 'string' || typeof candidate.message !== 'string') {
      return [];
    }

    return [{ field: candidate.field, message: candidate.message }];
  });
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

/**
 * Satu pintu untuk seluruh request HTTP.
 * Token JWT otomatis dikirim sebagai `Authorization: Bearer <token>`.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, query, signal, auth = true } = options;

  const headers = new Headers({ Accept: 'application/json' });

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  const token = auth ? tokenStorage.get() : null;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;

  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      signal,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (isAbortError(error)) throw error;

    throw new ApiError(
      `Tidak dapat terhubung ke server (${API_BASE_URL}). Pastikan backend berjalan dan mengizinkan CORS untuk http://localhost:5173.`,
      0,
    );
  }

  const payload = await parseJson(response);

  if (!response.ok) {
    const apiError = isApiErrorBody(payload) ? payload : null;
    const message = apiError?.message ?? defaultMessage(response.status);

    if (response.status === 401 && token) {
      tokenStorage.clear();
      window.dispatchEvent(new Event('kantin:unauthorized'));
    }

    throw new ApiError(message, response.status, extractFieldErrors(payload));
  }

  return payload as T;
}
