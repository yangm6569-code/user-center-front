import type { CurrentUser } from '@/types/api';

export default function access(initialState: { currentUser?: API.CurrentUser } | undefined) {
  const currentUser = initialState?.currentUser as CurrentUser | undefined;
  const roles = currentUser?.roles?.map((role) => role.code) || [];
  const has = (...codes: string[]) => roles.some((role) => codes.includes(role));

  return {
    canViewUsers: has('platform_super_admin', 'user_admin', 'user_center_user_view', 'user_center_user_manage'),
    canManageUsers: has('platform_super_admin', 'user_admin', 'user_center_user_manage'),
    canManageApps: has('platform_super_admin', 'app_admin', 'user_center_app_manage'),
    canManageRoles: has('platform_super_admin', 'user_admin', 'user_center_role_manage'),
    canManagePermissions: has('platform_super_admin', 'app_admin', 'user_center_permission_manage'),
    canViewAudit: has('platform_super_admin', 'audit_admin', 'user_center_audit_view'),
  };
}
