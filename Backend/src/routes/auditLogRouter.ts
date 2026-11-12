import { Router } from 'express';
import { AuditLogController } from '../controllers/auditLogController.ts';

const auditLogRouter = Router();
const controller = new AuditLogController();

auditLogRouter.get('/', (req, res) => controller.getAll(req, res));
auditLogRouter.post('/', (req, res) => controller.create(req, res));

export { auditLogRouter };