import { FlagRepository } from '../repositories/flagRepository.ts';

export class FlagService {
  private repo = new FlagRepository();

  getAll(status?: string) {
    return this.repo.findAll(status);
  }

  async updateStatus(id: number, status: string) {
    const row = await this.repo.updateStatus(id, status);
    if (!row) throw new Error('FLAG_NOT_FOUND');
    return row;
  }
}