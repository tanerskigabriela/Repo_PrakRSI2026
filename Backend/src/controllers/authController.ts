// src/controllers/authController.ts
import type { Request, Response } from 'express';
import { AuthService } from '../services/authService.ts';
import { getUser } from '../middlewares/auth.ts';
import { getValidated } from '../middlewares/validate.ts';
import { extractRequestMeta } from '../utils/requestMeta.ts';
import type { LoginInput, RegisterInput } from '../schemas/authSchema.ts';

/**
 * Register & login sengaja TIDAK memakai token apa pun — justru di endpoint
 * inilah token dibuat. Error apa pun yang dilempar (email bentrok, password
 * salah) diteruskan Express ke errorHandler.
 */
export class AuthController {
  private authService: AuthService;

  constructor(authService: AuthService = new AuthService()) {
    this.authService = authService;
  }

  register = async (_req: Request, res: Response): Promise<void> => {
    const body = getValidated<RegisterInput>(res, 'body');
    const user = await this.authService.register(body);
    res.status(201).json({ status: 'success', data: { user } });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const body = getValidated<LoginInput>(res, 'body');
    const meta = extractRequestMeta(req);
    const data = await this.authService.login(body, meta);
    res.status(200).json({ status: 'success', data });
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const user = getUser(req);
    const meta = extractRequestMeta(req);
    await this.authService.logout(user, meta);
    res.status(200).json({ status: 'success', message: 'Logout berhasil' });
  };

  /**
   * Endpoint terlindungi paling sederhana: membalas apa yang ada di token.
   * Tidak ada query database sama sekali (lihat ProfileController.getProfile
   * untuk versi yang memuat ulang data dari database).
   */
  getMe = async (req: Request, res: Response): Promise<void> => {
    const user = getUser(req);
    res.status(200).json({ status: 'success', data: user });
  };
}
