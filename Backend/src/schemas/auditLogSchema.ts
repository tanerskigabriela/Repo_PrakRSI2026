import { z } from 'zod';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Memastikan string YYYY-MM-DD benar-benar tanggal valid di kalender
 * (misalnya 2026-02-30 atau 2026-13-01 ditolak).
 */
function isValidCalendarDate(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Validasi angka bulat positif dari query/params string secara ketat
 * (menolak string kosong, desimal, atau teks non-angka).
 */
function strictPositiveInt(fieldName: string, opts?: { min?: number; max?: number }) {
  const minVal = opts?.min ?? 1;
  const maxVal = opts?.max;

  return z
    .preprocess(
      (val) => {
        if (val === undefined) return undefined;
        if (typeof val === 'number') return val;
        if (typeof val === 'string') {
          const trimmed = val.trim();
          if (trimmed === '' || !/^-?\d+$/.test(trimmed)) return Number.NaN;
          return Number(trimmed);
        }
        return Number.NaN;
      },
      z
        .number({ invalid_type_error: `${fieldName} harus berupa bilangan bulat` })
        .int(`${fieldName} harus berupa bilangan bulat`)
        .min(minVal, `${fieldName} minimal ${minVal}`)
        .refine((n) => (maxVal === undefined ? true : n <= maxVal), {
          message: `${fieldName} maksimal ${maxVal}`,
        }),
    );
}

export const auditLogIdParamSchema = z.object({
  id: strictPositiveInt('id', { min: 1 }),
});

export const auditLogQuerySchema = z
  .object({
    page: strictPositiveInt('page', { min: 1 }).default(1),
    pageSize: strictPositiveInt('pageSize', { min: 1, max: 100 }).default(20),
    action: z
      .string({ invalid_type_error: 'action harus berupa teks' })
      .trim()
      .min(1, 'action tidak boleh kosong')
      .max(50, 'action maksimal 50 karakter')
      .optional(),
    targetTable: z
      .string({ invalid_type_error: 'targetTable harus berupa teks' })
      .trim()
      .min(1, 'targetTable tidak boleh kosong')
      .max(50, 'targetTable maksimal 50 karakter')
      .optional(),
    targetId: strictPositiveInt('targetId', { min: 1 }).optional(),
    userId: strictPositiveInt('userId', { min: 1 }).optional(),
    from: z
      .string({ invalid_type_error: 'from harus berupa tanggal YYYY-MM-DD' })
      .trim()
      .refine(isValidCalendarDate, {
        message: 'from harus berformat YYYY-MM-DD dan merupakan tanggal valid di kalender',
      })
      .optional(),
    to: z
      .string({ invalid_type_error: 'to harus berupa tanggal YYYY-MM-DD' })
      .trim()
      .refine(isValidCalendarDate, {
        message: 'to harus berformat YYYY-MM-DD dan merupakan tanggal valid di kalender',
      })
      .optional(),
  })
  .strict({ message: 'Parameter query tidak dikenal' })
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from > data.to) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'Tanggal from tidak boleh lebih besar dari to',
      });
    }
  });

export type AuditLogIdParam = z.infer<typeof auditLogIdParamSchema>;
export type AuditLogQuery = z.infer<typeof auditLogQuerySchema>;
