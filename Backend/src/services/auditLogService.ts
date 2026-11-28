import {
  AuditLogRepository,
  type AuditDbExecutor,
} from '../repositories/auditLogRepository.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import type { AuditLogQuery } from '../schemas/auditLogSchema.ts';

export interface AuditLogItemDto {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: Record<string, unknown> | string | null;
  createdAt: string | null;
}

export interface AuditLogListResponse {
  items: AuditLogItemDto[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export interface RecordAuditInput {
  userId: number;
  action: string;
  targetTable: string;
  targetId: number;
  metadata?: Record<string, unknown> | null;
}

type AuditRow = NonNullable<Awaited<ReturnType<AuditLogRepository['findById']>>>;

function parseMetadata(raw: string | null): Record<string, unknown> | string | null {
  if (raw === null || raw === undefined) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return raw;
  } catch {
    return raw;
  }
}

function serializeMetadata(meta?: Record<string, unknown> | null): string | null {
  if (!meta) return null;
  return JSON.stringify(meta);
}

export class AuditLogService {
  private repo: AuditLogRepository;

  constructor(repo: AuditLogRepository = new AuditLogRepository()) {
    this.repo = repo;
  }

  private toDto(row: AuditRow): AuditLogItemDto {
    return {
      id: row.id,
      userId: row.userId,
      userName: row.userName,
      userEmail: row.userEmail,
      action: row.action,
      targetTable: row.targetTable,
      targetId: row.targetId,
      metadata: parseMetadata(row.metadata),
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : row.createdAt
            ? String(row.createdAt)
            : null,
    };
  }

  async getAll(query: AuditLogQuery): Promise<AuditLogListResponse> {
    const { rows, total } = await this.repo.findAll({
      page: query.page,
      pageSize: query.pageSize,
      action: query.action,
      targetTable: query.targetTable,
      targetId: query.targetId,
      userId: query.userId,
      from: query.from,
      to: query.to,
    });

    const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);

    return {
      items: rows.map((row) => this.toDto(row)),
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages,
      },
    };
  }

  async getById(id: number): Promise<AuditLogItemDto> {
    const row = await this.repo.findById(id);
    if (!row) {
      throw new NotFoundError('Catatan audit log tidak ditemukan');
    }
    return this.toDto(row);
  }

  /**
   * Penulisan audit untuk mutasi data — wajib berada di dalam transaksi
   * yang sama dengan mutasi datanya.
   */
  async recordInTransaction(tx: AuditDbExecutor, input: RecordAuditInput) {
    return this.repo.create(
      {
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: serializeMetadata(input.metadata),
      },
      tx,
    );
  }

  /**
   * Penulisan audit best-effort untuk LOGIN dan LOGOUT:
   * kegagalan menulis audit tidak boleh menggagalkan proses autentikasi.
   */
  async recordBestEffort(input: RecordAuditInput): Promise<void> {
    try {
      await this.repo.create({
        userId: input.userId,
        action: input.action,
        targetTable: input.targetTable,
        targetId: input.targetId,
        metadata: serializeMetadata(input.metadata),
      });
    } catch (error) {
      console.error(`[AuditLog] Gagal menulis audit ${input.action} (best-effort):`, error);
    }
  }
}
