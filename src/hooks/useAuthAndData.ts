import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  auth,
  authReady,
  db,
  generateTenancyId,
  getLandlordInfo,
  logAdminActivity,
  logout,
  normalizeFlatId,
  removeReceipt,
  removeTenant,
  saveLandlordInfo,
  saveReceipt,
  saveTenancyRecord,
  saveTenant,
  signInWithGoogle,
  subscribeReceipts,
  subscribeTenancyHistory,
  subscribeTenants,
  updateReceipt,
} from '../services/firebase';
import { savePublicBuildingProfile, saveTenantDocsToCloud } from '../services/publicService';
import {
  CalculationResult,
  LandlordInfo,
  ReceiptRecord,
  TenancyHistoryItem,
  Tenant,
} from '../types';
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
  const [tenancyHistory, setTenancyHistory] = useState<TenancyHistoryItem[]>([]);
  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const isAdmin = isAdminUser(user);

  useEffect(() => {
    let unsubT: (() => void) | null = null;
    let unsubR: (() => void) | null = null;
    let unsubH: (() => void) | null = null;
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
      if (unsubH) {
        unsubH();
        unsubH = null;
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

        unsubH = subscribeTenancyHistory(u.uid, setTenancyHistory);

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
        setTenancyHistory([]);
        setReceipts([]);
        setIsLoadingReceipts(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubT) unsubT();
      if (unsubR) unsubR();
      if (unsubH) unsubH();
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
        toast.success('বিল্ডিং প্রোফাইল সফলভাবে ফায়ারবেসে সেভ এবং আপডেট হয়েছে!');
      } catch (err) {
        console.error('Failed to save landlord info:', err);
        toast.error('ফায়ারবেসে সেভ করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট চেক করুন।');
      } finally {
        setIsSavingLandlord(false);
      }
    } else {
      toast('গেস্ট মোডে সেভ হয়েছে। ক্লাউডে ফায়ারবেসে স্থায়ীভাবে রাখতে গুগল দিয়ে সাইন-ইন করুন।', { icon: 'ℹ️' });
    }
  };

  const handleSaveTenant = async (updated: Tenant) => {
    const isExisting = tenants.some((t) => t.id === updated.id);
    const flatId = normalizeFlatId(updated.flatNo);
    const nextStatus = updated.status || 'active';

    if (nextStatus !== 'moved_out') {
      const targetFlatKey = (updated.flatNo || '').trim().toUpperCase().replace(/\s+/g, '');
      const occupyingTenant = tenants.find(
        (t) =>
          t.status !== 'moved_out' &&
          Number(t.id) !== Number(updated.id) &&
          (t.flatNo || '').trim().toUpperCase().replace(/\s+/g, '') === targetFlatKey
      );
      if (occupyingTenant) {
        throw new Error(
          `ফ্ল্যাট ${updated.flatNo.trim().toUpperCase()} ফাঁকা নেই! এখানে ইতিমধ্যেই ${occupyingTenant.name} আছেন। আগে তাকে Move Out করুন অথবা অন্য ফ্ল্যাট নম্বর দিন।`
        );
      }
    }

    const tenancyId = updated.tenancyId || (isExisting ? undefined : generateTenancyId());
    const moveInDate =
      updated.moveInDate || (isExisting ? undefined : new Date().toISOString().slice(0, 10));

    const enriched: Tenant = {
      ...updated,
      flatId,
      status: nextStatus,
      ...(tenancyId ? { tenancyId } : {}),
      ...(moveInDate ? { moveInDate } : {}),
    };

    if (isAdmin && user) {
      try {
        await saveTenant(user.uid, enriched);
        if (!isExisting && tenancyId) {
          await saveTenancyRecord(user.uid, {
            tenancyId,
            tenantId: enriched.id,
            flatId,
            flatNo: enriched.flatNo,
            tenantName: enriched.name,
            tenantPhone: enriched.phone,
            monthlyRent: Number(enriched.fixedRent) || 0,
            fixedWifi: Number(enriched.fixedWifi) || 0,
            moveInDate: moveInDate || new Date().toISOString().slice(0, 10),
            status: 'active',
            remainingDue: 0,
            ownerId: user.uid,
          });
          await logAdminActivity(user.uid, {
            action: 'TENANT_CREATED',
            adminId: user.uid,
            tenantId: enriched.id,
            tenancyId,
            flatId,
            flatNo: enriched.flatNo,
            description: `New tenant ${enriched.name} registered in flat ${enriched.flatNo}`,
          });
        } else {
          await logAdminActivity(user.uid, {
            action: 'TENANT_UPDATED',
            adminId: user.uid,
            tenantId: enriched.id,
            tenancyId: enriched.tenancyId,
            flatId,
            flatNo: enriched.flatNo,
            description: `Updated profile for ${enriched.name} (flat ${enriched.flatNo})`,
          });
        }
      } catch (err) {
        console.error('Failed to save tenant to cloud:', err);
        throw new Error('ভাড়াটিয়ার তথ্য ফায়ারবেসে সেভ করতে সমস্যা হয়েছে। ইন্টারনেট চেক করে আবার চেষ্টা করুন।');
      }
    }

    setTenants((prev) => {
      const exists = prev.some((t) => t.id === enriched.id);
      const next = exists
        ? prev.map((t) => (t.id === enriched.id ? enriched : t))
        : [...prev, enriched];
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });
  };

  const handleMoveOutTenant = async (params: {
    tenant: Tenant;
    moveOutDate: string;
    moveOutNote: string;
    remainingDue: number;
    settleDue: boolean;
  }) => {
    const { tenant, moveOutDate, moveOutNote, remainingDue, settleDue } = params;
    const flatId = tenant.flatId || normalizeFlatId(tenant.flatNo);
    const tenancyId = tenant.tenancyId || `TN-LEGACY-${tenant.id}`;
    const finalDue = settleDue ? 0 : remainingDue;

    const archivedTenant: Tenant = {
      ...tenant,
      flatId,
      tenancyId,
      status: 'moved_out',
      moveOutDate,
      moveOutNote,
      previousFlatNos: Array.from(
        new Set([...(tenant.previousFlatNos || []), tenant.flatNo].filter(Boolean))
      ),
    };

    if (isAdmin && user) {
      // Execute all Move Out writes atomically in a single Firestore batch
      // so partial failures never leave inconsistent state.
      const batch = writeBatch(db);

      const tenantRef = doc(db, `users/${user.uid}/tenants/${tenant.id}`);
      batch.set(tenantRef, { ...archivedTenant, ownerId: user.uid });

      const tenancyRef = doc(db, `users/${user.uid}/tenancy_history/${tenancyId}`);
      batch.set(
        tenancyRef,
        {
          tenancyId,
          tenantId: tenant.id,
          flatId,
          flatNo: tenant.flatNo,
          tenantName: tenant.name,
          tenantPhone: tenant.phone,
          monthlyRent: Number(tenant.fixedRent) || 0,
          fixedWifi: Number(tenant.fixedWifi) || 0,
          moveInDate: tenant.moveInDate || '',
          moveOutDate,
          moveOutNote,
          remainingDue: finalDue,
          status: 'closed',
          ownerId: user.uid,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      const tenantDocsRef = doc(db, 'tenant_docs', `${user.uid}_t_${String(tenant.id).trim()}`);
      batch.set(
        tenantDocsRef,
        {
          ownerId: user.uid,
          flatNo: tenant.flatNo.trim(),
          tenantId: tenant.id,
          tenancyId,
          tenancyStatus: 'moved_out',
          moveInDate: tenant.moveInDate || '',
          moveOutDate,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (settleDue && remainingDue > 0) {
        const unpaid = receipts.filter(
          (r) =>
            Number(r.tenantId) === Number(tenant.id) &&
            (Number(r.remainingDue) || 0) > 0
        );
        unpaid.forEach((oldRec) => {
          batch.update(doc(db, `users/${user.uid}/receipts/${oldRec.id}`), {
            remainingDue: 0,
            paidAmount: Number(oldRec.totalBill) || 0,
            isLatePaid: true,
            settledInMonth: `Move-Out Settlement (${moveOutDate})`,
            updatedAt: serverTimestamp(),
          });
        });
      }

      await batch.commit();

      if (settleDue && remainingDue > 0) {
        await logAdminActivity(user.uid, {
          action: 'FINAL_SETTLEMENT',
          adminId: user.uid,
          tenantId: tenant.id,
          tenancyId,
          flatId,
          flatNo: tenant.flatNo,
          description: `Final settlement completed (${remainingDue}) for ${tenant.name} in flat ${tenant.flatNo}`,
        });
      }

      await logAdminActivity(user.uid, {
        action: 'TENANT_MOVED_OUT',
        adminId: user.uid,
        tenantId: tenant.id,
        tenancyId,
        flatId,
        flatNo: tenant.flatNo,
        description: `${tenant.name} moved out from flat ${tenant.flatNo} on ${moveOutDate}. Due: ${finalDue}.`,
      });
    }

    // Only update local UI state after the Firestore batch commits successfully
    setTenants((prev) => {
      const next = prev.map((t) => (t.id === tenant.id ? archivedTenant : t));
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });
  };

  const handleReadmitTenant = async (params: {
    tenant: Tenant;
    flatNo: string;
    fixedRent: number;
    fixedWifi: number;
    moveInDate: string;
  }) => {
    const { tenant, flatNo, fixedRent, fixedWifi, moveInDate } = params;
    const trimmedFlat = flatNo.trim().toUpperCase();
    const flatId = normalizeFlatId(trimmedFlat);
    const newTenancyId = generateTenancyId();

    const reactivatedTenant: Tenant = {
      ...tenant,
      flatNo: trimmedFlat,
      flatId,
      tenancyId: newTenancyId,
      status: 'active',
      fixedRent,
      fixedWifi,
      moveInDate,
      moveOutDate: '',
      moveOutNote: '',
      previousFlatNos: Array.from(
        new Set([...(tenant.previousFlatNos || []), tenant.flatNo].filter(Boolean))
      ),
    };

    setTenants((prev) => {
      const next = prev.map((t) => (t.id === tenant.id ? reactivatedTenant : t));
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });

    if (isAdmin && user) {
      await saveTenant(user.uid, reactivatedTenant);
      await saveTenancyRecord(user.uid, {
        tenancyId: newTenancyId,
        tenantId: tenant.id,
        flatId,
        flatNo: trimmedFlat,
        tenantName: tenant.name,
        tenantPhone: tenant.phone,
        monthlyRent: fixedRent,
        fixedWifi,
        moveInDate,
        status: 'active',
        remainingDue: 0,
        ownerId: user.uid,
      });

      await saveTenantDocsToCloud(
        user.uid,
        trimmedFlat,
        {
          tenantId: tenant.id,
          tenantName: tenant.name,
          phone: tenant.phone && tenant.phone !== 'N/A' ? tenant.phone : '',
          tenancyId: newTenancyId,
          tenancyStatus: 'active',
          moveInDate,
          moveOutDate: '',
        },
        tenant.id
      );

      await logAdminActivity(user.uid, {
        action: 'TENANT_READMITTED',
        adminId: user.uid,
        tenantId: tenant.id,
        tenancyId: newTenancyId,
        flatId,
        flatNo: trimmedFlat,
        description: `Re-admitted ${tenant.name} (ID: ${tenant.id}) to flat ${trimmedFlat} under tenancy ${newTenancyId}`,
      });
    }
  };

  const handleDeleteTenant = async (id: number) => {
    if (isAdmin && user) {
      try {
        await removeTenant(user.uid, id);
      } catch (err) {
        console.error('Failed to delete tenant from cloud:', err);
        toast.error('ভাড়াটিয়া ডিলিট করতে সমস্যা হয়েছে। অনুগ্রহ করে ইন্টারনেট চেক করে আবার চেষ্টা করুন।');
        throw err;
      }
    }
    setTenants((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (!isAdmin) {
        localStorage.setItem('rentmaster_tenants', JSON.stringify(next));
      }
      return next;
    });
  };

  const handleSaveOrUpdateReceipt = async (
    calcResult: CalculationResult,
    targetReceiptId: string | null,
    existingCreatedAt?: any
  ) => {
    const matchedTenant = tenants.find((t) => Number(t.id) === Number(calcResult.tenantId));
    const effectiveTenancyId = calcResult.tenancyId || matchedTenant?.tenancyId;
    const effectiveFlatId = calcResult.flatId || normalizeFlatId(calcResult.flatNo);
    const enrichedResult: CalculationResult = {
      ...calcResult,
      ...(effectiveTenancyId ? { tenancyId: effectiveTenancyId } : {}),
      ...(effectiveFlatId ? { flatId: effectiveFlatId } : {}),
    };

    const shouldSettlePrevious =
      (Number(enrichedResult.remainingDue) || 0) <= 0 ||
      ((Number(enrichedResult.previousDue) || 0) > 0 &&
        (Number(enrichedResult.paidAmount) || 0) >= (Number(enrichedResult.previousDue) || 0));

    // Only settle unpaid receipts within the SAME tenancy (prevent mixing closed & new tenancies!)
    const earlierUnpaidReceipts = shouldSettlePrevious
      ? receipts.filter((r) => {
          if (r.id === targetReceiptId) return false;
          if (Number(r.tenantId) !== Number(enrichedResult.tenantId)) return false;
          if ((Number(r.remainingDue) || 0) <= 0) return false;
          if (effectiveTenancyId && r.tenancyId) {
            return r.tenancyId === effectiveTenancyId;
          }
          return (
            (r.flatNo || '').trim().toUpperCase() ===
            (enrichedResult.flatNo || '').trim().toUpperCase()
          );
        })
      : [];

    if (isAdmin && user) {
      const receiptData = {
        ...enrichedResult,
        landlordInfo: landlord,
      };
      if (targetReceiptId) {
        await updateReceipt(user.uid, targetReceiptId, receiptData);
      } else {
        await saveReceipt(user.uid, enrichedResult, landlord);
      }

      if (earlierUnpaidReceipts.length > 0) {
        const batch = writeBatch(db);
        earlierUnpaidReceipts.forEach((oldRec) => {
          const ref = doc(db, `users/${user.uid}/receipts/${oldRec.id}`);
          batch.update(ref, {
            remainingDue: 0,
            paidAmount: Number(oldRec.totalBill) || 0,
            isLatePaid: true,
            settledInMonth: enrichedResult.rentMonth,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
    } else {
      const guestReceiptId = targetReceiptId || `guest_${Date.now()}`;
      const guestReceipt: ReceiptRecord = {
        ...enrichedResult,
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
              settledInMonth: enrichedResult.rentMonth,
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
    tenancyHistory,
    receipts,
    isLoadingReceipts,
    handleSignIn,
    logout,
    handleUpdateLandlord,
    handleSaveTenant,
    handleMoveOutTenant,
    handleReadmitTenant,
    handleDeleteTenant,
    handleSaveOrUpdateReceipt,
    handleDeleteReceipt,
  };
};
