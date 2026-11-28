import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLogController.ts';
import { authenticate } from '../middlewares/auth.ts';
import { authorize } from '../middlewares/authorize.ts';
import { validate } from '../middlewares/validate.ts';
import { auditLogIdParamSchema, auditLogQuerySchema } from '../schemas/auditLogSchema.ts';

const auditLogRouter = Router();
const controller = new AuditLogController();

// Seluruh endpoint audit log hanya dapat diakses oleh role admin.
// Urutan middleware: authenticate (401) -> authorize('admin') (403) -> validate (400) -> controller.
auditLogRouter.get(
  '/',
  authenticate,
  authorize('admin'),
  validate(auditLogQuerySchema, 'query'),
  controller.getAll,
);

auditLogRouter.get(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(auditLogIdParamSchema, 'params'),
  controller.getById,
);

export { auditLogRouter };
