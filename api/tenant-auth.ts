import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { IncomingMessage, ServerResponse } from 'node:http';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { ADMIN_EMAILS } from '../src/utils/adminEmails';

interface ApiRequest extends IncomingMessage {
  body?: unknown;
}

interface RequestBody {
  action?: string;
  flatNo?: string;
  mobile?: string;
  password?: string;
  ownerId?: string;
  tenantId?: number | string;
}

interface TenantSessionPayload {
  ownerId: string;
  tenantId: string;
  flatNo: string;
  mobile: string;
  tenantName: string;
  photoUrl?: string;
  exp: number;
}

const TENANT_CREDENTIALS_COLLECTION = 'tenant_credentials';
const LOGIN_LIMIT_COLLECTION = 'tenant_auth_limits';
const LOGIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 8;
const TENANT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const MAX_REQUEST_BYTES = 16 * 1024;
const TENANT_SESSION_COOKIE = 'rentmaster_tenant_auth';
const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

let cachedServices:
  | {
      auth: ReturnType<typeof getAuth>;
      db: ReturnType<typeof getFirestore>;
    }
  | undefined;

const getServices = () => {
  if (cachedServices) return cachedServices;

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const databaseId = process.env.FIREBASE_DATABASE_ID;
  if (!serviceAccountJson || !databaseId) {
    throw new Error(
      'FIREBASE_SERVICE_ACCOUNT_JSON and FIREBASE_DATABASE_ID must be configured.'
    );
  }

  const serviceAccount = JSON.parse(serviceAccountJson) as {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
    throw new Error('Firebase service-account configuration is incomplete.');
  }

  const app =
    getApps().find((candidate) => candidate.name === 'tenant-auth') ||
    initializeApp(
      {
        credential: cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
        }),
        projectId: serviceAccount.project_id,
      },
      'tenant-auth'
    );

  cachedServices = {
    auth: getAuth(app),
    db: getFirestore(app, databaseId),
  };
  return cachedServices;
};

const normalizeDigits = (value: string): string =>
  value.replace(/[০-৯]/g, (digit) => String(BENGALI_DIGITS.indexOf(digit)));

const normalizeFlat = (value: string): string =>
  normalizeDigits(value).toLowerCase().replace(/[\s\-_,.]/g, '');

const normalizePhone = (value: string): string =>
  normalizeDigits(value).replace(/\D/g, '').replace(/^88(?=0)/, '');

const getCredentialDocumentId = (ownerId: string, tenantId: string): string =>
  createHash('sha256').update(`${ownerId}:${tenantId}`).digest('hex');

const getSessionSecret = (): string => {
  const secret = process.env.TENANT_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('TENANT_SESSION_SECRET must be configured with at least 32 characters.');
  }
  return secret;
};

const issueSessionToken = (session: Omit<TenantSessionPayload, 'exp'>): string => {
  const payload = Buffer.from(
    JSON.stringify({
      ...session,
      exp: Math.floor(Date.now() / 1000) + TENANT_SESSION_MAX_AGE_SECONDS,
    })
  ).toString('base64url');
  const signature = createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
};

const setTenantSessionCookie = (response: ServerResponse, token: string): void => {
  const secure =
    process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${TENANT_SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${TENANT_SESSION_MAX_AGE_SECONDS}${secure}`
  );
};

const clearTenantSessionCookie = (response: ServerResponse): void => {
  const secure =
    process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${TENANT_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
};

const readSessionToken = (request: ApiRequest): TenantSessionPayload | null => {
  const cookieHeader = request.headers.cookie || '';
  const token = cookieHeader
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${TENANT_SESSION_COOKIE}=`))
    ?.slice(TENANT_SESSION_COOKIE.length + 1) || '';
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expectedSignature = createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest();
  let actualSignature: Buffer;
  try {
    actualSignature = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString()) as TenantSessionPayload;
    if (!session.ownerId || !session.tenantId || session.exp <= Date.now() / 1000) return null;
    return session;
  } catch {
    return null;
  }
};

const getRequestBody = async (request: ApiRequest): Promise<RequestBody> => {
  if (request.body && typeof request.body === 'object') {
    return request.body as RequestBody;
  }

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_REQUEST_BYTES) throw new Error('Request body is too large.');
    chunks.push(buffer);
  }
  if (size === 0) return {};
  const parsed: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Request body must be a JSON object.');
  }
  return parsed as RequestBody;
};

