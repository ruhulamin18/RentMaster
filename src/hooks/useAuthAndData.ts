import React, { useEffect, useState } from 'react';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  auth,
  authReady,
  db,
  getLandlordInfo,
  logout,
  removeReceipt,
  removeTenant,
  saveLandlordInfo,
  saveReceipt,
  saveTenant,
  signInWithGoogle,
  subscribeReceipts,
  subscribeTenants,
  updateReceipt,
} from '../services/firebase';
import { savePublicBuildingProfile } from '../services/publicService';
import { CalculationResult, LandlordInfo, ReceiptRecord, Tenant } from '../types';
import {
  getStoredTenants,
  INITIAL_TENANTS,
  isAdminUser,
  LANDLORD_DEFAULT,
  mergeTenants,
  UNAUTHORIZED_ADMIN_MESSAGE,
} from '../utils/constants';
import { getRecordTimestamp } from '../utils/formatters';

export const useAuthAndData = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [landlord, setLandlord] = useState<LandlordInfo>(LANDLORD_DEFAULT);
  const [isSavingLandlord, setIsSavingLandlord] = useState(false);
  const [tenants, setTenants] = useState<Tenant[]>(getStoredTenants);
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const isAdmin = isAdminUser(user);

  useEffect(() => {
    let unsubT: (() => void) | null = null;
    let unsubR: (() => void) | null = null;
    let hasAttemptedSeed = false;
    let hasInitialAuthState = false;
    let hasResolvedRedirect = false;

    const markAuthReady = () => {
      if (hasInitialAuthState && hasResolvedRedirect) {
        setIsAuthReady(true);
      }
    };

    const initRedirectSignIn = async () => {
      try {
        await authReady;
        const redirectResult = await getRedirectResult(auth);
        if (redirectResult?.user) {
          if (!isAdminUser(redirectResult.user)) {
            await logout();
            setUser(null);
            setAuthError(UNAUTHORIZED_ADMIN_MESSAGE);
            return;
          }
          console.log(
            'Firebase redirect sign-in completed:',
            redirectResult.user.email || redirectResult.user.uid
          );
          setUser(redirectResult.user);
          setAuthError('');
        }
      } catch (redirectError) {
        console.error('Firebase redirect result error:', redirectError);
        setAuthError(
          redirectError instanceof Error
            ? redirectError.message
            : 'Google sign-in failed. Please try again.'
        );
      } finally {
        hasResolvedRedirect = true;
        markAuthReady();
        setIsSigningIn(false);
      }
    };

    initRedirectSignIn();

    const unsubscribeAuth = onAuthStateChanged(auth, async (u) => {
      hasInitialAuthState = true;
      if (unsubT) {
        unsubT();
        unsubT = null;
      }
      if (unsubR) {
        unsubR();
        unsubR = null;
      }

      if (u && !isAdminUser(u)) {
        setUser(null);
        setAuthError(UNAUTHORIZED_ADMIN_MESSAGE);
        setIsSigningIn(false);
        logout();
        markAuthReady();
        return;
      }

      setUser(u);
      markAuthReady();
      if (u) {
        setAuthError('');
        setIsSigningIn(false);
        try {
          const cloudLandlord = await getLandlordInfo(u.uid);
          if (cloudLandlord) {
            setLandlord({
              ...LANDLORD_DEFAULT,
              ...cloudLandlord,
              defaultGasBill:
                cloudLandlord.defaultGasBill !== undefined
                  ? cloudLandlord.defaultGasBill
                  : 1080,
              defaultGarbageBill:
                cloudLandlord.defaultGarbageBill !== undefined
                  ? cloudLandlord.defaultGarbageBill
                  : 50,
              defaultWaterBill:
                cloudLandlord.defaultWaterBill !== undefined
                  ? cloudLandlord.defaultWaterBill
                  : 0,
            });
          } else {
            setLandlord({
              houseName: '',
              houseNo: '',
              name: u.displayName || '',
              mobile: u.phoneNumber || '',
              address: '',
              defaultGasBill: 1080,
              defaultGarbageBill: 50,
              defaultWaterBill: 0,
            });
          }
        } catch (profileError) {
          console.error('Failed to load landlord profile after sign-in:', profileError);
          setLandlord({
            houseName: '',
            houseNo: '',
            name: u.displayName || '',
            mobile: u.phoneNumber || '',
            address: '',
            defaultGasBill: 1080,
            defaultGarbageBill: 50,
            defaultWaterBill: 0,
          });
        }

        unsubT = subscribeTenants(u.uid, (cloudTenants) => {
          if (cloudTenants.length > 0) {
            hasAttemptedSeed = true;
            setTenants(mergeTenants(cloudTenants));
          } else if (!hasAttemptedSeed) {
            hasAttemptedSeed = true;
            INITIAL_TENANTS.forEach((t) => saveTenant(u.uid, t));
            setTenants(INITIAL_TENANTS);
          } else {
            setTenants([]);
          }
        });

        setIsLoadingReceipts(true);
        unsubR = subscribeReceipts(u.uid, (cloudReceipts) => {
          const unique = Array.from(
            new Map(cloudReceipts.map((item) => [item.id, item])).values()
          );
          setReceipts(
            unique.sort(
              (a, b) => getRecordTimestamp(b.createdAt) - getRecordTimestamp(a.createdAt)
            )
          );
          setIsLoadingReceipts(false);
        });
      } else {
        setLandlord(LANDLORD_DEFAULT);
        setTenants(getStoredTenants());
        setReceipts([]);
        setIsLoadingReceipts(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubT) unsubT();
      if (unsubR) unsubR();
    };
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      localStorage.setItem('rentmaster_tenants', JSON.stringify(tenants));
    }
  }, [tenants, isAdmin]);

  const handleSignIn = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (isSigningIn) return;
    setAuthError('');
    setIsSigningIn(true);
    try {
      const result = await signInWithGoogle();
      if (result?.user) {
        if (!isAdminUser(result.user)) {
          await logout();
          setUser(null);
          setAuthError(UNAUTHORIZED_ADMIN_MESSAGE);
          setIsSigningIn(false);
          return;
        }
        setUser(result.user);
      }
      setAuthError('');
      setIsSigningIn(false);
    } catch (error) {
      console.error('Google sign-in failed:', error);
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Google sign-in failed. Please try again.'
      );
      setIsSigningIn(false);
    }
  };

  const handleUpdateLandlord = async (updated: LandlordInfo) => {
    setLandlord(updated);
    if (isAdmin && user) {
      setIsSavingLandlord(true);
      try {
        await Promise.all([
          saveLandlordInfo(user.uid, updated),
          savePublicBuildingProfile(updated),
        ]);
        alert('বিল্ডিং প্রোফাইল সফলভাবে ফায়ারবেসে সেভ এবং আপডেট হয়েছে!');
      } catch (err) {
        console.error('Failed to save landlord info:', err);
        alert('ফায়ারবেসে সেভ করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট চেক করুন।');
      } finally {
        setIsSavingLandlord(false);
      }
    } else {
      alert('গেস্ট মোডে সেভ হয়েছে। ক্লাউডে ফায়ারবেসে স্থায়ীভাবে রাখতে গুগল দিয়ে সাইন-ইন করুন।');
    }
  };

  const handleSaveTenant = async (updated: Tenant) => {
    setTenants((prev) => {
      const exists = prev.some((t) => t.id === updated.id);
      const next = exists
        ? prev.map((t) => (t.id === updated.id ? updated : t))
        : [...prev, updated];
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });

    if (isAdmin && user) {
      try {
        await saveTenant(user.uid, updated);
      } catch (err) {
        console.error('Failed to save tenant to cloud:', err);
      }
    }
  };

  const handleDeleteTenant = async (id: number) => {
    setTenants((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });
    if (isAdmin && user) {
      try {
        await removeTenant(user.uid, id);
      } catch (err) {
        console.error('Failed to delete tenant from cloud:', err);
      }
    }
  };

  const handleSaveOrUpdateReceipt = async (
    calcResult: CalculationResult,
    targetReceiptId: string | null,
    existingCreatedAt?: any
  ) => {
    const shouldSettlePrevious =
      (Number(calcResult.remainingDue) || 0) <= 0 ||
      ((Number(calcResult.previousDue) || 0) > 0 &&
        (Number(calcResult.paidAmount) || 0) >= (Number(calcResult.previousDue) || 0));

    const earlierUnpaidReceipts = shouldSettlePrevious
      ? receipts.filter(
          (r) =>
            r.id !== targetReceiptId &&
            Number(r.tenantId) === Number(calcResult.tenantId) &&
            (Number(r.remainingDue) || 0) > 0
        )
      : [];

    if (isAdmin && user) {
      const receiptData = {
        ...calcResult,
        landlordInfo: landlord,
      };
      if (targetReceiptId) {
        await updateReceipt(user.uid, targetReceiptId, receiptData);
      } else {
        await saveReceipt(user.uid, calcResult, landlord);
      }

      if (earlierUnpaidReceipts.length > 0) {
        const batch = writeBatch(db);
        earlierUnpaidReceipts.forEach((oldRec) => {
          const ref = doc(db, `users/${user.uid}/receipts/${oldRec.id}`);
          batch.update(ref, {
            remainingDue: 0,
            paidAmount: Number(oldRec.totalBill) || 0,
            isLatePaid: true,
            settledInMonth: calcResult.rentMonth,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
    } else {
      const guestReceiptId = targetReceiptId || `guest_${Date.now()}`;
      const guestReceipt: ReceiptRecord = {
        ...calcResult,
        id: guestReceiptId,
        landlordInfo: landlord,
        createdAt: existingCreatedAt || new Date(),
      };
      setReceipts((prev) => {
        const updatedPrev = prev.map((r) => {
          if (earlierUnpaidReceipts.some((oldRec) => oldRec.id === r.id)) {
            return {
              ...r,
              remainingDue: 0,
              paidAmount: Number(r.totalBill) || 0,
              isLatePaid: true,
              settledInMonth: calcResult.rentMonth,
            };
          }
          return r;
        });
        const exists = updatedPrev.some((r) => r.id === guestReceiptId);
        return exists
          ? updatedPrev.map((r) => (r.id === guestReceiptId ? guestReceipt : r))
          : [guestReceipt, ...updatedPrev];
      });
    }
  };

  const handleDeleteReceipt = async (id: string) => {
    try {
      if (isAdmin && user) {
        await removeReceipt(user.uid, id);
      } else {
        setReceipts((prev) => prev.filter((r) => r.id !== id));
      }
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  return {
    user,
    isAdmin,
    isAuthReady,
    isSigningIn,
    authError,
    landlord,
    setLandlord,
    isSavingLandlord,
    tenants,
    receipts,
    isLoadingReceipts,
    handleSignIn,
    logout,
    handleUpdateLandlord,
    handleSaveTenant,
    handleDeleteTenant,
    handleSaveOrUpdateReceipt,
    handleDeleteReceipt,
  };
};
