import { apiGet, apiPost } from '@/services/http';
import { clearLoginToken, getRefreshToken, saveLoginToken, saveRefreshedLoginToken } from '@/utils/token';
import type { ApiResult } from '@/types/api';
import type { CurrentUser } from '@/types/api';
import { toLoginToken, toUserAccount } from '@/services/adapters';

const CONSOLE_CLIENT_ID = 'user-center-console';
let refreshPromise: Promise<string | null> | undefined;

export type LoginParams = {
  username: string;
  password: string;
  clientId?: string;
};

export async function loginByPassword(params: LoginParams) {
  const token = await apiPost<any>('/api/v1/auth/login', {
    username: params.username,
    password: params.password,
    clientId: params.clientId || CONSOLE_CLIENT_ID,
  });
  const normalized = toLoginToken(token);
  saveLoginToken(normalized);
  return normalized;
}

async function doRefreshAccessToken(refreshToken: string) {
  const response = await fetch('/api/v1/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      clientId: CONSOLE_CLIENT_ID,
      refreshToken,
    }),
  });
  if (!response.ok) {
    clearLoginToken();
    return null;
  }
  const result = (await response.json()) as ApiResult<any>;
  if (result.success === false || (result.code && result.code !== 'OK') || !result.data) {
    clearLoginToken();
    return null;
  }
  return saveRefreshedLoginToken(result.data)?.accessToken || null;
}

export async function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return null;
  }
  if (!refreshPromise) {
    refreshPromise = doRefreshAccessToken(refreshToken).finally(() => {
      refreshPromise = undefined;
    });
  }
  return refreshPromise;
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
