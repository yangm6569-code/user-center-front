import { apiDelete, apiGet, apiPost, apiPut } from '@/services/http';
import type { Group, GroupRoleSummary, GroupTree, GroupType, UserAccount } from '@/types/api';

export type CreateGroupParams = {
  code: string;
  name: string;
  groupType: GroupType;
  parentId?: number;
};

export type UpdateGroupParams = Partial<CreateGroupParams> & {
  id: number;
};

export function listGroups() {
  return apiGet<Group[]>('/api/user-center/groups');
}

export function listGroupTree() {
  return apiGet<GroupTree[]>('/api/user-center/groups/tree');
}

export function createGroup(data: CreateGroupParams) {
  return apiPost<number>('/api/user-center/groups', data);
}

export function updateGroup(data: UpdateGroupParams) {
  return apiPut<string>('/api/user-center/groups', data);
}

export function getGroupRoles(groupId: number) {
  return apiGet<GroupRoleSummary>(`/api/user-center/groups/${groupId}/roles`);
}

export function listGroupMembers(groupId: number, includeSubgroups = false) {
  return apiGet<UserAccount[]>(`/api/user-center/groups/${groupId}/members`, { includeSubgroups });
}

export function assignGroupRole(groupId: number, roleId: number) {
  return apiPost<string>(`/api/user-center/groups/${groupId}/roles`, undefined, { roleId });
}

export function unassignGroupRole(groupId: number, roleId: number) {
  return apiDelete<string>(`/api/user-center/groups/${groupId}/roles`, { roleId });
}

export function addGroupMember(groupId: number, userId: number) {
  return apiPost<string>('/api/user-center/groups/members', undefined, { groupId, userId });
}

export function removeGroupMember(groupId: number, userId: number) {
  return apiDelete<string>('/api/user-center/groups/members', { groupId, userId });
}
