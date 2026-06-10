import { apiGet, apiPost, apiPut } from '@/services/http';
import type { AccessApplication, ApplicationStatus, ApplicationType, RotatedSecret } from '@/types/api';

export type CreateApplicationParams = {
  clientId: string;
  name: string;
  appType: ApplicationType;
  ownerDept?: string;
  redirectUris: string[];
  logoutUris: string[];
  allowedScopes: string[];
  accessTokenTtlSeconds: number;
  refreshTokenTtlSeconds: number;
};

export type UpdateApplicationParams = Partial<CreateApplicationParams> & {
  id: number;
  status?: ApplicationStatus;
};

export function listApplications() {
  return apiGet<AccessApplication[]>('/api/user-center/apps');
}

export async function getApplication(id: number) {
  const apps = await listApplications();
  return apps.find((item) => item.id === id);
}

export function createApplication(data: CreateApplicationParams) {
  return apiPost<number>('/api/user-center/apps', data);
}

export function updateApplication(data: UpdateApplicationParams) {
  return apiPut<string>('/api/user-center/apps', data);
}

export function rotateApplicationSecret(id: number) {
  return apiPost<RotatedSecret>('/api/user-center/apps/rotate-secret', undefined, { id });
}
