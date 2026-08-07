import type {
  AccessApplication,
  AppResource,
  ApplicationStatus,
  ApplicationType,
  AuditEvent,
  AuditResult,
  GroupTree,
  GroupType,
  LoginSession,
  LoginToken,
  PageResult,
  Permission,
  ResourceType,
  Role,
  RoleScope,
  SystemDomain,
  UserAccount,
  UserStatus,
} from '@/types/api';

export type BackendPage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function toPage<T, R>(page: BackendPage<T>, mapper: (item: T) => R): PageResult<R> {
  return {
    items: page.items.map(mapper),
    page: page.page,
    size: page.pageSize,
    total: page.total,
  };
}

function upper<T extends string>(value: string | undefined, fallback: T): T {
  return (value ? value.toUpperCase() : fallback) as T;
}

function isoAfterSeconds(seconds?: number) {
  return new Date(Date.now() + (seconds || 0) * 1000).toISOString();
}

export function toUserStatus(status?: string): UserStatus {
  const value = status ? status.toUpperCase() : 'PENDING';
  return value === 'FROZEN' ? 'PENDING' : value as UserStatus;
}

export function toAccountType(value?: string) {
  return upper(value, 'EMPLOYEE');
}

export function toAppStatus(status?: string): ApplicationStatus {
  return upper<ApplicationStatus>(status, 'ACTIVE');
}

export function toAppType(value?: string): ApplicationType {
  const normalized = value ? value.toUpperCase() : 'WEB';
  return normalized === 'API' ? 'SERVICE' : normalized as ApplicationType;
}

export function toRoleScope(value?: string): RoleScope {
  return value === 'platform' ? 'PLATFORM' : 'APPLICATION';
}

export function toResourceType(value?: string): ResourceType {
  return upper<ResourceType>(value, 'MENU');
}

export function toAuditResult(value?: string): AuditResult {
  return upper<AuditResult>(value, 'SUCCESS');
}

export function toUserAccount(raw: any): UserAccount {
  return {
    id: raw.id,
    username: raw.username,
    email: raw.email,
    phone: raw.phone,
    displayName: raw.displayName || raw.username,
    status: toUserStatus(raw.status),
    accountType: toAccountType(raw.accountType),
    employeeNo: raw.employeeNo,
    factoryCode: raw.factoryCode,
    departmentCode: raw.departmentCode,
    positionCode: raw.positionCode,
    orgUnitIds: Array.from(raw.orgUnitIds || []),
    emailVerified: Boolean(raw.email),
    createTime: raw.createdAt || raw.createTime || new Date().toISOString(),
    updateTime: raw.updatedAt || raw.updateTime || raw.createdAt || new Date().toISOString(),
  };
}

export function toRole(raw: any): Role {
  return {
    id: raw.id,
    code: raw.roleCode || raw.code,
    name: raw.roleName || raw.name,
    description: raw.description,
    scope: toRoleScope(raw.roleType || raw.scope),
    domainId: raw.domainId,
    applicationId: raw.appId || raw.applicationId,
    clientId: raw.appId || raw.clientId,
    permissionIds: Array.from(raw.permissionIds || []),
  };
}

export function toPermission(raw: any): Permission {
  return {
    id: raw.id || raw.permissionCode,
    permissionCode: raw.permissionCode || raw.code,
    permissionName: raw.permissionName || raw.name,
    domainId: raw.domainId,
    businessDomainId: raw.businessDomainId,
    roleId: raw.roleId || '',
    roleCode: raw.roleCode || '',
    resourceId: raw.resourceId || raw.resourceCode || '',
    resourceCode: raw.resourceCode || raw.permissionCode || '',
    clientId: raw.appId || raw.clientId || 'user-center-console',
    scope: raw.action || raw.scope || raw.permissionCode || '',
    effect: 'ALLOW',
  };
}

export function toAppResource(raw: any): AppResource {
  return {
    id: raw.id,
    domainId: raw.domainId,
    businessDomainId: raw.businessDomainId,
    applicationId: raw.appId || raw.applicationId,
    resourceCode: raw.resourceCode,
    name: raw.resourceName || raw.name,
    resourceType: toResourceType(raw.resourceType),
    parentId: raw.parentId,
    path: raw.path,
    method: raw.method,
    enabled: raw.enabled !== false,
  };
}

