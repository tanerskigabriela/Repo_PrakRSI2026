import { apiRequest } from './client';
import type {
  ApiSuccess,
  AuditLogItem,
  AuditLogListData,
  AuditLogQuery,
} from '../types';

export async function getAuditLogs(
  query: AuditLogQuery = {},
  signal?: AbortSignal,
): Promise<AuditLogListData> {
  const response = await apiRequest<ApiSuccess<AuditLogListData>>('/audit-logs', {
    query: {
      page: query.page,
      pageSize: query.pageSize,
      action: query.action,
      targetTable: query.targetTable,
      targetId: query.targetId,
      userId: query.userId,
      from: query.from,
      to: query.to,
    },
    signal,
  });

  return response.data;
}

export async function getAuditLogById(
  id: number,
  signal?: AbortSignal,
): Promise<AuditLogItem> {
  const response = await apiRequest<ApiSuccess<AuditLogItem>>(`/audit-logs/${id}`, {
    signal,
  });

  return response.data;
}
