import { auth } from './firebase';
import { TenantSession } from '../types';

interface ApiResponse {
  error?: string;
  isCustom?: boolean;
  session?: TenantSession;
  success?: boolean;
}

const postTenantAuth = async (
  body: Record<string, unknown>,
  bearerToken?: string
): Promise<ApiResponse> => {
  const response = await fetch('/api/tenant-auth', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as ApiResponse;
  if (!response.ok) {
    throw new Error(result.error || 'সার্ভার অনুরোধটি সম্পন্ন করতে পারেনি।');
  }
  return result;
};

export const loginTenant = async (
  flatNo: string,
  mobile: string,
  password: string
): Promise<TenantSession> => {
  const result = await postTenantAuth({ action: 'login', flatNo, mobile, password });
  if (!result.session) throw new Error('ভাড়াটিয়ার সেশন তৈরি করা যায়নি।');
  return result.session;
};

export const validateTenantSession = async (): Promise<TenantSession> => {
  const result = await postTenantAuth({ action: 'validate-session' });
  if (!result.session) throw new Error('Tenant session could not be validated.');
  return result.session;
};

const getAdminToken = async (): Promise<string> => {
  const user = auth.currentUser;
  if (!user) throw new Error('অ্যাডমিন সেশন পাওয়া যায়নি। আবার লগইন করুন।');
  return user.getIdToken();
};

export const getTenantCredentialStatus = async (
  ownerId: string,
  tenantId: number | string
): Promise<boolean> => {
  const result = await postTenantAuth(
    { action: 'credential-status', ownerId, tenantId },
    await getAdminToken()
  );
  return Boolean(result.isCustom);
};

export const saveTenantCredential = async (
  ownerId: string,
  tenantId: number | string,
  password: string
): Promise<void> => {
  await postTenantAuth(
    { action: 'admin-set-password', ownerId, tenantId, password },
    await getAdminToken()
  );
};

export const resetTenantCredential = async (
  ownerId: string,
  tenantId: number | string
): Promise<void> => {
  await postTenantAuth(
    { action: 'admin-reset-password', ownerId, tenantId },
    await getAdminToken()
  );
};

export const changeTenantPassword = async (
  password: string
): Promise<void> => {
  await postTenantAuth({ action: 'tenant-change-password', password });
};

export const logoutTenantSession = async (): Promise<void> => {
  await postTenantAuth({ action: 'logout' });
};
