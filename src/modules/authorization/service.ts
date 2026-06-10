import { apiDelete, apiGet, apiPost } from '@/services/http';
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
  applicationId?: number;
};

export type AssignRoleParams = {
  roleId: number;
  expiresAt?: string;
  reason?: string;
};

export type EffectivePermission = {
  userId: number;
  roles: Role[];
  permissions: Permission[];
};

export type CreateResourceParams = {
  applicationId: number;
  resourceCode: string;
  resourceType: ResourceType;
  name: string;
  parentId?: number;
  attributes?: Record<string, unknown>;
};

export type CreatePolicyParams = {
  applicationId: number;
  code: string;
  name: string;
  policyType: PolicyType;
  rule?: Record<string, unknown>;
};

export type CreatePermissionParams = {
  roleId: number;
  resourceId: number;
  scope: string;
  policyId?: number;
  effect: PermissionEffect;
};

export function listRoles() {
  return apiGet<Role[]>('/api/user-center/authorization/roles');
}

export function createRole(data: CreateRoleParams) {
  return apiPost<Role>('/api/user-center/authorization/roles', data);
}

export function assignUserRole(userId: number, data: AssignRoleParams) {
  return apiPost<string>('/api/user-center/authorization/user-roles', data, { userId });
}

export function unassignUserRole(userId: number, roleId: number) {
  return apiDelete<string>('/api/user-center/authorization/user-roles', { userId, roleId });
}

export function assignGroupRole(groupId: number, roleId: number) {
  return apiPost<string>('/api/user-center/authorization/group-roles', undefined, { groupId, roleId });
}

export function getCurrentEffectivePermission() {
  return apiGet<EffectivePermission>('/api/user-center/authorization/effective');
}

export function getUserEffectivePermission(userId: number) {
  return apiGet<EffectivePermission>('/api/user-center/authorization/users/effective', { userId });
}

export function getUserAuthorizationDetail(userId: number) {
  return apiGet<UserAuthorizationDetail>('/api/user-center/authorization/users/detail', { userId });
}

export function createResource(data: CreateResourceParams) {
  return apiPost<string>('/api/user-center/authorization/resources', data);
}

export function createPolicy(data: CreatePolicyParams) {
  return apiPost<string>('/api/user-center/authorization/policies', data);
}

export function createPermission(data: CreatePermissionParams) {
  return apiPost<string>('/api/user-center/authorization/permissions', data);
}

export type AuthorizationReferenceData = {
  applications: AccessApplication[];
  roles: Role[];
};