const respond = (
  response: ServerResponse,
  statusCode: number,
  body: Record<string, unknown>
): void => {
  response.statusCode = statusCode;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(body));
};

const verifyAdminRequest = async (request: ApiRequest): Promise<{ uid: string } | null> => {
  const authorization = request.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) return null;
  const { auth } = getServices();
  const decoded = await auth.verifyIdToken(authorization.slice(7));
  const email = decoded.email?.toLowerCase();
  if (!email || !decoded.email_verified || !ADMIN_EMAILS.includes(email)) return null;
  return { uid: decoded.uid };
};

const getCredentialRef = (ownerId: string, tenantId: string) => {
  const { db } = getServices();
  return db
    .collection(TENANT_CREDENTIALS_COLLECTION)
    .doc(getCredentialDocumentId(ownerId, tenantId));
};

const savePasswordHash = async (
  ownerId: string,
  tenantId: string,
  password: string
): Promise<void> => {
  const salt = randomBytes(16);
  const passwordHash = scryptSync(password, salt, 64).toString('hex');
  await getCredentialRef(ownerId, tenantId).set({
    ownerId,
    tenantId,
    salt: salt.toString('hex'),
    passwordHash,
    updatedAt: FieldValue.serverTimestamp(),
  });
};

const passwordMatches = (password: string, saltHex: string, hashHex: string): boolean => {
  const salt = Buffer.from(saltHex, 'hex');
  const expectedHash = Buffer.from(hashHex, 'hex');
  if (salt.length !== 16 || expectedHash.length !== 64) return false;
  const suppliedHash = scryptSync(password, salt, 64);
  return timingSafeEqual(suppliedHash, expectedHash);
};

const getLoginAttemptRef = (request: ApiRequest, flatNo: string) => {
  const forwardedFor = request.headers['x-forwarded-for'];
  const clientIp =
    (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(',')[0]) ||
    request.socket.remoteAddress ||
    'unknown';
  const identifier = createHash('sha256')
    .update(`${clientIp.trim()}:${normalizeFlat(flatNo)}`)
    .digest('hex');
  const { db } = getServices();
  return db.collection(LOGIN_LIMIT_COLLECTION).doc(identifier);
};

const recordLoginAttempt = async (request: ApiRequest, flatNo: string): Promise<boolean> => {
  const ref = getLoginAttemptRef(request, flatNo);
  const { db } = getServices();
  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.data();
    const now = Date.now();
    const windowStartedAt = Number(data?.windowStartedAt) || 0;
    const attempts = windowStartedAt + LOGIN_ATTEMPT_WINDOW_MS <= now
      ? 0
      : Number(data?.attempts) || 0;
    if (attempts >= MAX_LOGIN_ATTEMPTS) return false;
    transaction.set(ref, {
      attempts: attempts + 1,
      windowStartedAt: attempts === 0 ? now : windowStartedAt,
    });
    return true;
  });
};

const clearLoginAttempts = async (request: ApiRequest, flatNo: string): Promise<void> => {
  await getLoginAttemptRef(request, flatNo).delete();
};

