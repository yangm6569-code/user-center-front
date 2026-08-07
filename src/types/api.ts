export type ApiResult<T> = {
  success?: boolean;
  code?: string;
  data?: T;
  errorCode?: number;
  message: string;
  traceId?: string;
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
export type ResourceType = 'MENU' | 'PAGE' | 'BUTTON' | 'API' | 'DATA' | 'REPORT' | 'FIELD';
export type PolicyType = 'ABAC' | 'TIME' | 'IP' | 'COMPOSITE';
export type PermissionEffect = 'ALLOW' | 'DENY';
export type SessionStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';
export type AuditCategory = 'LOGIN' | 'TOKEN' | 'USER' | 'PERMISSION' | 'ADMIN' | 'SELF_SERVICE' | 'RISK';
export type AuditResult = 'SUCCESS' | 'FAILURE';

export type SystemDomain = {
  id: string;
  code: string;
  name: string;
  description?: string;
  enabled: boolean;
};

export type BusinessDomain = {
  id: string;
  domainId: string;
  appId: string;
  code: string;
  name: string;
  description?: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UserAccount = {
  id: string;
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
  orgUnitIds: string[];
  emailVerified: boolean;
  lockedUntil?: string;
  freezeUntil?: string;
  freezeReason?: string;
  lastLoginAt?: string;
  createTime: string;
  updateTime: string;
};

export type Role = {
  id: string;
  code: string;
  name: string;
  description?: string;
  scope: RoleScope;
  domainId?: string;
  applicationId?: string;
  clientId?: string;
  permissionIds: string[];
};

export type Permission = {
  id: string;
  permissionCode?: string;
  permissionName?: string;
  domainId?: string;
  businessDomainId?: string;
  roleId: string;
  roleCode: string;
  resourceId: string;
  resourceCode: string;
  clientId: string;
  scope: string;
  policyId?: number;
  effect: PermissionEffect;
};

export type AppResource = {
  id: string;
  domainId?: string;
  businessDomainId?: string;
  applicationId: string;
  resourceCode: string;
  name: string;
  resourceType: ResourceType;
  parentId?: string;
  path?: string;
  method?: string;
  enabled: boolean;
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
  id: string;
  code: string;
  name: string;
  groupType: GroupType;
  parentId?: string;
  path: string;
};

export type GroupTree = Group & {
  children: GroupTree[];
};

export type GroupRoleBinding = {
  role: Role;
  sourceGroupId: string;
  sourceGroupCode: string;
  sourceGroupName: string;
  sourceGroupPath: string;
  inherited: boolean;
};

export type GroupRoleSummary = {
  groupId: string;
  directRoles: GroupRoleBinding[];
  inheritedRoles: GroupRoleBinding[];
};

export type UserRoleBinding = {
  role: Role;
  source: 'USER' | 'GROUP';
  sourceGroupId?: string;
  sourceGroupCode?: string;
  sourceGroupName?: string;
  sourceGroupPath?: string;
  inherited: boolean;
  expiresAt?: string;
  reason?: string;
};

export type UserAuthorizationDetail = {
  userId: string;
  groups: Group[];
  directRoles: UserRoleBinding[];
  groupRoles: UserRoleBinding[];
  effectiveRoles: Role[];
  permissions: Permission[];
};

export type AccessApplication = {
  id: string;
  domainId: string;
  clientId: string;
  name: string;
  appType: ApplicationType;
  ownerDept?: string;
  status: ApplicationStatus;
  secretVersion: number;
  redirectUris: string[];
  logoutUris: string[];
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
  oidcConfig?: OidcClientConfig;
};

export type OidcClientConfig = {
  issuer?: string;
  discoveryUrl?: string;
  authorizeUrl?: string;
  tokenUrl?: string;
  userInfoUrl?: string;
  jwksUrl?: string;
  scope: string;
  responseType: string;
  grantType: string;
};

export type RotatedSecret = {
  applicationId: string;
  clientId: string;
  secretVersion: number;
  clientSecret: string;
};

export type LoginSession = {
  id: string;
  clientId?: string;
  status: SessionStatus;
  ip?: string;
  userAgent?: string;
  expiresAt: string;
  revokedAt?: string;
  createTime: string;
};

export type AuditEvent = {
  id: string;
  category: AuditCategory;
  eventType: string;
  actorId?: string;
  targetId?: string;
  clientId?: string;
  ip?: string;
  userAgent?: string;
  result: AuditResult;
  reason?: string;
  traceId: string;
  payload: Record<string, unknown>;
  createTime: string;
};
