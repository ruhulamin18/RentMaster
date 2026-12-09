import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  BuildingRuleItem,
  ComplaintItem,
  LandlordInfo,
  NoticeItem,
  ReceiptRecord,
  TenantSession,
  TenantUpdateRequest,
  VacantFlatItem,
} from '../types';
import { normalizePhone, normalizeStr } from '../utils/searchHelpers';
import { getRecordTimestamp } from '../utils/formatters';
import { normalizeDriveFileUrls } from './driveService';

const toMillis = (ts: any): number => {
  if (!ts) return 0;
  if (typeof ts?.toDate === 'function') return ts.toDate().getTime();
  if (ts instanceof Date) return ts.getTime();
  return 0;
};

// Public Building Profile (building_profile/main)
export const savePublicBuildingProfile = async (data: LandlordInfo): Promise<void> => {
  await setDoc(
    doc(db, 'building_profile', 'main'),
    {
      houseName: data.houseName || '',
      houseNo: data.houseNo || '',
      name: data.name || '',
      mobile: data.mobile || '',
      address: data.address || '',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
};

export const subscribePublicBuildingProfile = (
  callback: (profile: Partial<LandlordInfo> | null) => void
) => {
  return onSnapshot(
    doc(db, 'building_profile', 'main'),
    (snap) => {
      callback(snap.exists() ? (snap.data() as Partial<LandlordInfo>) : null);
    },
    (error) => {
      console.warn('Could not subscribe to building_profile/main:', error);
      callback(null);
    }
  );
};

// Public Building Profile fallback (reads from users collection)
export const fetchPublicLandlordInfo = async (): Promise<LandlordInfo | null> => {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(1)));
    const firstDoc = snap.docs[0];
    if (!firstDoc) return null;
    return firstDoc.data() as LandlordInfo;
  } catch (error) {
    console.warn('Could not fetch public landlord info:', error);
    return null;
  }
};

// Notices CRUD & Public Fetch
export const fetchPublicNotices = async (): Promise<NoticeItem[]> => {
  try {
    const q = query(collection(db, 'notices'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NoticeItem, 'id'>),
    }));
    // Sort pinned first, then newest
    return items.sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      return toMillis(b.createdAt) - toMillis(a.createdAt);
    });
  } catch (error) {
    console.warn('Could not fetch notices from Firestore:', error);
    return [];
  }
};

export const subscribePublicNotices = (
  callback: (notices: NoticeItem[]) => void
) => {
  const q = query(collection(db, 'notices'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<NoticeItem, 'id'>),
      }));
      callback(items.sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return toMillis(b.createdAt) - toMillis(a.createdAt);
      }));
    },
    (error) => {
      console.error('Could not subscribe to notices:', error);
    }
  );
};

export const createNotice = async (
  data: Omit<NoticeItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const ref = await addDoc(collection(db, 'notices'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateNotice = async (
  id: string,
  data: Partial<Omit<NoticeItem, 'id' | 'createdAt'>>
): Promise<void> => {
  await updateDoc(doc(db, 'notices', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteNotice = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'notices', id));
};

// Vacant Flats (To-Let) CRUD & Public Fetch
export const fetchVacantFlats = async (): Promise<VacantFlatItem[]> => {
  try {
    const q = query(collection(db, 'vacant_flats'), where('isAvailable', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VacantFlatItem, 'id'>),
    }));
  } catch (error) {
    console.warn('Could not fetch vacant_flats from Firestore:', error);
    return [];
  }
};

export const fetchAllVacantFlats = async (): Promise<VacantFlatItem[]> => {
  try {
    const snap = await getDocs(collection(db, 'vacant_flats'));
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<VacantFlatItem, 'id'>),
      }))
      .sort((a, b) => {
        const aName = (a.flatNumber || a.flatNo || '').toString();
        const bName = (b.flatNumber || b.flatNo || '').toString();
        return aName.localeCompare(bName, undefined, { numeric: true, sensitivity: 'base' });
      });
  } catch (error) {
    console.warn('Could not fetch all vacant_flats from Firestore:', error);
    return [];
  }
};

