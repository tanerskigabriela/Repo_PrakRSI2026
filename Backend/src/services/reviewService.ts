// src/services/reviewService.ts
import { getDb } from '../db/index.ts';
import { ReviewRepository } from '../repositories/reviewRepository.ts';
import { StallRepository } from '../repositories/stallRepository.ts';
import { AuditLogService } from './auditLogService.ts';
import { AppError } from '../errors/AppError.ts';
import { ForbiddenError } from '../errors/ForbiddenError.ts';
import { NotFoundError } from '../errors/NotFoundError.ts';
import type { CreateReviewInput } from '../schemas/reviewSchema.ts';
import type { AuthUser } from './tokenService.ts';
import type { RequestAuditMeta } from '../utils/requestMeta.ts';

export class ReviewService {
  private reviewRepository: ReviewRepository;
  private stallRepository: StallRepository;
  private auditLogService: AuditLogService;

  constructor(
    reviewRepository: ReviewRepository = new ReviewRepository(),
    stallRepository: StallRepository = new StallRepository(),
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.reviewRepository = reviewRepository;
    this.stallRepository = stallRepository;
    this.auditLogService = auditLogService;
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
   * mengambilnya dari `req.user`. Mutasi REVIEWS & audit CREATE_REVIEW
   * berada dalam satu transaksi yang sama.
   */
  async createReview(
    stallId: number,
    userId: number,
    input: CreateReviewInput,
    meta?: RequestAuditMeta,
  ) {
    const stall = await this.stallRepository.findById(stallId);
    if (!stall) throw new NotFoundError('Warung tidak ditemukan');

    const existing = await this.reviewRepository.findByStallAndUser(stallId, userId);
    if (existing) {
      throw new AppError(409, 'Kamu sudah pernah memberi review untuk warung ini');
    }

    const db = await getDb();
    const created = await db.transaction(async (tx) => {
      // repository.create sekaligus memperbarui avg_rating & review_count warung.
      const row = await this.reviewRepository.create(
        {
          stallId,
          userId,
          rating: input.rating,
          comment: input.comment ?? null,
        },
        tx,
      );
      if (!row) throw new AppError(500, 'Review gagal disimpan');

      await this.auditLogService.recordInTransaction(tx, {
        userId,
        action: 'CREATE_REVIEW',
        targetTable: 'REVIEWS',
        targetId: row.id,
        metadata: {
          stallId,
          rating: row.rating,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return row;
    });

    // Ambil ulang supaya hasilnya sudah termasuk data user (JOIN).
    return this.getById(created.id);
  }

  /** Penulis review boleh menghapus review-nya sendiri; admin boleh menghapus review siapa pun. */
  async remove(id: number, user: AuthUser, meta?: RequestAuditMeta) {
    const review = await this.getById(id);
    if (user.role !== 'admin' && review.user.id !== user.id) {
      throw new ForbiddenError('Kamu hanya bisa menghapus review milikmu sendiri');
    }

    const db = await getDb();
    const row = await db.transaction(async (tx) => {
      const deleted = await this.reviewRepository.remove(id, tx);
      if (!deleted) throw new NotFoundError('Review tidak ditemukan');

      await this.auditLogService.recordInTransaction(tx, {
        userId: user.id,
        action: 'DELETE_REVIEW',
        targetTable: 'REVIEWS',
        targetId: deleted.id,
        metadata: {
          stallId: deleted.stallId,
          rating: deleted.rating,
          reviewOwnerId: deleted.userId,
          ...(meta ? { ip_address: meta.ip_address, user_agent: meta.user_agent } : {}),
        },
      });

      return deleted;
    });

    return row;
  }
}
