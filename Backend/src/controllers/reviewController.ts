// src/controllers/reviewController.ts
import type { Request, Response } from 'express';
import { ReviewService } from '../services/reviewService.ts';
import { getUser } from '../middlewares/auth.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { IdParam } from '../schemas/stallSchema.ts';
import type { CreateReviewInput, ReviewQuery } from '../schemas/reviewSchema.ts';

/**
 * `req.user` dibaca lewat `getUser()` — bukan `req.user!.id`.
 * Kalau `authenticate` somehow tidak terpasang, yang muncul adalah 401 yang
 * jelas, bukan error `undefined` yang sulit ditelusuri.
 */
export class ReviewController {
  private reviewService: ReviewService;

  constructor(reviewService: ReviewService = new ReviewService()) {
    this.reviewService = reviewService;
  }

  getAll = async (_req: Request, res: Response): Promise<void> => {
    const { stallId } = getValidated<ReviewQuery>(res, 'query');
    const data = await this.reviewService.getAll(stallId);
    res.status(200).json({ status: 'success', data });
  };

  getById = async (_req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, 'params');
    const data = await this.reviewService.getById(id);
    res.status(200).json({ status: 'success', data });
  };

  createReview = async (req: Request, res: Response): Promise<void> => {
    const { id: stallId } = getValidated<IdParam>(res, 'params');
    const body = getValidated<CreateReviewInput>(res, 'body');

    // Identitas penulis SELALU dari token, tidak pernah dari body.
    const { id: userId } = getUser(req);

    const data = await this.reviewService.createReview(stallId, userId, body);
    res.status(201).json({ status: 'success', data });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    const { id } = getValidated<IdParam>(res, 'params');
    const data = await this.reviewService.remove(id, getUser(req));
    res.status(200).json({ status: 'success', data });
  };
}