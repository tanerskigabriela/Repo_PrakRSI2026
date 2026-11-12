import type { Request, Response } from 'express';
import { FlagService } from '../services/flagService.ts';

const VALID_STATUS = ['pending', 'resolved', 'dismissed'];

export class FlagController {
  private service = new FlagService();

  private handleError(res: Response, error: unknown): Response {
    console.error(error);
    if (error instanceof Error && error.message === 'FLAG_NOT_FOUND') {
      return res.status(404).json({ status: 'fail', message: 'Flag tidak ditemukan' });
    }
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server' });
  }

  getAll = async (req: Request, res: Response) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    if (status && !VALID_STATUS.includes(status)) {
      return res.status(400).json({
        status: 'fail',
        message: 'status harus salah satu dari: pending, resolved, dismissed',
      });
    }
    try {
      const data = await this.service.getAll(status);
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  updateStatus = async (req: Request, res: Response) => {
    const { status } = req.body ?? {};
    if (!VALID_STATUS.includes(status)) {
      return res.status(400).json({
        status: 'fail',
        message: 'status wajib diisi: pending, resolved, atau dismissed',
      });
    }
    try {
      const data = await this.service.updateStatus(Number(req.params.id), status);
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };
}