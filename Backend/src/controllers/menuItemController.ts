import type { Request, Response } from 'express';
import { MenuItemService } from '../services/menuItemService.ts';
import { getUser } from '../middlewares/auth.ts';
import { extractRequestMeta } from '../utils/requestMeta.ts';

export class MenuItemController {
  private service = new MenuItemService();

  private handleError(res: Response, error: unknown): Response {
    if (error instanceof Error && error.message === 'MENU_NOT_FOUND') {
      return res.status(404).json({ status: 'fail', message: 'Menu tidak ditemukan' });
    }
    const detail = error instanceof Error ? `${error.message} ${String((error as any).cause ?? '')}` : '';
    if (detail.includes('FOREIGN KEY')) {
      return res.status(400).json({ status: 'fail', message: 'Warung (stallId) tidak ditemukan' });
    }
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server' });
  }

  getAll = async (_req: Request, res: Response) => {
    try {
      const data = await this.service.getAll();
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  getById = async (req: Request, res: Response) => {
    try {
      const data = await this.service.getById(Number(req.params.id));
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  create = async (req: Request, res: Response) => {
    const { stallId, name, price, isAvailable } = req.body ?? {};
    if (!Number.isInteger(stallId) || !name || !Number.isInteger(price) || price < 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'stallId (angka), name, dan price (angka >= 0) wajib diisi',
      });
    }
    try {
      const actor = getUser(req);
      const meta = extractRequestMeta(req);
      const data = await this.service.create({ stallId, name, price, isAvailable }, actor, meta);
      return res.status(201).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  update = async (req: Request, res: Response) => {
    try {
      const actor = getUser(req);
      const meta = extractRequestMeta(req);
      const data = await this.service.update(Number(req.params.id), req.body ?? {}, actor, meta);
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      const actor = getUser(req);
      const meta = extractRequestMeta(req);
      const data = await this.service.remove(Number(req.params.id), actor, meta);
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };
}
