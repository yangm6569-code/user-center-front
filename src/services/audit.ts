import { apiGet } from '@/services/http';
import type { AuditEvent, PageResult } from '@/types/api';
import { toAuditEvent, toPage } from '@/services/adapters';

export type AuditQuery = {
  page?: number;
  size?: number;
  targetId?: string;
};

export function pageLoginEvents(params: AuditQuery) {
  return apiGet<any>('/api/v1/audit/login-events', { ...params, pageSize: params.size }).then((result) => toPage(result, (item) => toAuditEvent(item, 'LOGIN')));
}

export function pageAdminEvents(params: AuditQuery) {
  return apiGet<any>('/api/v1/audit/admin-events', { ...params, pageSize: params.size }).then((result) => toPage(result, (item) => toAuditEvent(item, 'ADMIN')));
}

export function pageTokenEvents(params: AuditQuery) {
  return apiGet<any>('/api/v1/audit/token-events', { ...params, pageSize: params.size }).then((result) => toPage(result, (item) => toAuditEvent(item, 'TOKEN')));
}

export function pagePermissionEvents(params: AuditQuery) {
  return apiGet<any>('/api/v1/audit/permission-events', { ...params, pageSize: params.size }).then((result) => toPage(result, (item) => toAuditEvent(item, 'PERMISSION')));
}