export function toLoginToken(raw: any): LoginToken {
  const user = toUserAccount({
    ...raw.user,
    status: 'active',
    accountType: 'employee',
    createdAt: new Date().toISOString(),
  });
  return {
    tokenType: raw.tokenType || 'Bearer',
    accessToken: raw.accessToken,
    expiresAt: isoAfterSeconds(raw.expiresIn),
    refreshToken: raw.refreshToken,
    refreshExpiresAt: isoAfterSeconds(raw.refreshExpiresIn),
    user,
    roles: [],
    permissions: [],
  };
}

export function toGroupType(value?: string): GroupType {
  const map: Record<string, GroupType> = {
    company: 'ORGANIZATION',
    department: 'ORGANIZATION',
    factory: 'ORGANIZATION',
    position: 'POSITION',
    external: 'EXTERNAL',
    custom: 'CUSTOM',
  };
  return map[value || ''] || upper<GroupType>(value, 'ORGANIZATION');
}

export function toGroupTree(raw: any, parentPath = ''): GroupTree {
  const name = raw.name || raw.code;
  const path = parentPath ? `${parentPath}/${name}` : `/${name}`;
  return {
    id: raw.id,
    code: raw.code,
    name,
    groupType: toGroupType(raw.type || raw.groupType),
    parentId: raw.parentId,
    path,
    children: (raw.children || []).map((child: any) => toGroupTree(child, path)),
  };
}

export function flattenGroupTree(tree: GroupTree[]): GroupTree[] {
  return tree.flatMap((item) => [item, ...flattenGroupTree(item.children || [])]);
}

export function toApplication(raw: any): AccessApplication {
  return {
    id: raw.id,
    domainId: raw.domainId || 'user-center',
    clientId: raw.clientId,
    name: raw.name,
    appType: toAppType(raw.appType),
    ownerDept: raw.ownerDept,
    status: toAppStatus(raw.status),
    secretVersion: raw.secretVersion || 1,
    redirectUris: Array.from(raw.redirectUris || []),
    logoutUris: Array.from(raw.logoutUris || []),
    accessTokenTtlSeconds: raw.tokenPolicy?.accessTokenTtlSeconds || 900,
    refreshTokenTtlSeconds: raw.tokenPolicy?.refreshTokenMaxSeconds || 604800,
    oidcConfig: raw.oidcConfig ? {
      issuer: raw.oidcConfig.issuer,
      discoveryUrl: raw.oidcConfig.discoveryUrl,
      authorizeUrl: raw.oidcConfig.authorizeUrl,
      tokenUrl: raw.oidcConfig.tokenUrl,
      userInfoUrl: raw.oidcConfig.userInfoUrl,
      jwksUrl: raw.oidcConfig.jwksUrl,
      scope: raw.oidcConfig.scope || 'openid profile email',
      responseType: raw.oidcConfig.responseType || 'code',
      grantType: raw.oidcConfig.grantType || 'authorization_code',
    } : undefined,
  };
}

export function toSystemDomain(raw: any): SystemDomain {
  return {
    id: raw.id || raw.code,
    code: raw.code,
    name: raw.name,
    description: raw.description,
    enabled: raw.enabled !== false,
  };
}

export function toSession(raw: any): LoginSession {
  return {
    id: raw.id,
    clientId: raw.clientId,
    status: upper(raw.status, 'ACTIVE'),
    ip: raw.ip,
    userAgent: raw.userAgent,
    expiresAt: raw.expiresAt,
    createTime: raw.createdAt,
  };
}

export function toAuditEvent(raw: any, category = 'ADMIN'): AuditEvent {
  return {
    id: raw.id,
    category: upper(raw.category, category as any),
    eventType: raw.eventType,
    actorId: raw.actorId,
    targetId: raw.targetId,
    clientId: raw.clientId,
    ip: raw.ip,
    userAgent: raw.userAgent,
    result: toAuditResult(raw.result),
    reason: raw.reason,
    traceId: raw.traceId || '',
    payload: raw.payload || {},
    createTime: raw.createdAt,
  };
}
