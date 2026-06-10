export type ApiResult<T> = {
  success: boolean;
  data?: T;
  errorCode: number;
  message: string;
  error?: {
    detail?: string;
    title?: string;
    status?: number;
  };
};

export type PageResult<T> = {
  items: T[];
  page: number;
  size: number;
  total: number;
};

export type UserStatus = 'PENDING' | 'ACTIVE' | 'DISABLED' | 'ARCHIVED';
export type AccountType = 'EMPLOYEE' | 'SUPPLIER' | 'CUSTOMER' | 'SERVICE';
export type ApplicationType = 'WEB' | 'MOBILE' | 'SERVICE' | 'THIRD_PARTY';
export type ApplicationStatus = 'ACTIVE' | 'DISABLED';
export type RoleScope = 'PLATFORM' | 'APPLICATION';
export type GroupType = 'ORGANIZATION' | 'POSITION' | 'EXTERNAL' | 'CUSTOM';
export type ResourceType = 'MENU' | 'API' | 'DATA' | 'REPORT';
export type PolicyType = 'ABAC' | 'TIME' | 'IP' | 'COMPOSITE';
export type PermissionEffect = 'ALLOW' | 'DENY';
export type SessionStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';
export type AuditCategory = 'LOGIN' | 'TOKEN' | 'USER' | 'PERMISSION' | 'ADMIN' | 'SELF_SERVICE' | 'RISK';
export type AuditResult = 'SUCCESS' | 'FAILURE';

export type UserAccount = {
  id: number;
  username: string;
  email?: string;
  phone?: string;
  displayName: string;
  status: UserStatus;
  accountType: AccountType;
  employeeNo?: string;
  factoryCode?: string;
  departmentCode?: string;
  positionCode?: string;
  emailVerified: boolean;
  lockedUntil?: string;
  freezeUntil?: string;
  freezeReason?: string;
  lastLoginAt?: string;
  createTime: string;
  updateTime: string;
};

export type Role = {
  id: number;
  code: string;
  name: string;
  description?: string;
  scope: RoleScope;
  applicationId?: number;
  clientId?: string;
};

export type Permission = {
  id: number;
  roleId: number;
  roleCode: string;
  resourceId: number;
  resourceCode: string;
  clientId: string;
  scope: string;
  policyId?: number;
  effect: PermissionEffect;
};

export type LoginToken = {
  tokenType: 'Bearer';
  accessToken: string;
  expiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
  user: UserAccount;
  roles: Role[];
  permissions: Permission[];
};

export type CurrentUser = {
  user: UserAccount;
  roles: Role[];
  permissions: Permission[];
};

export type Group = {
  id: number;
  code: string;
  name: string;
  groupType: GroupType;
  parentId?: number;
  path: string;
};

export type GroupTree = Group & {
  children: GroupTree[];
};

export type GroupRoleBinding = {
  role: Role;
  sourceGroupId: number;
  sourceGroupCode: string;
  sourceGroupName: string;
  sourceGroupPath: string;
  inherited: boolean;
};

export type GroupRoleSummary = {
  groupId: number;
  directRoles: GroupRoleBinding[];
  inheritedRoles: GroupRoleBinding[];
};

export type UserRoleBinding = {
  role: Role;
  source: 'USER' | 'GROUP';
  sourceGroupId?: number;
  sourceGroupCode?: string;
  sourceGroupName?: string;
  sourceGroupPath?: string;
  inherited: boolean;
  expiresAt?: string;
  reason?: string;
};

export type UserAuthorizationDetail = {
  userId: number;
  groups: Group[];
  directRoles: UserRoleBinding[];
  groupRoles: UserRoleBinding[];
  effectiveRoles: Role[];
  permissions: Permission[];
};

export type AccessApplication = {
  id: number;
  clientId: string;
  name: string;
  appType: ApplicationType;
  ownerDept?: string;
  status: ApplicationStatus;
  secretVersion: number;
  redirectUris: string[];
  logoutUris: string[];
  allowedScopes: string[];
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
};

export type RotatedSecret = {
  applicationId: number;
  clientId: string;
  secretVersion: number;
  clientSecret: string;
};

export type LoginSession = {
  id: number;
  clientId?: string;
  status: SessionStatus;
  ip?: string;
  userAgent?: string;
  expiresAt: string;
  revokedAt?: string;
  createTime: string;
};

export type AuditEvent = {
  id: number;
  category: AuditCategory;
  eventType: string;
  actorId?: number;
  targetId?: number;
  clientId?: string;
  ip?: string;
  userAgent?: string;
  result: AuditResult;
  reason?: string;
  traceId: string;
  payload: Record<string, unknown>;
  createTime: string;
};