export const createVacantFlat = async (
  data: Omit<VacantFlatItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const ref = await addDoc(collection(db, 'vacant_flats'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateVacantFlat = async (
  id: string,
  data: Partial<Omit<VacantFlatItem, 'id' | 'createdAt'>>
): Promise<void> => {
  await updateDoc(doc(db, 'vacant_flats', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteVacantFlat = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'vacant_flats', id));
};

// Building Rules CRUD & Public Fetch
export const fetchBuildingRules = async (): Promise<BuildingRuleItem[]> => {
  try {
    const q = query(collection(db, 'building_rules'), orderBy('order', 'asc'));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BuildingRuleItem, 'id'>),
      }))
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
  } catch (error) {
    console.warn('Could not fetch building_rules from Firestore:', error);
    return [];
  }
};

export const createBuildingRule = async (
  data: Omit<BuildingRuleItem, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const ref = await addDoc(collection(db, 'building_rules'), {
    ...data,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const updateBuildingRule = async (
  id: string,
  data: Partial<Omit<BuildingRuleItem, 'id' | 'createdAt'>>
): Promise<void> => {
  await updateDoc(doc(db, 'building_rules', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
};

export const deleteBuildingRule = async (id: string): Promise<void> => {
  await deleteDoc(doc(db, 'building_rules', id));
};

// Tenant Portal Receipt Lookup (collectionGroup 'receipts')
const stripBDCountryCode = (digits: string): string => digits.replace(/^88(?=0)/, '');

export const fetchTenantReceipts = async (
  flatInput: string,
  mobileInput: string
): Promise<ReceiptRecord[]> => {
  const flatNorm = normalizeStr(flatInput.trim());
  const mobileNorm = stripBDCountryCode(normalizePhone(mobileInput.trim()));

  if (!flatNorm || !mobileNorm) return [];

  try {
    const receiptsRef = collectionGroup(db, 'receipts');
    const flatQuery = query(receiptsRef, where('flatNoNorm', '==', flatNorm), limit(200));
    let snap = await getDocs(flatQuery);

    if (snap.empty) {
      snap = await getDocs(receiptsRef);
    }

    const matched = snap.docs
      .map((d) => {
        const data = d.data() as Omit<ReceiptRecord, 'id'>;
        return {
          id: d.id,
          ...data,
          ownerId: data.ownerId || d.ref.parent.parent?.id,
        } as ReceiptRecord;
      })
      .filter((r) => {
        const recFlat = r.flatNoNorm || normalizeStr(r.flatNo);
        if (recFlat !== flatNorm) return false;

        const recPhone = stripBDCountryCode(
          r.tenantPhoneNorm || normalizePhone(r.tenantPhone || r.phone || '')
        );
        return Boolean(recPhone && recPhone === mobileNorm);
      });

    return matched.sort(
      (a, b) =>
        getRecordTimestamp(b.createdAt, b.paymentDate) -
        getRecordTimestamp(a.createdAt, a.paymentDate)
    );
  } catch (error) {
    console.error('fetchTenantReceipts error:', error);
    return [];
  }
};

export const findTenantPortalLoginData = async (
  flatInput: string,
  mobileInput: string
): Promise<{ session: TenantSession; receipts: ReceiptRecord[] } | null> => {
  const receipts = await fetchTenantReceipts(flatInput, mobileInput);
  if (receipts.length === 0) return null;

  const tenantKeys = new Set(
    receipts.map((receipt) => `${receipt.ownerId || ''}:${String(receipt.tenantId ?? '')}`)
  );
  if (tenantKeys.size !== 1) return null;

  const latestReceipt = receipts[0];
  if (!latestReceipt.ownerId || latestReceipt.tenantId === undefined || latestReceipt.tenantId === null) {
    return null;
  }

  return {
    session: {
      flatNo: latestReceipt.flatNo || flatInput.trim().toUpperCase(),
      mobile: latestReceipt.tenantPhone || latestReceipt.phone || mobileInput,
      tenantName: latestReceipt.tenantName || 'ভাড়াটিয়া',
      tenantId: latestReceipt.tenantId,
      ownerId: latestReceipt.ownerId,
    },
    receipts,
  };
};

export const validateTenantPortalSession = async (
  session: TenantSession
): Promise<TenantSession> => {
  const loginData = await findTenantPortalLoginData(session.flatNo, session.mobile);
  if (
    !loginData ||
    (session.ownerId && loginData.session.ownerId !== session.ownerId) ||
    (session.tenantId !== undefined &&
      String(loginData.session.tenantId) !== String(session.tenantId))
  ) {
    throw new Error('ভাড়াটিয়ার সেশন যাচাই করা যায়নি। আবার লগইন করুন।');
  }
  return { ...loginData.session, photoUrl: session.photoUrl };
};

export const fetchTenantReceiptsByTenantId = async (
  ownerId: string,
  tenantId: number | string,
  flatNo: string
): Promise<ReceiptRecord[]> => {
  if (!ownerId || tenantId === undefined || tenantId === null || !flatNo) return [];
  try {
    const receiptsRef = collection(db, `users/${ownerId}/receipts`);
    const flatNorm = normalizeStr(flatNo.trim());
    let snap = await getDocs(query(receiptsRef, where('flatNoNorm', '==', flatNorm), limit(200)));
    if (snap.empty) {
      snap = await getDocs(receiptsRef);
    }
    const matched = snap.docs
      .map((d) => {
        const data = d.data() as Omit<ReceiptRecord, 'id'>;
        return {
          id: d.id,
          ...data,
          ownerId: data.ownerId || ownerId,
        } as ReceiptRecord;
      })
      .filter(
        (r) =>
          String(r.tenantId) === String(tenantId) ||
          (r.flatNoNorm || normalizeStr(r.flatNo)) === flatNorm
      );

    return matched.sort(
      (a, b) =>
        getRecordTimestamp(b.createdAt, b.paymentDate) -
        getRecordTimestamp(a.createdAt, a.paymentDate)
    );
  } catch (error) {
    console.error('fetchTenantReceiptsByTenantId error:', error);
    return [];
  }
};

export const subscribeTenantReceiptsLive = (
  ownerId: string,
  flatNo: string,
  tenantId: number | string | undefined,
  callback: (receipts: ReceiptRecord[]) => void
) => {
  if (!ownerId || !flatNo) return () => {};
  const flatNorm = normalizeStr(flatNo.trim());
  const receiptsRef = collection(db, `users/${ownerId}/receipts`);
  return onSnapshot(
    receiptsRef,
    (snap) => {
      const matched = snap.docs
        .map((d) => {
          const data = d.data() as Omit<ReceiptRecord, 'id'>;
          return {
            id: d.id,
            ...data,
            ownerId: data.ownerId || ownerId,
          } as ReceiptRecord;
        })
        .filter((r) => {
          const recFlat = r.flatNoNorm || normalizeStr(r.flatNo);
          if (recFlat !== flatNorm) return false;
          if (tenantId !== undefined && tenantId !== null && String(tenantId).trim() !== '') {
            return String(r.tenantId) === String(tenantId);
          }
          return true;
        })
        .sort(
          (a, b) =>
            getRecordTimestamp(b.createdAt, b.paymentDate) -
            getRecordTimestamp(a.createdAt, a.paymentDate)
        );
      callback(matched);
    },
    (error) => {
      console.warn('subscribeTenantReceiptsLive error:', error);
    }
  );
};

export const getTenantDocsDocId = (ownerId: string, flatNo: string): string =>
  `${ownerId}_${normalizeStr(flatNo.trim())}`;

export const saveTenantDocsToCloud = async (
  ownerId: string,
  flatNo: string,
  docs: {
    photoUrl?: string;
    nidUrl?: string;
    otherDocUrls?: string[];
    otherDocUrl?: string;
  }
): Promise<void> => {
  if (!ownerId || !flatNo.trim()) {
    throw new Error('Tenant owner and flat number are required to save documents.');
  }
  const payload: Record<string, any> = {
    ownerId,
    flatNo: flatNo.trim(),
    updatedAt: serverTimestamp(),
  };
  if (docs.photoUrl !== undefined) payload.photoUrl = docs.photoUrl;
  if (docs.nidUrl !== undefined) payload.nidUrl = docs.nidUrl;
  if (docs.otherDocUrls !== undefined || docs.otherDocUrl !== undefined) {
    const otherDocUrls = normalizeDriveFileUrls(docs.otherDocUrls, docs.otherDocUrl);
    payload.otherDocUrls = otherDocUrls;
    payload.otherDocUrl = otherDocUrls[0] || '';
  }

  const ref = doc(db, 'tenant_docs', getTenantDocsDocId(ownerId, flatNo));
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const existing = snapshot.exists() ? snapshot.data() : {};
    for (const field of ['photoUrl', 'nidUrl'] as const) {
      const nextUrl = docs[field];
      const currentUrl = typeof existing[field] === 'string' ? existing[field] : '';
      if (nextUrl && currentUrl && nextUrl !== currentUrl) {
        throw new Error('বর্তমান ফাইলটি ডিলিট করার পর নতুন ফাইল আপলোড করুন।');
      }
    }
    transaction.set(ref, payload, { merge: true });
  });
};

const updateTenantOtherDocs = async (
  ownerId: string,
  flatNo: string,
  update: (urls: string[]) => string[],
  fallbackUrls: string[] = []
): Promise<string[]> => {
  if (!ownerId || !flatNo.trim()) {
    throw new Error('Tenant owner and flat number are required to save documents.');
  }
  const ref = doc(db, 'tenant_docs', getTenantDocsDocId(ownerId, flatNo));
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.exists() ? snapshot.data() : {};
    const storedUrls = normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl);
    const startingUrls = Array.isArray(data.otherDocUrls)
      ? storedUrls
      : normalizeDriveFileUrls(fallbackUrls, data.otherDocUrl);
    const nextUrls = update(startingUrls);
    transaction.set(
      ref,
      {
        ownerId,
        flatNo: flatNo.trim(),
        otherDocUrls: nextUrls,
        otherDocUrl: nextUrls[0] || '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return nextUrls;
  });
};

export const appendTenantOtherDocToCloud = (
  ownerId: string,
  flatNo: string,
  url: string,
  fallbackUrls: string[] = []
): Promise<string[]> =>
  updateTenantOtherDocs(
    ownerId,
    flatNo,
    (urls) => (urls.includes(url) ? urls : [...urls, url]),
    fallbackUrls
  );

export const removeTenantOtherDocFromCloud = (
  ownerId: string,
  flatNo: string,
  url: string
): Promise<string[]> =>
  updateTenantOtherDocs(ownerId, flatNo, (urls) =>
    urls.filter((existingUrl) => existingUrl !== url)
  );

export const subscribeTenantDocsLive = (
  ownerId: string,
  flatNo: string,
  callback: (docs: {
    photoUrl: string;
    nidUrl: string;
    otherDocUrls: string[];
  } | null) => void
) => {
  if (!ownerId || !flatNo) return () => {};
  const docId = getTenantDocsDocId(ownerId, flatNo);
  return onSnapshot(
    doc(db, 'tenant_docs', docId),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const data = snap.data();
      callback({
        photoUrl: data.photoUrl || '',
        nidUrl: data.nidUrl || '',
        otherDocUrls: normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl),
      });
    },
    (error) => {
      console.warn('subscribeTenantDocsLive error:', error);
    }
  );
};

