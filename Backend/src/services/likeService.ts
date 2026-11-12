import { LikeRepository } from '../repositories/likeRepository.ts';

export class LikeService {
  private repo = new LikeRepository();

  async create(reviewId: number, userId: number) {
    const row = await this.repo.create(reviewId, userId);
    return row!;
  }

  async remove(id: number) {
    const row = await this.repo.remove(id);
    if (!row) throw new Error('LIKE_NOT_FOUND');
    return row;
  }
}