import { apiRequest } from './client';
import type {
  ApiSuccess,
  AuthSession,
  LoginInput,
  RegisterInput,
  User,
} from '../types';

export async function login(input: LoginInput): Promise<AuthSession> {
  const response = await apiRequest<ApiSuccess<AuthSession>>('/auth/login', {
    method: 'POST',
    body: input,
    auth: false,
  });

  return response.data;
}

export async function register(input: RegisterInput): Promise<User> {
  const response = await apiRequest<ApiSuccess<{ user: User }>>('/auth/register', {
    method: 'POST',
    body: input,
    auth: false,
  });

  return response.data.user;
}

export async function getMe(signal?: AbortSignal): Promise<User> {
  const response = await apiRequest<ApiSuccess<User>>('/auth/me', { signal });
  return response.data;
}

export async function logout(): Promise<void> {
  await apiRequest<{ status: 'success'; message: string }>('/auth/logout', {
    method: 'POST',
  });
}