export interface TenantDocsRecord {
  flatNo: string;
  photoUrl?: string;
  nidUrl?: string;
  otherDocUrls?: string[];
  otherDocUrl?: string;
}

export const subscribeOwnerTenantDocs = (
  ownerId: string,
  callback: (documents: TenantDocsRecord[]) => void
) => {
  const q = query(collection(db, 'tenant_docs'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      callback(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            flatNo: String(data.flatNo || ''),
            ...(typeof data.photoUrl === 'string' ? { photoUrl: data.photoUrl } : {}),
            ...(typeof data.nidUrl === 'string' ? { nidUrl: data.nidUrl } : {}),
            otherDocUrls: normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl),
            ...(typeof data.otherDocUrl === 'string'
              ? { otherDocUrl: data.otherDocUrl }
              : {}),
          };
        })
      );
    },
    (error) => {
      console.error(`Could not subscribe to tenant documents for ${ownerId}:`, error);
    }
  );
};

export const submitTenantUpdateRequest = async (params: {
  ownerId: string;
  tenantId?: number | string;
  flatNo: string;
  currentName: string;
  currentMobile: string;
  requestedName: string;
  requestedMobile: string;
  photoUrl?: string;
  nidUrl?: string;
  otherDocUrls?: string[];
  otherDocUrl?: string;
  receiptIds?: string[];
}): Promise<{ submitted: boolean; requestId?: string; permissionDenied?: boolean }> => {
  try {
    const payload: Record<string, any> = {
      ownerId: params.ownerId || '',
      flatNo: params.flatNo,
      currentName: params.currentName,
      currentMobile: params.currentMobile,
      requestedName: params.requestedName.trim(),
      requestedMobile: params.requestedMobile.trim(),
      receiptIds: params.receiptIds || [],
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (params.tenantId !== undefined && params.tenantId !== null) {
      payload.tenantId = params.tenantId;
    }
    if (params.photoUrl) payload.photoUrl = params.photoUrl;
    if (params.nidUrl) payload.nidUrl = params.nidUrl;
    if (params.otherDocUrls !== undefined || params.otherDocUrl) {
      const otherDocUrls = normalizeDriveFileUrls(params.otherDocUrls, params.otherDocUrl);
      payload.otherDocUrls = otherDocUrls;
      payload.otherDocUrl = otherDocUrls[0] || '';
    }

    const ref = await addDoc(collection(db, 'tenant_update_requests'), payload);
    return { submitted: true, requestId: ref.id };
  } catch (error: any) {
    const code = error?.code || '';
    const message = String(error?.message || '').toLowerCase();
    if (code === 'permission-denied' || message.includes('permission')) {
      console.warn('Firestore permission denied for tenant_update_requests:', error);
      return { submitted: false, permissionDenied: true };
    }
    throw error;
  }
};

export const subscribeTenantUpdateRequests = (
  ownerId: string,
  callback: (requests: TenantUpdateRequest[]) => void
) => {
  const q = query(
    collection(db, 'tenant_update_requests'),
    where('ownerId', '==', ownerId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<TenantUpdateRequest, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      callback(items);
    },
    (error) => {
      console.warn('Could not subscribe to tenant_update_requests:', error);
      callback([]);
    }
  );
};

export const approveTenantUpdateRequest = async (
  ownerId: string,
  request: TenantUpdateRequest
): Promise<void> => {
  const trimmedName = request.requestedName.trim();
  const trimmedMobile = request.requestedMobile.trim();

  // 1. Update matching tenant doc(s) in users/{ownerId}/tenants
  const tenantsColRef = collection(db, `users/${ownerId}/tenants`);
  const tenantPayload: Record<string, any> = {
    name: trimmedName,
    phone: trimmedMobile,
    ownerId,
  };
  if (request.photoUrl) tenantPayload.photoUrl = request.photoUrl;
  if (request.nidUrl) tenantPayload.nidUrl = request.nidUrl;
  if (request.otherDocUrls !== undefined || request.otherDocUrl) {
    const otherDocUrls = normalizeDriveFileUrls(
      request.otherDocUrls,
      request.otherDocUrl
    );
    tenantPayload.otherDocUrls = otherDocUrls;
    tenantPayload.otherDocUrl = otherDocUrls[0] || '';
  }

  let updatedAnyTenantDoc = false;
  if (
    request.tenantId !== undefined &&
    request.tenantId !== null &&
    String(request.tenantId).trim() !== ''
  ) {
    const byIdSnap = await getDocs(
      query(tenantsColRef, where('id', '==', Number(request.tenantId)))
    );
    if (!byIdSnap.empty) {
      await Promise.all(
        byIdSnap.docs.map((d) => updateDoc(d.ref, tenantPayload))
      );
      updatedAnyTenantDoc = true;
    }
  }

  if (!updatedAnyTenantDoc && request.flatNo) {
    const byFlatSnap = await getDocs(
      query(tenantsColRef, where('flatNo', '==', request.flatNo))
    );
    if (!byFlatSnap.empty) {
      await Promise.all(
        byFlatSnap.docs.map((d) => updateDoc(d.ref, tenantPayload))
      );
      updatedAnyTenantDoc = true;
    }
  }

  if (
    !updatedAnyTenantDoc &&
    request.tenantId !== undefined &&
    request.tenantId !== null &&
    String(request.tenantId).trim() !== ''
  ) {
    await setDoc(
      doc(db, `users/${ownerId}/tenants/${request.tenantId}`),
      { ...tenantPayload, id: Number(request.tenantId), flatNo: request.flatNo },
      { merge: true }
    );
  }

  // 2. Update ALL matching receipts in users/{ownerId}/receipts
  const nameNorm = normalizeStr(trimmedName);
  const phoneNorm = stripBDCountryCode(normalizePhone(trimmedMobile));
  const receiptUpdateData = {
    tenantName: trimmedName,
    tenantNameNorm: nameNorm,
    tenantPhone: trimmedMobile,
    tenantPhoneNorm: phoneNorm,
    updatedAt: serverTimestamp(),
  };

  const targetIds = new Set<string>(request.receiptIds || []);
  const receiptsCol = collection(db, `users/${ownerId}/receipts`);
  const flatNorm = request.flatNo ? normalizeStr(request.flatNo) : '';

  if (flatNorm) {
    let receiptsSnap = await getDocs(
      query(receiptsCol, where('flatNoNorm', '==', flatNorm))
    );
    if (receiptsSnap.empty) {
      receiptsSnap = await getDocs(receiptsCol);
    }
    receiptsSnap.docs.forEach((d) => {
      const data = d.data();
      const recFlat = data.flatNoNorm || normalizeStr(data.flatNo);
      const matchesFlat = recFlat === flatNorm;
      const matchesTenantId =
        request.tenantId !== undefined &&
        request.tenantId !== null &&
        String(data.tenantId) === String(request.tenantId);
      if (matchesFlat || matchesTenantId) {
        targetIds.add(d.id);
      }
    });
  }

  if (targetIds.size > 0) {
    await Promise.all(
      Array.from(targetIds).map((receiptId) =>
        updateDoc(doc(db, `users/${ownerId}/receipts/${receiptId}`), receiptUpdateData)
      )
    );
  }

  // 3. Sync docs to tenant_docs if included
  if (
    request.flatNo &&
    (request.photoUrl || request.nidUrl || request.otherDocUrls !== undefined || request.otherDocUrl)
  ) {
    await saveTenantDocsToCloud(ownerId, request.flatNo, {
      ...(request.photoUrl ? { photoUrl: request.photoUrl } : {}),
      ...(request.nidUrl ? { nidUrl: request.nidUrl } : {}),
      ...(request.otherDocUrls !== undefined
        ? { otherDocUrls: request.otherDocUrls }
        : {}),
      ...(request.otherDocUrl ? { otherDocUrl: request.otherDocUrl } : {}),
    });
  }

  // 4. Mark request as approved
  await updateDoc(doc(db, 'tenant_update_requests', request.id), {
    status: 'approved',
    updatedAt: serverTimestamp(),
  });
};

export const rejectTenantUpdateRequest = async (requestId: string): Promise<void> => {
  await updateDoc(doc(db, 'tenant_update_requests', requestId), {
    status: 'rejected',
    updatedAt: serverTimestamp(),
  });
};

// Tenant Complaints & Maintenance CRUD
export const createComplaint = async (
  data: Omit<ComplaintItem, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> => {
  const ref = await addDoc(collection(db, 'complaints'), {
    ...data,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
};

export const subscribeTenantComplaints = (
  flatNo: string,
  callback: (complaints: ComplaintItem[]) => void
) => {
  if (!flatNo) {
    callback([]);
    return () => {};
  }
  const q = query(collection(db, 'complaints'), where('flatNo', '==', flatNo));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintItem, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      callback(items);
    },
    (error) => {
      console.warn('Could not subscribe to tenant complaints:', error);
      callback([]);
    }
  );
};

export const subscribeAllComplaints = (
  callback: (complaints: ComplaintItem[]) => void
) => {
  return onSnapshot(
    collection(db, 'complaints'),
    (snap) => {
      const items = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintItem, 'id'>),
        }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      callback(items);
    },
    (error) => {
      console.warn('Could not subscribe to all complaints:', error);
      callback([]);
    }
  );
};

export const updateComplaintStatus = async (
  id: string,
  status: ComplaintItem['status'],
  adminNote?: string
): Promise<void> => {
  await updateDoc(doc(db, 'complaints', id), {
    status,
    ...(adminNote !== undefined ? { adminNote } : {}),
    updatedAt: serverTimestamp(),
  });
};
