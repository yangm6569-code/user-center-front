import { apiDelete, apiGet, apiPatch, apiPost } from '@/services/http';
import type { GroupType } from '@/types/api';
import { flattenGroupTree, toGroupTree, toRole, toUserAccount } from '@/services/adapters';

export type CreateGroupParams = {
  code: string;
  name: string;
  groupType: GroupType;
  parentId?: string;
};

export type UpdateGroupParams = Partial<CreateGroupParams> & {
  id: string;
};

export function listGroups() {
  return apiGet<any>('/api/v1/org-units').then((tree) => flattenGroupTree(tree.map(toGroupTree)));
}

export function listGroupTree() {
  return apiGet<any>('/api/v1/org-units').then((tree) => tree.map(toGroupTree));
}

export function createGroup(data: CreateGroupParams) {
  return apiPost<any>('/api/v1/org-units', {
    parentId: data.parentId,
    code: data.code,
    name: data.name,
    type: data.groupType.toLowerCase(),
  });
}

export function updateGroup(data: UpdateGroupParams) {
  return apiPatch<any>(`/api/v1/org-units/${data.id}`, {
    parentId: data.parentId,
    code: data.code,
    name: data.name,
    type: data.groupType?.toLowerCase(),
    enabled: true,
  });
}

export function deleteGroup(id: string) {
  return apiDelete<void>(`/api/v1/org-units/${id}`);
}

export function getGroupRoles(groupId: string) {
  return apiGet<any>(`/api/v1/org-units/${groupId}/roles`).then((roles: any[]) => ({
    groupId: String(groupId),
    directRoles: roles.map((role) => ({
      role: toRole(role),
      sourceGroupId: String(groupId),
      sourceGroupCode: '',
      sourceGroupName: '',
      sourceGroupPath: '',
      inherited: false,
    })),
    inheritedRoles: [],
  }));
}

export function listGroupMembers(groupId: string, includeSubgroups = false) {
  void includeSubgroups;
  return apiGet<any>('/api/v1/users', { orgUnitId: groupId, pageSize: 200, page: 1 }).then((result) => result.items.map(toUserAccount));
}

export function assignGroupRole(groupId: string, roleId: string) {
  return apiPost<string>(`/api/v1/org-units/${groupId}/roles`, { roleIds: [String(roleId)], mode: 'append' });
}

export function unassignGroupRole(groupId: string, roleId: string) {
  return apiDelete<string>(`/api/v1/org-units/${groupId}/roles/${roleId}`);
}

export function addGroupMember(groupId: string, userId: string) {
  return apiPost<string>(`/api/v1/org-units/${groupId}/users/${userId}`);
}

export function removeGroupMember(groupId: string, userId: string) {
  return apiDelete<string>(`/api/v1/org-units/${groupId}/users/${userId}`);
}
