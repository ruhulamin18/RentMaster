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
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  BuildingRuleItem,
  LandlordInfo,
  NoticeItem,
  ReceiptRecord,
  VacantFlatItem,
} from '../types';
import { normalizePhone, normalizeStr } from '../utils/searchHelpers';
import { getRecordTimestamp } from '../utils/formatters';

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
      .map((d) => ({ id: d.id, ...d.data() } as ReceiptRecord))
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
