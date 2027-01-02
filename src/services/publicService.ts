import {
  addDoc,
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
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
      postCode: data.postCode || '',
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

// Public Building Profile fallback (reads from public building_profile/main instead of users)
export const fetchPublicLandlordInfo = async (): Promise<LandlordInfo | null> => {
  try {
    const snap = await getDoc(doc(db, 'building_profile', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as LandlordInfo;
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
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<VacantFlatItem, 'id'>),
    }));
    // Deduplicate by normalized flat number so the same flat never shows twice in To-Let
    const uniqueByFlat = new Map<string, VacantFlatItem>();
    for (const item of items) {
      const key = (item.flatNumber || item.flatNo || item.id)
        .toString()
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '');
      if (!uniqueByFlat.has(key)) {
        uniqueByFlat.set(key, item);
      }
    }
    return Array.from(uniqueByFlat.values()).sort((a, b) => {
      const aName = (a.flatNumber || a.flatNo || '').toString();
      const bName = (b.flatNumber || b.flatNo || '').toString();
      return aName.localeCompare(bName, undefined, { numeric: true, sensitivity: 'base' });
    });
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
    const combinedQuery = query(
      receiptsRef,
      where('flatNoNorm', '==', flatNorm),
      where('tenantPhoneNorm', '==', mobileNorm),
      limit(100)
    );
    let snap = await getDocs(combinedQuery);

    if (snap.empty) {
      // Fallback for legacy receipts whose tenantPhoneNorm may include 88 country code or formatting
      const flatOnlyQuery = query(receiptsRef, where('flatNoNorm', '==', flatNorm), limit(100));
      snap = await getDocs(flatOnlyQuery);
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
  if (receipts.length === 0) {
    // Fallback for newly added tenants who do not have any receipt/bill yet
    try {
      const flatRaw = (flatInput || '').trim().toUpperCase();
      const phoneRaw = (mobileInput || '').trim();
      const flatNorm = normalizeStr(flatRaw);
      const phoneNorm = stripBDCountryCode(normalizePhone(phoneRaw));
      if (!flatNorm || !phoneNorm) return null;

      const directQuery = query(
        collection(db, 'tenant_docs'),
        where('flatNo', '==', flatRaw),
        where('phone', '==', phoneRaw),
        limit(10)
      );
      let snap = await getDocs(directQuery);

      if (snap.empty && phoneNorm !== phoneRaw) {
        const normalizedPhoneQuery = query(
          collection(db, 'tenant_docs'),
          where('flatNo', '==', flatRaw),
          where('phone', '==', phoneNorm),
          limit(10)
        );
        snap = await getDocs(normalizedPhoneQuery);
      }

      const matches = snap.docs
        .map((d): Record<string, any> => ({ id: d.id, ...(d.data() as Record<string, any>) }))
        .filter((td) => {
          const tdFlat = normalizeStr(String(td.flatNo || ''));
          const tdPhone = stripBDCountryCode(normalizePhone(String(td.phone || '')));
          return (
            tdFlat === flatNorm &&
            tdPhone !== '' &&
            tdPhone === phoneNorm &&
            Boolean(td.ownerId) &&
            td.tenantId !== undefined &&
            td.tenantId !== null &&
            String(td.tenantId).trim() !== ''
          );
        });

      if (matches.length === 0) return null;

      // Prefer active tenancy if multiple records match
      matches.sort((a, b) => {
        const aActive = a.tenancyStatus === 'moved_out' ? 0 : 1;
        const bActive = b.tenancyStatus === 'moved_out' ? 0 : 1;
        if (bActive !== aActive) return bActive - aActive;
        return String(b.moveInDate || '').localeCompare(String(a.moveInDate || ''));
      });

      const td = matches[0];
      return {
        session: {
          flatNo: String(td.flatNo || flatInput.trim().toUpperCase()),
          mobile: String(td.phone || mobileInput.trim()),
          tenantName: String(td.tenantName || 'ভাড়াটিয়া'),
          tenantId: td.tenantId,
          tenancyId: typeof td.tenancyId === 'string' && td.tenancyId ? td.tenancyId : undefined,
          ownerId: String(td.ownerId),
          photoUrl: typeof td.photoUrl === 'string' && td.photoUrl ? td.photoUrl : undefined,
          status: td.tenancyStatus === 'moved_out' ? 'moved_out' : 'active',
          moveInDate: typeof td.moveInDate === 'string' && td.moveInDate ? td.moveInDate : undefined,
          moveOutDate: typeof td.moveOutDate === 'string' && td.moveOutDate ? td.moveOutDate : undefined,
        },
        receipts: [],
      };
    } catch (err) {
      console.warn('Could not check tenant_docs for new tenant login:', err);
      return null;
    }
  }

  const tenantKeys = new Set(
    receipts.map((receipt) => `${receipt.ownerId || ''}:${String(receipt.tenantId ?? '')}`)
  );
  if (tenantKeys.size !== 1) return null;

  const latestReceipt = receipts[0];
  if (!latestReceipt.ownerId || latestReceipt.tenantId === undefined || latestReceipt.tenantId === null) {
    return null;
  }

  let status: TenantSession['status'] = 'active';
  let moveInDate: string | undefined;
  let moveOutDate: string | undefined;
  let tenancyId: string | undefined = latestReceipt.tenancyId;
  let photoUrl: string | undefined;

  try {
    const tenantDocSnap = await getDoc(
      doc(db, 'tenant_docs', getTenantDocsDocId(latestReceipt.ownerId, latestReceipt.flatNo || flatInput, latestReceipt.tenantId))
    );
    if (tenantDocSnap.exists()) {
      const td = tenantDocSnap.data();
      if (td.tenancyStatus === 'moved_out' || td.tenancyStatus === 'active') {
        status = td.tenancyStatus;
      }
      if (typeof td.moveInDate === 'string' && td.moveInDate) moveInDate = td.moveInDate;
      if (typeof td.moveOutDate === 'string' && td.moveOutDate) moveOutDate = td.moveOutDate;
      if (typeof td.tenancyId === 'string' && td.tenancyId) tenancyId = td.tenancyId;
      if (typeof td.photoUrl === 'string' && td.photoUrl) photoUrl = td.photoUrl;
    }
  } catch (err) {
    console.warn('Could not read tenant status metadata during login:', err);
  }

  return {
    session: {
      flatNo: latestReceipt.flatNo || flatInput.trim().toUpperCase(),
      mobile: latestReceipt.tenantPhone || latestReceipt.phone || mobileInput,
      tenantName: latestReceipt.tenantName || 'ভাড়াটিয়া',
      tenantId: latestReceipt.tenantId,
      tenancyId,
      ownerId: latestReceipt.ownerId,
      photoUrl,
      status,
      moveInDate,
      moveOutDate,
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
  return {
    ...loginData.session,
    photoUrl: loginData.session.photoUrl || session.photoUrl,
  };
};

export const fetchTenantReceiptsByTenantId = async (
  ownerId: string,
  tenantId: number | string,
  flatNo: string
): Promise<ReceiptRecord[]> => {
  if (!ownerId || tenantId === undefined || tenantId === null) return [];
  try {
    const receiptsRef = collection(db, `users/${ownerId}/receipts`);
    const flatNorm = normalizeStr((flatNo || '').trim());
    const hasTenantId = String(tenantId).trim() !== '';
    let snap;

    if (hasTenantId) {
      const numericId = Number(tenantId);
      const primaryValue = !Number.isNaN(numericId) ? numericId : tenantId;
      snap = await getDocs(
        query(receiptsRef, where('tenantId', '==', primaryValue), limit(200))
      );
      if (snap.empty && typeof primaryValue === 'number') {
        // Fallback if tenantId was stored as a string
        snap = await getDocs(
          query(receiptsRef, where('tenantId', '==', String(tenantId)), limit(200))
        );
      }
    } else if (flatNorm) {
      snap = await getDocs(
        query(receiptsRef, where('flatNoNorm', '==', flatNorm), limit(200))
      );
    } else {
      return [];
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
      .filter((r) => {
        if (hasTenantId) {
          return String(r.tenantId) === String(tenantId);
        }
        return Boolean(flatNorm) && (r.flatNoNorm || normalizeStr(r.flatNo)) === flatNorm;
      });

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
  const hasTenantId =
    tenantId !== undefined && tenantId !== null && String(tenantId).trim() !== '';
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
          // When tenantId is known, match strictly by tenantId so returning tenants
          // see all their receipts across flats, and same-flat tenants never mix.
          if (hasTenantId) {
            return String(r.tenantId) === String(tenantId);
          }
          const recFlat = r.flatNoNorm || normalizeStr(r.flatNo);
          return recFlat === flatNorm;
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

export const getTenantDocsDocId = (
  ownerId: string,
  flatNo: string,
  tenantId?: number | string
): string => {
  if (tenantId !== undefined && tenantId !== null && String(tenantId).trim() !== '') {
    return `${ownerId}_t_${String(tenantId).trim()}`;
  }
  return `${ownerId}_${normalizeStr(flatNo.trim())}`;
};

export const saveTenantDocsToCloud = async (
  ownerId: string,
  flatNo: string,
  docs: {
    tenantId?: number | string;
    tenantName?: string;
    phone?: string;
    tenancyId?: string;
    tenancyStatus?: 'active' | 'moved_out';
    moveInDate?: string;
    moveOutDate?: string;
    photoUrl?: string;
    nidUrl?: string;
    otherDocUrls?: string[];
    otherDocUrl?: string;
  },
  tenantIdParam?: number | string
): Promise<void> => {
  if (!ownerId || !flatNo.trim()) {
    throw new Error('Tenant owner and flat number are required to save documents.');
  }
  const effectiveTenantId =
    tenantIdParam !== undefined && tenantIdParam !== null && String(tenantIdParam).trim() !== ''
      ? tenantIdParam
      : docs.tenantId;

  const payload: Record<string, any> = {
    ownerId,
    flatNo: flatNo.trim(),
    updatedAt: serverTimestamp(),
  };
  if (effectiveTenantId !== undefined && effectiveTenantId !== null && String(effectiveTenantId).trim() !== '') {
    payload.tenantId = effectiveTenantId;
  }
  if (docs.tenantName !== undefined) payload.tenantName = docs.tenantName;
  if (docs.phone !== undefined) payload.phone = docs.phone;
  if (docs.tenancyId !== undefined) payload.tenancyId = docs.tenancyId;
  if (docs.tenancyStatus !== undefined) payload.tenancyStatus = docs.tenancyStatus;
  if (docs.moveInDate !== undefined) payload.moveInDate = docs.moveInDate;
  if (docs.moveOutDate !== undefined) payload.moveOutDate = docs.moveOutDate;
  if (docs.photoUrl !== undefined) payload.photoUrl = docs.photoUrl;
  if (docs.nidUrl !== undefined) payload.nidUrl = docs.nidUrl;
  if (docs.otherDocUrls !== undefined || docs.otherDocUrl !== undefined) {
    const otherDocUrls = normalizeDriveFileUrls(docs.otherDocUrls, docs.otherDocUrl);
    payload.otherDocUrls = otherDocUrls;
    payload.otherDocUrl = otherDocUrls[0] || '';
  }

  const ref = doc(db, 'tenant_docs', getTenantDocsDocId(ownerId, flatNo, effectiveTenantId));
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
  fallbackUrls: string[] = [],
  tenantId?: number | string
): Promise<string[]> => {
  if (!ownerId || !flatNo.trim()) {
    throw new Error('Tenant owner and flat number are required to save documents.');
  }
  const ref = doc(db, 'tenant_docs', getTenantDocsDocId(ownerId, flatNo, tenantId));
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const data = snapshot.exists() ? snapshot.data() : {};
    const storedUrls = normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl);
    const startingUrls = Array.isArray(data.otherDocUrls)
      ? storedUrls
      : normalizeDriveFileUrls(fallbackUrls, data.otherDocUrl);
    const nextUrls = update(startingUrls);
    const nextPayload: Record<string, any> = {
      ownerId,
      flatNo: flatNo.trim(),
      otherDocUrls: nextUrls,
      otherDocUrl: nextUrls[0] || '',
      updatedAt: serverTimestamp(),
    };
    if (tenantId !== undefined && tenantId !== null && String(tenantId).trim() !== '') {
      nextPayload.tenantId = tenantId;
    }
    transaction.set(ref, nextPayload, { merge: true });
    return nextUrls;
  });
};

export const appendTenantOtherDocToCloud = (
  ownerId: string,
  flatNo: string,
  url: string,
  fallbackUrls: string[] = [],
  tenantId?: number | string
): Promise<string[]> =>
  updateTenantOtherDocs(
    ownerId,
    flatNo,
    (urls) => (urls.includes(url) ? urls : [...urls, url]),
    fallbackUrls,
    tenantId
  );

export const removeTenantOtherDocFromCloud = (
  ownerId: string,
  flatNo: string,
  url: string,
  tenantId?: number | string
): Promise<string[]> =>
  updateTenantOtherDocs(
    ownerId,
    flatNo,
    (urls) => urls.filter((existingUrl) => existingUrl !== url),
    [],
    tenantId
  );

export const subscribeTenantDocsLive = (
  ownerId: string,
  flatNo: string,
  callback: (docs: {
    photoUrl: string;
    nidUrl: string;
    otherDocUrls: string[];
    tenancyStatus?: 'active' | 'moved_out';
    moveInDate?: string;
    moveOutDate?: string;
  } | null) => void,
  tenantId?: number | string
) => {
  if (!ownerId || !flatNo) return () => {};
  const primaryDocId = getTenantDocsDocId(ownerId, flatNo, tenantId);
  const legacyDocId = getTenantDocsDocId(ownerId, flatNo);

  return onSnapshot(
    doc(db, 'tenant_docs', primaryDocId),
    async (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        callback({
          photoUrl: data.photoUrl || '',
          nidUrl: data.nidUrl || '',
          otherDocUrls: normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl),
          tenancyStatus:
            data.tenancyStatus === 'moved_out' || data.tenancyStatus === 'active'
              ? data.tenancyStatus
              : undefined,
          moveInDate: typeof data.moveInDate === 'string' ? data.moveInDate : undefined,
          moveOutDate: typeof data.moveOutDate === 'string' ? data.moveOutDate : undefined,
        });
        return;
      }
      // Backward-compatible fallback for legacy flat-keyed documents
      if (primaryDocId !== legacyDocId) {
        try {
          const legacySnap = await getDoc(doc(db, 'tenant_docs', legacyDocId));
          if (legacySnap.exists()) {
            const data = legacySnap.data();
            callback({
              photoUrl: data.photoUrl || '',
              nidUrl: data.nidUrl || '',
              otherDocUrls: normalizeDriveFileUrls(data.otherDocUrls, data.otherDocUrl),
            });
            return;
          }
        } catch (err) {
          console.warn('Legacy tenant_docs fallback read failed:', err);
        }
      }
      callback(null);
    },
    (error) => {
      console.warn('subscribeTenantDocsLive error:', error);
    }
  );
};

