import { getDb } from '../db/index.ts';
import { MenuItemRepository, type CreateMenuItemInput } from '../repositories/menuItemRepository.ts';
import { AuditLogService } from './auditLogService.ts';
import type { AuthUser } from './tokenService.ts';
import type { RequestAuditMeta } from '../utils/requestMeta.ts';

export class MenuItemService {
  private repo = new MenuItemRepository();
  private auditLogService = new AuditLogService();

  getAll() {
    return this.repo.findAll();
  }

  async getById(id: number) {
    const row = await this.repo.findById(id);
    if (!row) throw new Error('MENU_NOT_FOUND');
    return row;
  }

  async create(input: CreateMenuItemInput, actor: AuthUser, meta?: RequestAuditMeta) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const created = await this.repo.create(input, tx);
      if (created) {
        await this.auditLogService.recordInTransaction(tx, {
          userId: actor.id,
          action: 'CREATE_MENU',
          targetTable: 'MENU_ITEMS',
          targetId: created.id,
          metadata: {
            stallId: created.stallId,
            name: created.name,
            price: created.price,
            ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
          },
        });
      }
      return created;
    });
  }

  async update(
    id: number,
    input: Partial<CreateMenuItemInput>,
    actor: AuthUser,
    meta?: RequestAuditMeta,
  ) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const updated = await this.repo.update(id, input, tx);
      if (!updated) throw new Error('MENU_NOT_FOUND');

      await this.auditLogService.recordInTransaction(tx, {
        userId: actor.id,
        action: 'UPDATE_MENU',
        targetTable: 'MENU_ITEMS',
        targetId: updated.id,
        metadata: {
          changes: input,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return updated;
    });
  }

  async remove(id: number, actor: AuthUser, meta?: RequestAuditMeta) {
    const db = await getDb();
    return db.transaction(async (tx) => {
      const removed = await this.repo.remove(id, tx);
      if (!removed) throw new Error('MENU_NOT_FOUND');

      await this.auditLogService.recordInTransaction(tx, {
        userId: actor.id,
        action: 'DELETE_MENU',
        targetTable: 'MENU_ITEMS',
        targetId: removed.id,
        metadata: {
          stallId: removed.stallId,
          name: removed.name,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return removed;
    });
  }
}
