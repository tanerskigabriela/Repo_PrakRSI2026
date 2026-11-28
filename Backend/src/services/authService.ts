// src/services/authService.ts
import bcrypt from 'bcryptjs';
import { UserRepository } from '../repositories/userRepository.ts';
import { AuditLogService } from './auditLogService.ts';
import { signToken, type AuthUser } from './tokenService.ts';
import { AppError } from '../errors/AppError.ts';
import { UnauthorizedError } from '../errors/UnauthorizedError.ts';
import type { LoginInput, RegisterInput } from '../schemas/authSchema.ts';
import type { AuthUserDto, LoginResponseDto } from '../dtos/authDto.ts';
import type { RequestAuditMeta } from '../utils/requestMeta.ts';

type UserRow = NonNullable<Awaited<ReturnType<UserRepository['findByEmail']>>>;

/** Biaya bcrypt: jumlah iterasi hashing. Makin besar = makin lambat & aman. */
export function getSaltRounds(): number {
  return Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
}

export class AuthService {
  private userRepository: UserRepository;
  private auditLogService: AuditLogService;

  constructor(
    userRepository: UserRepository = new UserRepository(),
    auditLogService: AuditLogService = new AuditLogService(),
  ) {
    this.userRepository = userRepository;
    this.auditLogService = auditLogService;
  }

  // Mapping row DB -> DTO. Perhatikan passwordHash SENGAJA tidak ikut,
  // itulah gunanya DTO: bentuk respons API tidak sama dengan bentuk tabel.
  private toDto(row: UserRow): AuthUserDto {
    return { id: row.id, name: row.name, email: row.email, role: row.role };
  }

  async register(input: RegisterInput): Promise<AuthUserDto> {
    const existing = await this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'Email sudah terdaftar');
    }

    // Password di-hash dengan salt acak. Password asli tidak pernah disimpan
    // dan tidak pernah dikembalikan ke client.
    const passwordHash = await bcrypt.hash(input.password, getSaltRounds());

    const row = await this.userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      // Role ditentukan server, bukan client. Pendaftaran mandiri = customer.
      role: 'customer',
    });
    if (!row) throw new AppError(500, 'User gagal dibuat');

    return this.toDto(row);
  }

  async login(input: LoginInput, meta?: RequestAuditMeta): Promise<LoginResponseDto> {
    const row = await this.userRepository.findByEmail(input.email);

    // Pesan sengaja sama untuk "email tidak terdaftar" dan "password salah",
    // supaya penyerang tidak bisa menebak email mana yang memang terdaftar.
    if (!row) throw new UnauthorizedError('Email atau password salah');

    const passwordValid = await bcrypt.compare(input.password, row.passwordHash);
    if (!passwordValid) {
      // Catat kegagalan login (best-effort, tanpa password/token/cookie)
      await this.auditLogService.recordBestEffort({
        userId: row.id,
        action: 'LOGIN',
        targetTable: 'USERS',
        targetId: row.id,
        metadata: {
          role: row.role,
          ip_address: meta?.ip_address ?? 'unknown',
          user_agent: meta?.user_agent ?? 'unknown',
          result: 'failed',
        },
      });
      throw new UnauthorizedError('Email atau password salah');
    }

    const user: AuthUser = this.toDto(row);

    // Audit LOGIN bersifat best-effort: kegagalan menulis audit tidak menggagalkan login.
    await this.auditLogService.recordBestEffort({
      userId: user.id,
      action: 'LOGIN',
      targetTable: 'USERS',
      targetId: user.id,
      metadata: {
        role: user.role,
        ip_address: meta?.ip_address ?? 'unknown',
        user_agent: meta?.user_agent ?? 'unknown',
        result: 'success',
      },
    });

    return {
      token: signToken(user),
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '2h',
      user,
    };
  }

  async logout(user: AuthUser, meta?: RequestAuditMeta): Promise<void> {
    // Audit LOGOUT bersifat best-effort: kegagalan menulis audit tidak menggagalkan logout.
    await this.auditLogService.recordBestEffort({
      userId: user.id,
      action: 'LOGOUT',
      targetTable: 'USERS',
      targetId: user.id,
      metadata: {
        role: user.role,
        ip_address: meta?.ip_address ?? 'unknown',
        user_agent: meta?.user_agent ?? 'unknown',
        result: 'success',
      },
    });
  }
}
