import type { LoginToken } from '@/types/api';

const ACCESS_TOKEN_KEY = 'user-center.access-token';
const REFRESH_TOKEN_KEY = 'user-center.refresh-token';
const USER_KEY = 'user-center.user';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveLoginToken(token: LoginToken) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, token.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(token.user));
}

export function clearLoginToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
