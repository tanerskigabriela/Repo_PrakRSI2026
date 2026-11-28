// src/services/stallService.ts
import { getDb } from '../db/index.ts';
import { StallRepository, type FindAllParams } from '../repositories/stallRepository.ts';
import { MenuItemRepository } from '../repositories/menuItemRepository.ts';
import { AuditLogService } from './auditLogService.ts';
import type { MenuItemDto, StallResponseDto } from '../dtos/stallDto.ts';
import { ForbiddenError } from '../errors/ForbiddenError.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import type { AuthUser } from './tokenService.ts';
import type { CreateStallInput, UpdateStallInput } from '../schemas/stallSchema.ts';
import type { RequestAuditMeta } from '../utils/requestMeta.ts';

type StallRow = NonNullable<Awaited<ReturnType<StallRepository['findById']>>>;

export class StallService {
  private stallRepository: StallRepository;
  private menuItemRepository: MenuItemRepository;
  private auditLogService: AuditLogService;

  constructor(
    stallRepository: StallRepository = new StallRepository(),
    menuItemRepository: MenuItemRepository = new MenuItemRepository(),
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.stallRepository = stallRepository;
    this.menuItemRepository = menuItemRepository;
    this.auditLogService = auditLogService;
  }

  // Mapping row DB -> DTO API (sekaligus logika bisnis isPopular).
  private toDto(row: StallRow): StallResponseDto {
    const avgRating = Number(row.avgRating);
    return {
      id: row.id,
      ownerId: row.ownerId,
      name: row.name,
      category: row.category,
      location: row.location,
      description: row.description,
      avgRating,
      reviewCount: row.reviewCount,
      isPopular: avgRating >= 4.7,
    };
  }

  async getAllStalls(params: FindAllParams) {
    const { rows, total } = await this.stallRepository.findAll(params);
    return { data: rows.map((row) => this.toDto(row)), total };
  }

  async getStallById(id: number): Promise<StallResponseDto> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new NotFoundError('Warung tidak ditemukan');
    return this.toDto(row);
  }

  async getStallMenus(id: number): Promise<MenuItemDto[]> {
    const row = await this.stallRepository.findById(id);
    if (!row) throw new NotFoundError('Warung tidak ditemukan');
    return this.menuItemRepository.findByStallId(id);
  }

  /**
   * `ownerId` diterima sebagai parameter terpisah, bukan dari `input`.
   * Mutasi STALLS dan penulisan audit CREATE_STALL berada dalam transaksi yang sama.
   */
  async createStall(
    input: CreateStallInput,
    ownerId: number,
    meta?: RequestAuditMeta,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const created = await this.stallRepository.create({ ...input, ownerId }, tx);
      if (!created) throw new NotFoundError('Warung gagal dibuat');

      await this.auditLogService.recordInTransaction(tx, {
        userId: ownerId,
        action: 'CREATE_STALL',
        targetTable: 'STALLS',
        targetId: created.id,
        metadata: {
          name: created.name,
          category: created.category,
          location: created.location,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return created;
    });

    return this.toDto(row);
  }

  async updateStall(
    id: number,
    input: UpdateStallInput,
    user: AuthUser,
    meta?: RequestAuditMeta,
  ): Promise<StallResponseDto> {
    const current = await this.stallRepository.findById(id);
    if (!current) throw new NotFoundError('Warung tidak ditemukan');

    // Otorisasi tingkat objek: role "owner" saja belum cukup, warung yang
    // diubah juga harus milik user tersebut. Admin boleh semua.
    if (user.role !== 'admin' && current.ownerId !== user.id) {
      throw new ForbiddenError('Kamu hanya bisa mengubah warung milikmu sendiri');
    }

    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const updated = await this.stallRepository.update(id, input, tx);
      if (!updated) throw new NotFoundError('Warung tidak ditemukan');

      await this.auditLogService.recordInTransaction(tx, {
        userId: user.id,
        action: 'UPDATE_STALL',
        targetTable: 'STALLS',
        targetId: updated.id,
        metadata: {
          changes: input,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return updated;
    });

    return this.toDto(row);
  }

  async deleteStall(
    id: number,
    actor: AuthUser,
    meta?: RequestAuditMeta,
  ): Promise<StallResponseDto> {
    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const deleted = await this.stallRepository.remove(id, tx);
      if (!deleted) throw new NotFoundError('Warung tidak ditemukan');

      await this.auditLogService.recordInTransaction(tx, {
        userId: actor.id,
        action: 'DELETE_STALL',
        targetTable: 'STALLS',
        targetId: deleted.id,
        metadata: {
          name: deleted.name,
          ownerId: deleted.ownerId,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return deleted;
    });

    return this.toDto(row);
  }
}
