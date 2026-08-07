import type { LoginToken } from '@/types/api';

const ACCESS_TOKEN_KEY = 'user-center.access-token';
const ACCESS_TOKEN_EXPIRES_AT_KEY = 'user-center.access-token-expires-at';
const REFRESH_TOKEN_KEY = 'user-center.refresh-token';
const REFRESH_TOKEN_EXPIRES_AT_KEY = 'user-center.refresh-token-expires-at';
const USER_KEY = 'user-center.user';
export const LOGIN_TOKEN_CHANGED_EVENT = 'user-center.login-token-changed';

function isExpired(value: string | null) {
  return !value || Number.isNaN(Date.parse(value)) || Date.parse(value) <= Date.now();
}

export function getAccessTokenExpiresAt() {
  return localStorage.getItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
}

export function getAccessTokenRemainingMs() {
  const expiresAt = getAccessTokenExpiresAt();
  if (!expiresAt || Number.isNaN(Date.parse(expiresAt))) {
    return 0;
  }
  return Math.max(Date.parse(expiresAt) - Date.now(), 0);
}

export function getStoredLoginUser() {
  const value = localStorage.getItem(USER_KEY);
  if (!value) {
    return undefined;
  }
  try {
    return JSON.parse(value) as LoginToken['user'];
  } catch {
    return undefined;
  }
}

export function clearLoginToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(ACCESS_TOKEN_EXPIRES_AT_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_EXPIRES_AT_KEY);
  localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event(LOGIN_TOKEN_CHANGED_EVENT));
}

export function getAccessToken() {
  if (isExpired(localStorage.getItem(ACCESS_TOKEN_EXPIRES_AT_KEY))) {
    clearLoginToken();
    return null;
  }
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken() {
  if (isExpired(localStorage.getItem(REFRESH_TOKEN_EXPIRES_AT_KEY))) {
    clearLoginToken();
    return null;
  }
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveLoginToken(token: LoginToken) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token.accessToken);
  localStorage.setItem(ACCESS_TOKEN_EXPIRES_AT_KEY, token.expiresAt);
  localStorage.setItem(REFRESH_TOKEN_KEY, token.refreshToken);
  localStorage.setItem(REFRESH_TOKEN_EXPIRES_AT_KEY, token.refreshExpiresAt);
  localStorage.setItem(USER_KEY, JSON.stringify(token.user));
  window.dispatchEvent(new Event(LOGIN_TOKEN_CHANGED_EVENT));
}

export function saveRefreshedLoginToken(raw: any) {
  const user = getStoredLoginUser();
  if (!user) {
    clearLoginToken();
    return undefined;
  }
  const token: LoginToken = {
    tokenType: raw.tokenType || 'Bearer',
    accessToken: raw.accessToken,
    expiresAt: new Date(Date.now() + (raw.expiresIn || 0) * 1000).toISOString(),
    refreshToken: raw.refreshToken,
    refreshExpiresAt: new Date(Date.now() + (raw.refreshExpiresIn || 0) * 1000).toISOString(),
    user,
    roles: [],
    permissions: [],
  };
  saveLoginToken(token);
  return token;
}
