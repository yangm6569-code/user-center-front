import { apiGet, apiPost } from '@/services/http';
import { clearLoginToken, getRefreshToken, saveLoginToken } from '@/services/token';
import type { CurrentUser, LoginToken } from '@/types/api';

export type LoginParams = {
  username: string;
  password: string;
  clientId?: string;
};

export async function loginByPassword(params: LoginParams) {
  const token = await apiPost<LoginToken>('/api/user-center/auth/login/password', params);
  saveLoginToken(token);
  return token;
}

export async function currentUser() {
  return apiGet<CurrentUser>('/api/user-center/auth/me');
}

export async function logout() {
  const refreshToken = getRefreshToken();
  await apiPost<string>('/api/user-center/auth/logout', refreshToken ? { refreshToken } : undefined).catch(() => undefined);
  clearLoginToken();
}
