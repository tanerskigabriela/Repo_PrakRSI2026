import { Router } from 'express';
import { MenuItemController } from '../controllers/menuItemController.ts';
import { authenticate } from '../middlewares/auth.ts';
import { authorize } from '../middlewares/authorize.ts';

const menuItemRouter = Router();
const controller = new MenuItemController();

menuItemRouter.get('/', (req, res) => controller.getAll(req, res));
menuItemRouter.get('/:id', (req, res) => controller.getById(req, res));
menuItemRouter.post('/', authenticate, authorize('owner', 'admin'), (req, res) => controller.create(req, res));
menuItemRouter.put('/:id', authenticate, authorize('owner', 'admin'), (req, res) => controller.update(req, res));
menuItemRouter.delete('/:id', authenticate, authorize('owner', 'admin'), (req, res) => controller.remove(req, res));

export { menuItemRouter };
