export type UserRole = 'admin' | 'owner' | 'customer';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthSession {
  token: string;
  tokenType: string;
  expiresIn: string;
  user: User;
}

export interface Stall {
  id: number;
  ownerId: number;
  name: string;
  category: string | null;
  location: string | null;
  description: string | null;
  avgRating: number;
  reviewCount: number;
  isPopular: boolean;
}

export interface StallInput {
  name: string;
  category: string | null;
  location: string | null;
  description: string | null;
}

export interface StallQuery {
  search?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ApiSuccess<T> {
  status: 'success';
  data: T;
}

export interface ApiListSuccess<T> extends ApiSuccess<T[]> {
  meta: PageMeta;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  status: 'fail' | 'error';
  message: string;
  errors?: ApiFieldError[];
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export type AuditLogMetadata = Record<string, unknown> | string | null;

export interface AuditLogItem {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  action: string;
  targetTable: string;
  targetId: number;
  metadata: AuditLogMetadata;
  createdAt: string | null;
}

export interface AuditLogPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditLogListData {
  items: AuditLogItem[];
  pagination: AuditLogPagination;
}

export interface AuditLogQuery {
  page?: number;
  pageSize?: number;
  action?: string;
  targetTable?: string;
  targetId?: string | number;
  userId?: string | number;
  from?: string;
  to?: string;
}
