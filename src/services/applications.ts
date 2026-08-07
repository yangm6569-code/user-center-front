import { apiDelete, apiGet, apiPatch, apiPost } from '@/services/http';
import type { AccessApplication, ApplicationStatus, ApplicationType, OidcClientConfig, RotatedSecret } from '@/types/api';
import { toApplication } from '@/services/adapters';

export type CreateApplicationParams = {
  domainId: string;
  clientId: string;
  name: string;
  appType: ApplicationType;
  ownerDept?: string;
  redirectUris: string[];
  logoutUris: string[];
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
};

export type UpdateApplicationParams = Partial<CreateApplicationParams> & {
  id: string;
  status?: ApplicationStatus;
  oidcConfig?: Partial<OidcClientConfig>;
};

export function listApplications(domainId?: string) {
  return apiGet<any>('/api/v1/apps', { page: 1, pageSize: 200, domainId }).then((result) => result.items.map(toApplication));
}

export async function getApplication(id: string) {
  const apps = await listApplications();
  return apps.find((item: AccessApplication) => item.id === id);
}

export function createApplication(data: CreateApplicationParams) {
  return apiPost<any>('/api/v1/apps', {
    domainId: data.domainId,
    clientId: data.clientId,
    name: data.name,
    appType: data.appType.toLowerCase(),
    ownerDept: data.ownerDept,
    redirectUris: data.redirectUris,
    logoutUris: data.logoutUris,
    tokenPolicy: {
      accessTokenTtlSeconds: data.accessTokenTtlSeconds,
      refreshTokenIdleSeconds: 7200,
      refreshTokenMaxSeconds: data.refreshTokenTtlSeconds,
      ssoSessionIdleSeconds: 7200,
      ssoSessionMaxSeconds: data.refreshTokenTtlSeconds,
    },
  });
}

export function updateApplication(data: UpdateApplicationParams) {
  return apiPatch<string>(`/api/v1/apps/${data.id}`, {
    domainId: data.domainId,
    name: data.name,
    appType: data.appType?.toLowerCase(),
    ownerDept: data.ownerDept,
    redirectUris: data.redirectUris,
    logoutUris: data.logoutUris,
    status: data.status?.toLowerCase(),
    oidcConfig: data.oidcConfig,
    tokenPolicy: data.accessTokenTtlSeconds || data.refreshTokenTtlSeconds ? {
      accessTokenTtlSeconds: data.accessTokenTtlSeconds,
      refreshTokenIdleSeconds: 7200,
      refreshTokenMaxSeconds: data.refreshTokenTtlSeconds,
      ssoSessionIdleSeconds: 7200,
      ssoSessionMaxSeconds: data.refreshTokenTtlSeconds,
    } : undefined,
  });
}

export function deleteApplication(id: string) {
  return apiDelete<void>(`/api/v1/apps/${id}`);
}

export function rotateApplicationSecret(id: string) {
  return apiPost<RotatedSecret>(`/api/v1/apps/${id}/rotate-secret`, { reason: '管理员轮换密钥' });
}
