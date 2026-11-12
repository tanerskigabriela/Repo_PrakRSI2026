// src/services/reportService.ts
import { avg, count, sql } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { reviews, stalls, users } from '../db/schema.ts';
import type { ReportSummaryDto } from '../dtos/reportDto.ts';

/**
 * Query agregat untuk laporan admin.
 * Pembatasan akses dilakukan di lapisan route lewat `authorize('admin')`.
 */
export class ReportService {
  async getSummary(): Promise<ReportSummaryDto> {
    const db = await getDb();

    // Agregat yang tidak saling bergantung dikirim bersamaan.
    // `rating` di-cast ke DECIMAL dulu: kolomnya INT, jadi tanpa cast SQL Server
    // memotong bagian desimal AVG().
    const [userRows, stallRows, reviewRows, averageRows] = await Promise.all([
      db.select({ total: count() }).from(users),
      db.select({ total: count() }).from(stalls),
      db.select({ total: count() }).from(reviews),
      db
        .select({ average: avg(sql<number>`cast(${reviews.rating} as decimal(10, 4))`) })
        .from(reviews),
    ]);

    // Pengelompokan per kategori sekaligus menghitung jumlahnya.
    const byCategory = await db
      .select({ category: stalls.category, total: count() })
      .from(stalls)
      .groupBy(stalls.category)
      .orderBy(stalls.category);

    return {
      totalUsers: Number(userRows[0]?.total ?? 0),
      totalStalls: Number(stallRows[0]?.total ?? 0),
      totalReviews: Number(reviewRows[0]?.total ?? 0),
      averageRating: Number(averageRows[0]?.average ?? 0),
      stallsByCategory: byCategory.map((row) => ({
        category: row.category,
        total: Number(row.total),
      })),
    };
  }
}