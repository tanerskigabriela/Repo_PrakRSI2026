import type { Request, Response } from 'express';
import { AuditLogService } from '../services/auditLogService.ts';

export class AuditLogController {
  private service = new AuditLogService();

  private handleError(res: Response, error: unknown): Response {
    console.error(error);
    const detail = error instanceof Error ? `${error.message} ${String((error as any).cause ?? '')}` : '';
    if (detail.includes('FOREIGN KEY')) {
      return res.status(400).json({ status: 'fail', message: 'User (userId) tidak ditemukan' });
    }
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server' });
  }

  getAll = async (req: Request, res: Response) => {
    try {
      const data = await this.service.getAll();
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  create = async (req: Request, res: Response) => {
    const { userId, action, targetTable, targetId, metadata } = req.body ?? {};
    if (
      !Number.isInteger(userId) ||
      !Number.isInteger(targetId) ||
      typeof action !== 'string' || !action ||
      typeof targetTable !== 'string' || !targetTable
    ) {
      return res.status(400).json({
        status: 'fail',
        message: 'userId dan targetId (angka), action dan targetTable (teks) wajib diisi',
      });
    }
    if (action.length > 50 || targetTable.length > 50) {
      return res.status(400).json({
        status: 'fail',
        message: 'action dan targetTable maksimal 50 karakter',
      });
    }
    try {
      // metadata boleh teks atau objek JSON
      const meta =
        metadata === undefined || metadata === null
          ? null
          : typeof metadata === 'string'
            ? metadata
            : JSON.stringify(metadata);
      const data = await this.service.create({ userId, action, targetTable, targetId, metadata: meta });
      return res.status(201).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };
}