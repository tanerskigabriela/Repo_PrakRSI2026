// src/routes/userRouter.ts
import { Router } from 'express';
import { UserController } from '../controllers/userController.ts';
import { validate } from '../middlewares/validate.ts';
import { authenticate } from '../middlewares/auth.ts';
import { authorize } from '../middlewares/authorize.ts';
import { createUserSchema } from '../schemas/authSchema.ts';

const userRouter = Router();
const userController = new UserController();

// Manajemen user: khusus admin (pendaftaran mandiri lewat POST /auth/register).
userRouter.get('/', authenticate, authorize('admin'), userController.getUsers);
userRouter.post(
  '/',
  authenticate,
  authorize('admin'),
  validate(createUserSchema, 'body'),
  userController.createUser,
);

export { userRouter };