const findTenantForLogin = async (flatInput: string, mobileInput: string) => {
  const { db } = getServices();
  const flatNorm = normalizeFlat(flatInput);
  const mobileNorm = normalizePhone(mobileInput);
  if (!flatNorm || !mobileNorm) return null;

  const profileSnapshot = await db
    .collectionGroup('tenants')
    .where('flatNo', '==', normalizeDigits(flatInput.trim()).toUpperCase())
    .limit(200)
    .get();
  const tenantMatches = profileSnapshot.docs.filter((tenantDoc) => {
    const tenant = tenantDoc.data();
    return (
      normalizeFlat(String(tenant.flatNo || '')) === flatNorm &&
      normalizePhone(String(tenant.phone || '')) === mobileNorm
    );
  });
  if (tenantMatches.length === 1) {
    const tenantDoc = tenantMatches[0];
    const tenant = tenantDoc.data();
    const ownerId = tenantDoc.ref.parent.parent?.id || '';
    if (!ownerId) return null;
    return {
      ownerId,
      tenantId: tenantDoc.id,
      flatNo: String(tenant.flatNo || flatInput.trim().toUpperCase()),
      mobile: String(tenant.phone || mobileInput),
      tenantName: String(tenant.name || 'ভাড়াটিয়া'),
      photoUrl: typeof tenant.photoUrl === 'string' ? tenant.photoUrl : undefined,
    };
  }
  if (tenantMatches.length > 1) return null;

  const snapshot = await db
    .collectionGroup('receipts')
    .where('flatNoNorm', '==', flatNorm)
    .limit(200)
    .get();
  const matches = snapshot.docs
    .map((receipt) => {
      const data = receipt.data();
      const ownerId = String(data.ownerId || receipt.ref.parent.parent?.id || '');
      const tenantId = data.tenantId === undefined ? '' : String(data.tenantId);
      const receiptMobile = String(data.tenantPhone || data.phone || '');
      return {
        data,
        ownerId,
        tenantId,
        receiptMobile,
        timestamp: Number(data.createdAt?.toMillis?.() || data.updatedAt?.toMillis?.() || 0),
      };
    })
    .filter(
      (receipt) =>
        receipt.ownerId &&
        receipt.tenantId &&
        normalizeFlat(String(receipt.data.flatNo || '')) === flatNorm &&
        normalizePhone(receipt.receiptMobile) === mobileNorm
    )
    .sort((a, b) => b.timestamp - a.timestamp);

  const seenTenants = new Set<string>();
  const uniqueMatches = matches.filter((match) => {
    const key = `${match.ownerId}:${match.tenantId}`;
    if (seenTenants.has(key)) return false;
    seenTenants.add(key);
    return true;
  });
  if (uniqueMatches.length !== 1) return null;

  const match = uniqueMatches[0];
  const tenantSnapshot = await db
    .doc(`users/${match.ownerId}/tenants/${match.tenantId}`)
    .get();
  const tenant = tenantSnapshot.data() || {};
  const tenantPhone = String(tenant.phone || '');
  return {
    ownerId: match.ownerId,
    tenantId: match.tenantId,
    flatNo: String(tenant.flatNo || match.data.flatNo || flatInput.trim().toUpperCase()),
    mobile: normalizePhone(tenantPhone) ? tenantPhone : match.receiptMobile || mobileInput,
    tenantName: String(tenant.name || match.data.tenantName || 'ভাড়াটিয়া'),
    photoUrl: typeof tenant.photoUrl === 'string' ? tenant.photoUrl : undefined,
  };
};

const handleLogin = async (
  request: ApiRequest,
  response: ServerResponse,
  body: RequestBody
): Promise<void> => {
  const flatNo = body.flatNo?.trim() || '';
  const mobile = body.mobile?.trim() || '';
  const password = body.password || '';
  if (!flatNo || !mobile || !password || password.length > 128) {
    respond(response, 400, { error: 'ফ্ল্যাট, মোবাইল নম্বর ও পাসওয়ার্ড দিন।' });
    return;
  }

  if (!(await recordLoginAttempt(request, flatNo))) {
    respond(response, 429, { error: 'অনেকবার চেষ্টা করা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।' });
    return;
  }

  const tenant = await findTenantForLogin(flatNo, mobile);
  if (!tenant) {
    respond(response, 401, { error: 'তথ্য বা পাসওয়ার্ড সঠিক নয়।' });
    return;
  }

  const credentialSnapshot = await getCredentialRef(tenant.ownerId, tenant.tenantId).get();
  const credential = credentialSnapshot.data();
  const validPassword = credential?.passwordHash && credential?.salt
    ? passwordMatches(password, String(credential.salt), String(credential.passwordHash))
    : normalizePhone(password) === normalizePhone(tenant.mobile);
  if (!validPassword) {
    respond(response, 401, { error: 'তথ্য বা পাসওয়ার্ড সঠিক নয়।' });
    return;
  }

  await clearLoginAttempts(request, flatNo);
  const session: Omit<TenantSessionPayload, 'exp'> = {
    ownerId: tenant.ownerId,
    tenantId: tenant.tenantId,
    flatNo: tenant.flatNo,
    mobile: tenant.mobile,
    tenantName: tenant.tenantName,
    ...(tenant.photoUrl ? { photoUrl: tenant.photoUrl } : {}),
  };
  setTenantSessionCookie(response, issueSessionToken(session));
  respond(response, 200, {
    session,
  });
};

