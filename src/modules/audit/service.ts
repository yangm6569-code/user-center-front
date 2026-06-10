import { apiGet } from '@/services/http';
import type { AuditEvent, PageResult } from '@/types/api';

export type AuditQuery = {
  page?: number;
  size?: number;
  targetId?: number;
};

export function pageLoginEvents(params: AuditQuery) {
  return apiGet<PageResult<AuditEvent>>('/api/user-center/audit/login-events', params);
}

export function pageAdminEvents(params: AuditQuery) {
  return apiGet<PageResult<AuditEvent>>('/api/user-center/audit/admin-events', params);
}

export function pageTokenEvents(params: AuditQuery) {
  return apiGet<PageResult<AuditEvent>>('/api/user-center/audit/token-events', params);
}

export function pagePermissionEvents(params: AuditQuery) {
  return apiGet<PageResult<AuditEvent>>('/api/user-center/audit/permission-events', params);
}
