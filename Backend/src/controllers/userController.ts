// src/controllers/userController.ts
import type { Request, Response } from 'express';
import { UserService } from '../services/userService.ts';
import { getValidated } from '../middlewares/validate.ts';
import type { CreateUserInput } from '../schemas/authSchema.ts';

export class UserController {
  private userService = new UserService();

  getUsers = async (_req: Request, res: Response): Promise<void> => {
    const data = await this.userService.getAllUsers();
    res.status(200).json({ status: 'success', data });
  };

  createUser = async (_req: Request, res: Response): Promise<void> => {
    const user = await this.userService.createUser(getValidated<CreateUserInput>(res, 'body'));
    res.status(201).json({ status: 'success', data: user });
  };
}