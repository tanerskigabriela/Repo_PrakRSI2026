// src/services/reviewService.ts
import { ReviewRepository } from '../repositories/reviewRepository.ts';
import { StallRepository } from '../repositories/stallRepository.ts';
import { AppError } from '../errors/AppError.ts';
import { ForbiddenError } from '../errors/ForbiddenError.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import type { CreateReviewInput } from '../schemas/reviewSchema.ts';
import type { AuthUser } from './tokenService.ts';

export class ReviewService {
  private reviewRepository: ReviewRepository;
  private stallRepository: StallRepository;

  constructor(
    reviewRepository: ReviewRepository = new ReviewRepository(),
    stallRepository: StallRepository = new StallRepository(),
  ) {
    this.reviewRepository = reviewRepository;
    this.stallRepository = stallRepository;
  }

  getAll(stallId?: number) {
    return this.reviewRepository.findAll(stallId);
  }

  async getById(id: number) {
    const row = await this.reviewRepository.findById(id);
    if (!row) throw new NotFoundError('Review tidak ditemukan');
    return row;
  }

  /**
   * `userId` datang dari parameter, bukan dari body — pemanggilnya (controller)
   * mengambilnya dari `req.user`. Service tidak pernah mempercayai input client
   * untuk keputusan soal siapa yang sedang bertindak.
   */
  async createReview(stallId: number, userId: number, input: CreateReviewInput) {
    const stall = await this.stallRepository.findById(stallId);
    if (!stall) throw new NotFoundError('Warung tidak ditemukan');

    const existing = await this.reviewRepository.findByStallAndUser(stallId, userId);
    if (existing) {
      throw new AppError(409, 'Kamu sudah pernah memberi review untuk warung ini');
    }

    // repository.create sekaligus memperbarui avg_rating & review_count warung.
    const created = await this.reviewRepository.create({
      stallId,
      userId,
      rating: input.rating,
      comment: input.comment ?? null,
    });
    if (!created) throw new AppError(500, 'Review gagal disimpan');

    // Ambil ulang supaya hasilnya sudah termasuk data user (JOIN).
    return this.getById(created.id);
  }

  /** Penulis review boleh menghapus review-nya sendiri; admin boleh menghapus review siapa pun. */
  async remove(id: number, user: AuthUser) {
    const review = await this.getById(id);
    if (user.role !== 'admin' && review.user.id !== user.id) {
      throw new ForbiddenError('Kamu hanya bisa menghapus review milikmu sendiri');
    }

    const row = await this.reviewRepository.remove(id);
    if (!row) throw new NotFoundError('Review tidak ditemukan');
    return row;
  }
}