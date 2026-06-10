import { apiDelete, apiGet, apiPost, apiPut } from '@/services/http';
import type { AccountType, LoginSession, PageResult, UserAccount, UserStatus } from '@/types/api';

export type UserQuery = {
  page?: number;
  size?: number;
  keyword?: string;
  status?: UserStatus;
};

export type CreateUserParams = {
  username: string;
  email?: string;
  phone?: string;
  displayName: string;
  password: string;
  accountType: AccountType;
  employeeNo?: string;
  factoryCode?: string;
  departmentCode?: string;
  positionCode?: string;
  active: boolean;
};

export type UpdateUserParams = Partial<Omit<CreateUserParams, 'password' | 'active'>> & {
  id: number;
};

export function pageUsers(params: UserQuery) {
  return apiGet<PageResult<UserAccount>>('/api/user-center/users/page', params);
}

export function getUserDetail(id: number) {
  return apiGet<UserAccount>('/api/user-center/users/detail', { id });
}

export function createUser(data: CreateUserParams) {
  return apiPost<number>('/api/user-center/users', data);
}

export function updateUser(data: UpdateUserParams) {
  return apiPut<string>('/api/user-center/users', data);
}

export function disableUser(id: number) {
  return apiPost<string>('/api/user-center/users/disable', undefined, { id });
}

export function enableUser(id: number) {
  return apiPost<string>('/api/user-center/users/enable', undefined, { id });
}

export function freezeUser(id: number, freezeUntil: string, reason: string) {
  return apiPost<string>('/api/user-center/users/freeze', { freezeUntil, reason }, { id });
}

export function unfreezeUser(id: number) {
  return apiPost<string>('/api/user-center/users/unfreeze', undefined, { id });
}

export function resetPassword(id: number, newPassword: string) {
  return apiPost<string>('/api/user-center/users/reset-password', { newPassword }, { id });
}

export function archiveUser(id: number, reason?: string) {
  return apiDelete<string>('/api/user-center/users', { id }, { reason });
}

export function listUserSessions(id: number) {
  return apiGet<LoginSession[]>('/api/user-center/users/sessions', { id });
}

export function revokeUserSession(userId: number, sessionId: number) {
  return apiDelete<string>('/api/user-center/users/sessions', { userId, sessionId });
}
