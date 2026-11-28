import type { Request, Response } from 'express';
import { AuditLogService } from '../services/auditLogService.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { AuditLogIdParam, AuditLogQuery } from '../schemas/auditLogSchema.ts';

/**
 * Audit log hanya dibaca melalui endpoint admin-only.
 * Penulisan audit hanya dilakukan secara internal oleh backend.
 */
export class AuditLogController {
  private service: AuditLogService;

  constructor(service: AuditLogService = new AuditLogService()) {
    this.service = service;
  }

  getAll = async (_req: Request, res: Response): Promise<void> => {
    const query = getValidated<AuditLogQuery>(res, 'query');
    const data = await this.service.getAll(query);
    res.status(200).json({ status: 'success', data });
  };

  getById = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<AuditLogIdParam>(res, 'params');
    const data = await this.service.getById(id);
    res.status(200).json({ status: 'success', data });
  };
}
