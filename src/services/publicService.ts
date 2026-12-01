import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { db } from './firebase';
import { NoticeItem, VacantFlatItem } from '../types';

export const fetchPublicNotices = async (): Promise<NoticeItem[]> => {
  try {
    const q = query(collection(db, 'notices'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<NoticeItem, 'id'>),
    }));
  } catch (error) {
    console.warn('Could not fetch notices from Firestore, using defaults:', error);
    return [];
  }
};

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
