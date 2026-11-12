import { eq, sql } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { likes, reviews } from '../db/schema.ts';

export class LikeRepository {
  async create(reviewId: number, userId: number) {
    const db = await getDb();
    const rows = await db.insert(likes).output().values({ reviewId, userId });
    // Tambah jumlah like pada review
    await db
      .update(reviews)
      .set({ likeCount: sql`${reviews.likeCount} + 1` })
      .where(eq(reviews.id, reviewId));
    return rows[0];
  }

  async remove(id: number) {
    const db = await getDb();
    const rows = await db.delete(likes).where(eq(likes.id, id)).output();
    const removed = rows[0];
    if (removed) {
      // Kurangi jumlah like pada review (tidak boleh di bawah 0)
      await db
        .update(reviews)
        .set({
          likeCount: sql`CASE WHEN ${reviews.likeCount} > 0 THEN ${reviews.likeCount} - 1 ELSE 0 END`,
        })
        .where(eq(reviews.id, removed.reviewId));
    }
    return removed;
  }
}