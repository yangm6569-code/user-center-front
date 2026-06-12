import { apiDelete, apiGet, apiPost, apiPut } from '@/services/http';
import type { AccountType, LoginSession, PageResult, UserAccount, UserStatus } from '@/types/api';
import { toPage, toSession, toUserAccount } from '@/services/adapters';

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
  id: string;
};

export function pageUsers(params: UserQuery) {
  return apiGet<any>('/api/v1/users', {
    page: params.page,
    pageSize: params.size,
    keyword: params.keyword,
    status: params.status,
  }).then((result) => toPage(result, toUserAccount));
}

export function getUserDetail(id: string) {
  return apiGet<any>(`/api/v1/users/${id}`).then(toUserAccount);
}

export function createUser(data: CreateUserParams) {
  return apiPost<any>('/api/v1/users', {
    username: data.username,
    displayName: data.displayName,
    employeeNo: data.employeeNo,
    email: data.email,
    phone: data.phone,
    accountType: data.accountType.toLowerCase(),
    factoryCode: data.factoryCode,
    departmentCode: data.departmentCode,
    orgUnitIds: [],
    initialPassword: data.password,
    forceChangePassword: !data.active,
  });
}

export function updateUser(data: UpdateUserParams) {
  return apiPut<any>(`/api/v1/users/${data.id}`, {
    displayName: data.displayName,
    email: data.email,
    phone: data.phone,
    factoryCode: data.factoryCode,
    departmentCode: data.departmentCode,
    orgUnitIds: [],
    attributes: {},
  });
}

export function disableUser(id: string) {
  return apiPost<string>(`/api/v1/users/${id}/disable`, { reason: '管理员操作' });
}

export function enableUser(id: string) {
  return apiPost<string>(`/api/v1/users/${id}/enable`, { reason: '管理员操作' });
}

export function freezeUser(id: string, freezeUntil: string, reason: string) {
  return apiPost<string>(`/api/v1/users/${id}/freeze`, { freezeUntil, freezeReason: reason });
}

export function unfreezeUser(id: string) {
  return apiPost<string>(`/api/v1/users/${id}/unfreeze`, { reason: '管理员解除冻结' });
}

export function resetPassword(id: string, newPassword: string) {
  return apiPost<string>(`/api/v1/users/${id}/reset-password`, {
    mode: 'temporary',
    temporaryPassword: newPassword,
    forceChangePassword: true,
    reason: '管理员重置密码',
  });
}

export function archiveUser(id: string, reason?: string) {
  return apiPost<string>(`/api/v1/users/${id}/archive`, { archiveReason: reason || '管理员归档' });
}

export function listUserSessions(id: string) {
  return apiGet<any>(`/api/v1/users/${id}/sessions`).then((items: any[]) => items.map(toSession));
}

export function revokeUserSession(userId: string, sessionId: string) {
  return apiDelete<string>(`/api/v1/users/${userId}/sessions/${sessionId}`);
}
