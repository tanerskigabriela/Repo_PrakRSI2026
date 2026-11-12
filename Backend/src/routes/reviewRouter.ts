// src/routes/reviewRouter.ts
import { Router } from 'express';
import { ReviewController } from '../controllers/reviewController.ts';
import { validate } from '../middlewares/validate.ts';
import { authenticate } from '../middlewares/auth.ts';
import { idParamSchema } from '../schemas/stallSchema.ts';
import { reviewQuerySchema } from '../schemas/reviewSchema.ts';

const reviewRouter = Router();
const controller = new ReviewController();

// Membuat review lewat POST /stalls/:id/reviews (lihat stallRouter): penulis dari token.
// Route lama POST /reviews dihapus karena membaca userId dari body.

// Publik
reviewRouter.get('/', validate(reviewQuerySchema, 'query'), controller.getAll);
reviewRouter.get('/:id', validate(idParamSchema, 'params'), controller.getById);

// Login: penulis review (atau admin). Kepemilikan dicek di service -> 403.
reviewRouter.delete('/:id', authenticate, validate(idParamSchema, 'params'), controller.remove);

export { reviewRouter };