export interface TenantDocsRecord {
  flatNo: string;
  tenantId?: number | string;
  tenantName?: string;
  phone?: string;
  tenancyId?: string;
  tenancyStatus?: 'active' | 'moved_out';
  moveInDate?: string;
  moveOutDate?: string;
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
            ...(data.tenantId !== undefined ? { tenantId: data.tenantId } : {}),
            ...(typeof data.tenantName === 'string' ? { tenantName: data.tenantName } : {}),
            ...(typeof data.phone === 'string' ? { phone: data.phone } : {}),
            ...(typeof data.tenancyId === 'string' ? { tenancyId: data.tenancyId } : {}),
            ...(data.tenancyStatus === 'active' || data.tenancyStatus === 'moved_out'
              ? { tenancyStatus: data.tenancyStatus }
              : {}),
            ...(typeof data.moveInDate === 'string' ? { moveInDate: data.moveInDate } : {}),
            ...(typeof data.moveOutDate === 'string' ? { moveOutDate: data.moveOutDate } : {}),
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

  // 2. Update ONLY receipts belonging to this specific tenant (never overwrite previous tenant's receipts)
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
  const hasRequestTenantId =
    request.tenantId !== undefined &&
    request.tenantId !== null &&
    String(request.tenantId).trim() !== '';