const handleAdminCredentialRequest = async (
  request: ApiRequest,
  response: ServerResponse,
  body: RequestBody
): Promise<void> => {
  const admin = await verifyAdminRequest(request);
  if (!admin) {
    respond(response, 403, { error: 'শুধু অনুমোদিত অ্যাডমিন এই কাজটি করতে পারবেন।' });
    return;
  }
  const ownerId = body.ownerId?.trim() || '';
  const tenantId = body.tenantId === undefined ? '' : String(body.tenantId);
  if (!ownerId || ownerId !== admin.uid || !tenantId || tenantId.includes('/')) {
    respond(response, 400, { error: 'ভাড়াটিয়ার তথ্য সঠিক নয়।' });
    return;
  }

  const { db } = getServices();
  const tenantRef = db.doc(`users/${ownerId}/tenants/${tenantId}`);
  const tenantSnapshot = await tenantRef.get();
  if (!tenantSnapshot.exists) {
    respond(response, 404, { error: 'ভাড়াটিয়ার রেকর্ড পাওয়া যায়নি।' });
    return;
  }

  if (body.action === 'credential-status') {
    const credential = await getCredentialRef(ownerId, tenantId).get();
    respond(response, 200, { isCustom: credential.exists });
    return;
  }

  if (body.action === 'admin-reset-password') {
    await getCredentialRef(ownerId, tenantId).delete();
    respond(response, 200, { isCustom: false });
    return;
  }

  if (body.action === 'admin-set-password') {
    const password = body.password || '';
    if (password.length < 4 || password.length > 128) {
      respond(response, 400, { error: 'পাসওয়ার্ড ৪ থেকে ১২৮ অক্ষরের মধ্যে হতে হবে।' });
      return;
    }
    await savePasswordHash(ownerId, tenantId, password);
    respond(response, 200, { isCustom: true });
    return;
  }

  respond(response, 400, { error: 'অনুরোধটি সঠিক নয়।' });
};

const handleTenantPasswordChange = async (
  request: ApiRequest,
  response: ServerResponse,
  body: RequestBody
): Promise<void> => {
  const session = readSessionToken(request);
  if (!session) {
    respond(response, 401, { error: 'সেশনটি মেয়াদোত্তীর্ণ। আবার লগইন করুন।' });
    return;
  }
  const password = body.password || '';
  if (password.length < 4 || password.length > 128) {
    respond(response, 400, { error: 'পাসওয়ার্ড ৪ থেকে ১২৮ অক্ষরের মধ্যে হতে হবে।' });
    return;
  }
  await savePasswordHash(session.ownerId, session.tenantId, password);
  respond(response, 200, { success: true });
};

const handleValidateSession = (request: ApiRequest, response: ServerResponse): void => {
  const session = readSessionToken(request);
  if (!session) {
    respond(response, 401, { error: 'সেশনটি মেয়াদোত্তীর্ণ। আবার লগইন করুন।' });
    return;
  }
  const { exp, ...tenantSession } = session;
  respond(response, 200, { session: tenantSession });
};

export default async function tenantAuthHandler(
  request: ApiRequest,
  response: ServerResponse
): Promise<void> {
  if (request.method !== 'POST') {
    respond(response, 405, { error: 'এই অনুরোধটি সমর্থিত নয়।' });
    return;
  }

  let body: RequestBody;
  try {
    body = await getRequestBody(request);
  } catch (error) {
    respond(response, 400, {
      error: error instanceof Error ? error.message : 'অনুরোধটি পড়া যায়নি।',
    });
    return;
  }

  try {
    if (body.action === 'login') {
      await handleLogin(request, response, body);
      return;
    }
    if (
      body.action === 'credential-status' ||
      body.action === 'admin-set-password' ||
      body.action === 'admin-reset-password'
    ) {
      await handleAdminCredentialRequest(request, response, body);
      return;
    }
    if (body.action === 'tenant-change-password') {
      await handleTenantPasswordChange(request, response, body);
      return;
    }
    if (body.action === 'logout') {
      clearTenantSessionCookie(response);
      respond(response, 200, { success: true });
      return;
    }
    if (body.action === 'validate-session') {
      handleValidateSession(request, response);
      return;
    }
    respond(response, 400, { error: 'অনুরোধটি সঠিক নয়।' });
  } catch (error) {
    console.error('Tenant auth API failed:', error);
    respond(response, 500, { error: 'সার্ভার অনুরোধটি সম্পন্ন করতে পারেনি।' });
  }
}
