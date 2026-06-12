import { apiDelete, apiGet, apiPost } from '@/services/http';
import { toPage, toPermission, toRole, toUserAccount } from '@/services/adapters';
import type {
  AccessApplication,
  Permission,
  PermissionEffect,
  PolicyType,
  ResourceType,
  Role,
  RoleScope,
  UserAuthorizationDetail,
} from '@/types/api';

export type CreateRoleParams = {
  code: string;
  name: string;
  description?: string;
  scope: RoleScope;
  applicationId?: string;
};

export type AssignRoleParams = {
  roleId: string;
  expiresAt?: string;
  reason?: string;
};

export type EffectivePermission = {
  userId: string;
  roles: Role[];
  permissions: Permission[];
};

export type CreateResourceParams = {
  applicationId: string;
  resourceCode: string;
  resourceType: ResourceType;
  name: string;
  parentId?: string;
  attributes?: Record<string, unknown>;
};

export type CreatePolicyParams = {
  applicationId: string;
  code: string;
  name: string;
  policyType: PolicyType;
  rule?: Record<string, unknown>;
};

export type CreatePermissionParams = {
  roleId: string;
  resourceId: string;
  scope: string;
  policyId?: number;
  effect: PermissionEffect;
};

export function listRoles() {
  return apiGet<any>('/api/v1/roles', { page: 1, pageSize: 200 }).then((result) => result.items.map(toRole));
}

export function createRole(data: CreateRoleParams) {
  return apiPost<any>('/api/v1/roles', {
    appId: data.applicationId,
    roleCode: data.code,
    roleName: data.name,
    roleType: data.scope === 'PLATFORM' ? 'platform' : 'app',
    description: data.description,
    enabled: true,
  }).then(toRole);
}

export function assignUserRole(userId: string, data: AssignRoleParams) {
  return apiPost<string>(`/api/v1/users/${userId}/roles`, {
    roleIds: [data.roleId],
    effectiveTo: data.expiresAt,
    reason: data.reason || '管理员授权',
  });
}

export function unassignUserRole(userId: string, roleId: string) {
  return apiDelete<string>(`/api/v1/users/${userId}/roles/${roleId}`);
}

export function assignGroupRole(groupId: string, roleId: string) {
  return apiPost<string>(`/api/v1/org-units/${groupId}/roles`, { roleIds: [roleId], mode: 'append' });
}

export function getCurrentEffectivePermission() {
  return apiGet<any>('/api/v1/permissions/effective', { appId: 'user-center-console' }).then((result) => ({
    userId: result.userId,
    roles: (result.roles || []).map((code: string) => ({ id: code, code, name: code, scope: 'APPLICATION' })),
    permissions: (result.permissions || []).map((code: string) => toPermission({ id: code, permissionCode: code, appId: result.appId })),
  }));
}

export function getUserEffectivePermission(userId: string) {
  return apiGet<any>(`/api/v1/users/${userId}/permissions/effective`, { appId: 'user-center-console' }).then((result) => ({
    userId: result.userId,
    roles: (result.roles || []).map((code: string) => ({ id: code, code, name: code, scope: 'APPLICATION' })),
    permissions: (result.permissions || []).map((code: string) => toPermission({ id: code, permissionCode: code, appId: result.appId })),
  }));
}

export async function getUserAuthorizationDetail(userId: string) {
  const [user, effective] = await Promise.all([
    apiGet<any>(`/api/v1/users/${userId}`),
    getUserEffectivePermission(userId).catch(() => ({ userId, roles: [], permissions: [] })),
  ]);
  return {
    userId,
    groups: [],
    directRoles: (user.roles || effective.roles || []).map((role: any) => {
      const normalized = typeof role === 'string' ? { id: role, code: role, name: role, scope: 'APPLICATION' as const } : toRole(role);
      return { role: normalized, source: 'USER' as const, inherited: false };
    }),
    groupRoles: [],
    effectiveRoles: effective.roles,
    permissions: effective.permissions,
  };
}

export function createResource(data: CreateResourceParams) {
  return apiPost<string>('/api/v1/resources', {
    appId: data.applicationId,
    parentId: data.parentId,
    resourceCode: data.resourceCode,
    resourceName: data.name,
    resourceType: data.resourceType.toLowerCase(),
    attributes: data.attributes || {},
  });
}

export function createPolicy(data: CreatePolicyParams) {
  return Promise.resolve(JSON.stringify(data));
}

export function createPermission(data: CreatePermissionParams) {
  return apiPost<string>('/api/v1/permissions', {
    appId: 'user-center-console',
    resourceId: data.resourceId,
    permissionCode: data.scope,
    permissionName: data.scope,
    action: data.scope,
  });
}

export type AuthorizationReferenceData = {
  applications: AccessApplication[];
  roles: Role[];
};
