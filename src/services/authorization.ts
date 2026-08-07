import { apiDelete, apiGet, apiPatch, apiPost } from '@/services/http';
import { flattenGroupTree, toAppResource, toGroupTree, toPermission, toRole } from '@/services/adapters';
import type {
  AccessApplication,
  AppResource,
  Group,
  Permission,
  ResourceType,
  Role,
  RoleScope,
} from '@/types/api';

export type CreateRoleParams = {
  domainId?: string;
  code: string;
  name: string;
  description?: string;
  scope: RoleScope;
  applicationId?: string;
};

export type UpdateRoleParams = {
  id: string;
  name?: string;
  description?: string;
  enabled?: boolean;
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
  domainId?: string;
  applicationId: string;
  businessDomainId?: string;
  resourceCode: string;
  resourceType: ResourceType;
  name: string;
  parentId?: string;
  path?: string;
  method?: string;
  attributes?: Record<string, unknown>;
};

export type UpdateResourceParams = {
  id: string;
  name?: string;
  path?: string;
  method?: string;
  attributes?: Record<string, unknown>;
  enabled?: boolean;
};

export type CreatePermissionParams = {
  domainId?: string;
  applicationId: string;
  businessDomainId?: string;
  resourceId: string;
  permissionCode: string;
  permissionName: string;
  action: string;
  description?: string;
};

export type UpdatePermissionParams = {
  id: string;
  permissionName?: string;
  action?: string;
  description?: string;
};

export type BindRolePermissionsParams = {
  roleId: string;
  permissionIds: string[];
  mode?: 'append' | 'replace';
  reason?: string;
};

export function listRoles(domainId?: string) {
  return apiGet<any>('/api/v1/roles', { page: 1, pageSize: 200, domainId }).then((result) => result.items.map(toRole));
}

export function createRole(data: CreateRoleParams) {
  return apiPost<any>('/api/v1/roles', {
    domainId: data.domainId,
    appId: data.applicationId,
    roleCode: data.code,
    roleName: data.name,
    roleType: data.scope === 'PLATFORM' ? 'platform' : 'app',
    description: data.description,
    enabled: true,
  }).then(toRole);
}

export function updateRole(data: UpdateRoleParams) {
  return apiPatch<any>(`/api/v1/roles/${data.id}`, {
    roleName: data.name,
    description: data.description,
    enabled: data.enabled,
  }).then(toRole);
}

