// src/services/userService.ts
import bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/userRepository.ts';
import { getSaltRounds } from './authService.ts';
import { AppError } from '../errors/AppError.ts';
import type { CreateUserInput } from '../schemas/authSchema.ts';

export class UserService {
  private userRepository = new UserRepository();

  getAllUsers() {
    return this.userRepository.findAll();
  }

  async createUser(input: CreateUserInput) {
    if (await this.userRepository.findByEmail(input.email)) {
      throw new AppError(409, 'Email sudah terdaftar');
    }

    const row = await this.userRepository.create({
      name: input.name,
      email: input.email,
      // bcrypt, sama dengan register/login (sebelumnya scrypt buatan sendiri).
      passwordHash: await bcrypt.hash(input.password, getSaltRounds()),
      role: input.role,
    });
    // Buang passwordHash sebelum dikirim ke client
    const { passwordHash: _hash, ...safe } = row!;
    return safe;
  }
}