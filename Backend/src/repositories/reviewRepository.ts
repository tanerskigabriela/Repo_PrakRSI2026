import { avg, count, eq, and } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { reviews, users, stalls, likes, flags } from '../db/schema.ts';
import type { AuditDbExecutor } from './auditLogRepository.ts';

export interface CreateReviewInput {
  stallId: number;
  userId: number;
  rating: number;
  comment?: string | null;
}

// Data review + data user pembuatnya (hasil JOIN)
const reviewWithUser = {
  id: reviews.id,
  stallId: reviews.stallId,
  rating: reviews.rating,
  comment: reviews.comment,
  likeCount: reviews.likeCount,
  createdAt: reviews.createdAt,
  user: { id: users.id, name: users.name },
};

export class ReviewRepository {
  async findAll(stallId?: number) {
    const db = await getDb();
    return db
      .select(reviewWithUser)
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(stallId ? eq(reviews.stallId, stallId) : undefined)
      .orderBy(reviews.id);
  }

  async findById(id: number) {
    const db = await getDb();
    const rows = await db
      .select(reviewWithUser)
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.id, id));
    return rows[0];
  }

  async findByStallAndUser(stallId: number, userId: number) {
    const db = await getDb();
    const rows = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(and(eq(reviews.stallId, stallId), eq(reviews.userId, userId)));
    return rows[0];
  }

  // Hitung ulang avg_rating dan review_count milik warung
  private async refreshStallStats(stallId: number, executor?: AuditDbExecutor) {
    const db = executor ?? (await getDb());
    const stats = await db
      .select({ average: avg(reviews.rating), total: count() })
      .from(reviews)
      .where(eq(reviews.stallId, stallId));
    await db
      .update(stalls)
      .set({
        avgRating: Number(stats[0]?.average ?? 0).toFixed(2),
        reviewCount: Number(stats[0]?.total ?? 0),
      })
      .where(eq(stalls.id, stallId));
  }

  async create(input: CreateReviewInput, executor?: AuditDbExecutor) {
    const db = executor ?? (await getDb());
    // Menggunakan .output() karena menggunakan SQL Server (mssql)
    const rows = await db
      .insert(reviews)
      .output()
      .values({
        stallId: input.stallId,
        userId: input.userId,
        rating: input.rating,
        comment: input.comment ?? null,
        likeCount: 0,
      });
    const created = rows[0];
    if (created) await this.refreshStallStats(created.stallId, db);
    return created;
  }

  async remove(id: number, executor?: AuditDbExecutor) {
    const db = executor ?? (await getDb());
    const existing = await db.select().from(reviews).where(eq(reviews.id, id));
    if (!existing[0]) return undefined;

    // Hapus data relasi terkait terlebih dahulu (foreign key)
    await db.delete(likes).where(eq(likes.reviewId, id));
    await db.delete(flags).where(eq(flags.reviewId, id));
    await db.delete(reviews).where(eq(reviews.id, id));

    await this.refreshStallStats(existing[0].stallId, db);
    return existing[0];
  }
}
