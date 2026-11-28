import type { Stall, User, UserRole } from '../types/index';

export function canCreateStall(user: User | null): boolean {
  return user?.role === 'admin' || user?.role === 'owner';
}

export function canEditStall(user: User | null, stall: Stall): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;

  return user.role === 'owner' && stall.ownerId === user.id;
}

export function canDeleteStall(user: User | null): boolean {
  return user?.role === 'admin';
}

export function canViewAuditLogs(user: User | null): boolean {
  return user?.role === 'admin';
}

export function roleLabel(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    admin: 'Admin',
    owner: 'Pemilik Warung',
    customer: 'Pelanggan',
  };

  return labels[role];
}