export function deleteRole(id: string) {
  return apiDelete<void>(`/api/v1/roles/${id}`);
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

export function getCurrentEffectivePermission(appId = 'user-center-console') {
  return apiGet<any>('/api/v1/permissions/effective', { appId }).then((result) => ({
    userId: result.userId,
    roles: (result.roles || []).map((code: string) => ({ id: code, code, name: code, scope: 'APPLICATION', permissionIds: [] })),
    permissions: (result.permissions || []).map((code: string) => toPermission({ id: code, permissionCode: code, appId: result.appId })),
  }));
}

export function getUserEffectivePermission(userId: string, appId = 'user-center-console') {
  return apiGet<any>(`/api/v1/users/${userId}/permissions/effective`, { appId }).then((result) => ({
    userId: result.userId,
    roles: (result.roles || []).map((code: string) => ({ id: code, code, name: code, scope: 'APPLICATION', permissionIds: [] })),
    permissions: (result.permissions || []).map((code: string) => toPermission({ id: code, permissionCode: code, appId: result.appId })),
  }));
}

export async function getUserAuthorizationDetail(userId: string) {
  const [user, effective, roles, groupTree] = await Promise.all([
    apiGet<any>(`/api/v1/users/${userId}`),
    getUserEffectivePermission(userId).catch(() => ({ userId, roles: [], permissions: [] })),
    listRoles().catch(() => []),
    apiGet<any[]>('/api/v1/org-units').then((tree) => tree.map(toGroupTree)).catch(() => []),
  ]);
  const allGroups = flattenGroupTree(groupTree);
  const roleMap = new Map(roles.map((role) => [role.id, role]));
  const roleCodeMap = new Map(roles.map((role) => [role.code, role]));
  const groupMap = new Map(allGroups.map((group) => [group.id, group]));
  const userGroups = (user.orgUnitIds || [])
    .map((groupId: string) => groupMap.get(groupId))
    .filter(Boolean) as Group[];
  const sourceGroups = collectUserRoleSourceGroups(userGroups, groupMap);
  const groupRoleBindings = await Promise.all(
    sourceGroups.map(async (group) => {
      const groupRoles = await apiGet<any[]>(`/api/v1/org-units/${group.id}/roles`).catch(() => []);
      return groupRoles.map((role) => ({
        role: toRole(role),
        source: 'GROUP' as const,
        sourceGroupId: group.id,
        sourceGroupCode: group.code,
        sourceGroupName: group.name,
        sourceGroupPath: group.path,
        inherited: true,
      }));
    }),
  );
  const directRoles = (user.roles || []).map((roleId: string) => {
    const role = roleMap.get(roleId) || roleCodeMap.get(roleId) || {
      id: roleId,
      code: roleId,
      name: roleId,
      scope: 'APPLICATION' as const,
      permissionIds: [],
    };
    return { role, source: 'USER' as const, inherited: false };
  });
  const effectiveRoles = (effective.roles || []).map((role: any) => {
    const roleCode = typeof role === 'string' ? role : role.code;
    return roleCodeMap.get(roleCode) || roleMap.get(roleCode) || (
      typeof role === 'string'
        ? { id: role, code: role, name: role, scope: 'APPLICATION' as const, permissionIds: [] }
        : toRole(role)
    );
  });
  return {
    userId,
    groups: userGroups,
    directRoles,
    groupRoles: groupRoleBindings.flat(),
    effectiveRoles,
    permissions: effective.permissions,
  };
}

function collectUserRoleSourceGroups(userGroups: Group[], groupMap: Map<string, Group>) {
  const result = new Map<string, Group>();
  userGroups.forEach((group) => {
    let current: Group | undefined = group;
    while (current) {
      result.set(current.id, current);
      current = current.parentId ? groupMap.get(current.parentId) : undefined;
    }
  });
  return Array.from(result.values());
}

export function createResource(data: CreateResourceParams) {
  return apiPost<any>('/api/v1/resources', {
    domainId: data.domainId,
    appId: data.applicationId,
    businessDomainId: data.businessDomainId,
    parentId: data.parentId,
    resourceCode: data.resourceCode,
    resourceName: data.name,
    resourceType: data.resourceType.toLowerCase(),
    path: data.path,
    method: data.method,
    attributes: data.attributes || {},
  }).then(toAppResource);
}

export function updateResource(data: UpdateResourceParams) {
  return apiPatch<any>(`/api/v1/resources/${data.id}`, {
    resourceName: data.name,
    path: data.path,
    method: data.method,
    attributes: data.attributes,
    enabled: data.enabled,
  }).then(toAppResource);
}

export function deleteResource(id: string) {
  return apiDelete<void>(`/api/v1/resources/${id}`);
}

export function listResources(params: { domainId?: string; appId?: string; businessDomainId?: string } = {}) {
  return apiGet<any[]>('/api/v1/resources', params).then((items) => items.map(toAppResource));
}

export function listPermissions(params: { domainId?: string; appId?: string; businessDomainId?: string } = {}) {
  return apiGet<any[]>('/api/v1/permissions', params).then((items) => items.map(toPermission));
}

export function createPermission(data: CreatePermissionParams) {
  return apiPost<any>('/api/v1/permissions', {
    domainId: data.domainId,
    appId: data.applicationId,
    businessDomainId: data.businessDomainId,
    resourceId: data.resourceId,
    permissionCode: data.permissionCode,
    permissionName: data.permissionName,
    action: data.action,
    description: data.description,
  }).then(toPermission);
}

export function updatePermission(data: UpdatePermissionParams) {
  return apiPatch<any>(`/api/v1/permissions/${data.id}`, {
    permissionName: data.permissionName,
    action: data.action,
    description: data.description,
  }).then(toPermission);
}

export function deletePermission(id: string) {
  return apiDelete<void>(`/api/v1/permissions/${id}`);
}

export function bindRolePermissions(data: BindRolePermissionsParams) {
  return apiPost<any>(`/api/v1/roles/${data.roleId}/permissions`, {
    permissionIds: data.permissionIds,
    mode: data.mode || 'append',
    reason: data.reason,
  }).then(toRole);
}

export type AuthorizationReferenceData = {
  applications: AccessApplication[];
  roles: Role[];
};
