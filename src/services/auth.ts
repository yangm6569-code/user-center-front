import { apiGet, apiPost } from '@/services/http';
import { clearLoginToken, getRefreshToken, saveLoginToken } from '@/utils/token';
import type { CurrentUser, LoginToken } from '@/types/api';
import { toLoginToken, toUserAccount } from '@/services/adapters';

export type LoginParams = {
  username: string;
  password: string;
  clientId?: string;
};

export async function loginByPassword(params: LoginParams) {
  const token = await apiPost<any>('/api/v1/auth/login', {
    username: params.username,
    password: params.password,
    clientId: params.clientId || 'user-center-console',
  });
  const normalized = toLoginToken(token);
  saveLoginToken(normalized);
  return normalized;
}

export async function currentUser() {
  const me = await apiGet<any>('/api/v1/auth/me');
  const user = toUserAccount({
    id: me.id,
    username: me.username,
    displayName: me.displayName,
    employeeNo: me.employeeNo,
    email: me.email,
    phone: me.phone,
    status: me.status,
    accountType: me.accountType,
    factoryCode: me.factoryCode,
    departmentCode: me.departmentCode,
    createdAt: new Date().toISOString(),
  });
  return { user, roles: [], permissions: [] } as CurrentUser;
}

export async function logout() {
  const refreshToken = getRefreshToken();
  await apiPost<string>('/api/v1/auth/logout', refreshToken ? { refreshToken } : undefined).catch(() => undefined);
  clearLoginToken();
}
