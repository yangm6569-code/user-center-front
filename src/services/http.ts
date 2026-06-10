import { request } from '@umijs/max';
import type { ApiResult } from '@/types/api';

export async function apiGet<T>(url: string, params?: Record<string, unknown>) {
  return unwrap<T>(await request<ApiResult<T>>(url, { method: 'GET', params }));
}

export async function apiPost<T>(url: string, data?: unknown, params?: Record<string, unknown>) {
  return unwrap<T>(await request<ApiResult<T>>(url, { method: 'POST', data, params }));
}

export async function apiPut<T>(url: string, data?: unknown) {
  return unwrap<T>(await request<ApiResult<T>>(url, { method: 'PUT', data }));
}

export async function apiDelete<T>(url: string, params?: Record<string, unknown>, data?: unknown) {
  return unwrap<T>(await request<ApiResult<T>>(url, { method: 'DELETE', params, data }));
}

function unwrap<T>(result: ApiResult<T>) {
  if (!result.success) {
    throw new Error(result.error?.detail || result.message || '请求失败');
  }
  return result.data as T;
}
