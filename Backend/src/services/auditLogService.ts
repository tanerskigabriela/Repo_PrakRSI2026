import { AuditLogRepository, type CreateAuditLogInput } from '../repositories/auditLogRepository.ts';

export class AuditLogService {
  private repo = new AuditLogRepository();

  getAll() {
    return this.repo.findAll();
  }

  create(input: CreateAuditLogInput) {
    return this.repo.create(input);
  }
}