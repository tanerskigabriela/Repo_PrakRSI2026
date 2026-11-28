import { and, count, desc, eq, gte, lt, type SQL } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { auditLogs, users } from '../db/schema.ts';

export type DbInstance = Awaited<ReturnType<typeof getDb>>;
export type DbTransaction = Parameters<Parameters<DbInstance['transaction']>[0]>[0];
export type AuditDbExecutor = DbInstance | DbTransaction;

export interface CreateAuditLogInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: string | null;
}

export interface FindAuditLogsParams {
  page: number;
  pageSize: number;
  action?: string;
  targetTable?: string;
  targetId?: number;
  userId?: number;
  from?: string;
  to?: string;
}

const auditLogSelect = {
  id: auditLogs.id,
  userId: auditLogs.userId,
  userName: users.name,
  userEmail: users.email,
  action: auditLogs.action,
  targetTable: auditLogs.targetTable,
  targetId: auditLogs.targetId,
  metadata: auditLogs.metadata,
  createdAt: auditLogs.createdAt,
};

function parseDateStart(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

function parseNextDayStart(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d + 1, 0, 0, 0, 0);
}

export class AuditLogRepository {
  async findAll(params: FindAuditLogsParams) {
    const db = await getDb();

    const conditions: SQL[] = [];
    if (params.action !== undefined) {
      conditions.push(eq(auditLogs.action, params.action));
    }
    if (params.targetTable !== undefined) {
      conditions.push(eq(auditLogs.targetTable, params.targetTable));
    }
    if (params.targetId !== undefined) {
      conditions.push(eq(auditLogs.targetId, params.targetId));
    }
    if (params.userId !== undefined) {
      conditions.push(eq(auditLogs.userId, params.userId));
    }
    if (params.from !== undefined) {
      conditions.push(gte(auditLogs.createdAt, parseDateStart(params.from)));
    }
    if (params.to !== undefined) {
      conditions.push(lt(auditLogs.createdAt, parseNextDayStart(params.to)));
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (params.page - 1) * params.pageSize;

    const rows = await db
      .select(auditLogSelect)
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(where)
      .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
      .offset(offset)
      .fetch(params.pageSize);

    const totals = await db
      .select({ total: count() })
      .from(auditLogs)
      .where(where);

    return {
      rows,
      total: Number(totals[0]?.total ?? 0),
    };
  }

  async findById(id: number) {
    const db = await getDb();
    const rows = await db
      .select(auditLogSelect)
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.id, id));
    return rows[0];
  }

  async create(input: CreateAuditLogInput, executor?: AuditDbExecutor) {
    const db = executor ?? (await getDb());
    const rows = await db
      .insert(auditLogs)
      .output()
      .values({
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: input.metadata ?? null,
      });
    return rows[0];
  }
}
