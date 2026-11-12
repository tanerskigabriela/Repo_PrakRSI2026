import type { Request, Response } from 'express';
import { LikeService } from '../services/likeService.ts';

export class LikeController {
  private service = new LikeService();

  private handleError(res: Response, error: unknown): Response {
    console.error(error);
    if (error instanceof Error && error.message === 'LIKE_NOT_FOUND') {
      return res.status(404).json({ status: 'fail', message: 'Like tidak ditemukan' });
    }
    const detail = error instanceof Error ? `${error.message} ${String((error as any).cause ?? '')}` : '';
    if (detail.includes('UQ_LIKES_review_user')) {
      return res.status(409).json({ status: 'fail', message: 'User ini sudah me-like review tersebut' });
    }
    if (detail.includes('FOREIGN KEY')) {
      return res.status(400).json({ status: 'fail', message: 'Review (reviewId) atau user (userId) tidak ditemukan' });
    }
    return res.status(500).json({ status: 'error', message: 'Terjadi kesalahan pada server' });
  }

  create = async (req: Request, res: Response) => {
    const { reviewId, userId } = req.body ?? {};
    if (!Number.isInteger(reviewId) || !Number.isInteger(userId)) {
      return res.status(400).json({
        status: 'fail',
        message: 'reviewId dan userId (angka) wajib diisi',
      });
    }
    try {
      const data = await this.service.create(reviewId, userId);
      return res.status(201).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };

  remove = async (req: Request, res: Response) => {
    try {
      const data = await this.service.remove(Number(req.params.id));
      return res.status(200).json({ status: 'success', data });
    } catch (error) {
      return this.handleError(res, error);
    }
  };
}