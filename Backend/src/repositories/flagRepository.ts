import { eq } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { flags } from '../db/schema.ts';

export class FlagRepository {
  async findAll(status?: string) {
    const db = await getDb();
    return db
      .select()
      .from(flags)
      .where(status ? eq(flags.status, status) : undefined)
      .orderBy(flags.id);
  }

  async updateStatus(id: number, status: string) {
    const db = await getDb();
    const rows = await db.update(flags).set({ status }).where(eq(flags.id, id)).output();
    return rows[0];
  }
}