  if (hasRequestTenantId || flatNorm) {
    const receiptsSnap = await getDocs(receiptsCol);
    receiptsSnap.docs.forEach((d) => {
      const data = d.data();
      if (hasRequestTenantId) {
        if (String(data.tenantId) === String(request.tenantId)) {
          targetIds.add(d.id);
        }
      } else {
        const recFlat = data.flatNoNorm || normalizeStr(data.flatNo);
        if (recFlat === flatNorm) {
          targetIds.add(d.id);
        }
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

  // 3. Sync docs to tenant_docs keyed by tenantId if included
  if (
    request.flatNo &&
    (request.photoUrl || request.nidUrl || request.otherDocUrls !== undefined || request.otherDocUrl)
  ) {
    await saveTenantDocsToCloud(
      ownerId,
      request.flatNo,
      {
        tenantId: request.tenantId,
        ...(request.photoUrl ? { photoUrl: request.photoUrl } : {}),
        ...(request.nidUrl ? { nidUrl: request.nidUrl } : {}),
        ...(request.otherDocUrls !== undefined
          ? { otherDocUrls: request.otherDocUrls }
          : {}),
        ...(request.otherDocUrl ? { otherDocUrl: request.otherDocUrl } : {}),
      },
      request.tenantId
    );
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
  callback: (complaints: ComplaintItem[]) => void,
  tenantId?: number | string,
  mobile?: string
) => {
  const hasTenantId =
    tenantId !== undefined && tenantId !== null && String(tenantId).trim() !== '';
  if (!flatNo && !hasTenantId) {
    callback([]);
    return () => {};
  }
  const mobileNorm = stripBDCountryCode(normalizePhone(mobile || ''));
  const colRef = collection(db, 'complaints');
  const numericTenantId =
    hasTenantId && !Number.isNaN(Number(tenantId)) ? Number(tenantId) : null;
  const q = hasTenantId
    ? query(
        colRef,
        where('tenantId', '==', numericTenantId !== null ? numericTenantId : tenantId)
      )
    : query(colRef, where('flatNo', '==', flatNo));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ComplaintItem, 'id'>),
        }))
        .filter((item) => {
          if (hasTenantId) {
            if (item.tenantId !== undefined && item.tenantId !== null && String(item.tenantId).trim() !== '') {
              return String(item.tenantId) === String(tenantId);
            }
            // Legacy complaint without tenantId: match by flatNo AND mobile when available
            const itemFlatNorm = normalizeStr(item.flatNo || '');
            const targetFlatNorm = normalizeStr(flatNo || '');
            if (!itemFlatNorm || itemFlatNorm !== targetFlatNorm) return false;
            if (mobileNorm) {
              const itemPhoneNorm = stripBDCountryCode(normalizePhone(item.mobile || ''));
              return Boolean(itemPhoneNorm && itemPhoneNorm === mobileNorm);
            }
            return true;
          }
          return true;
        })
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
