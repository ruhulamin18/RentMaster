import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Calendar,
  Camera,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  IdCard,
  LogIn,
  MapPin,
  Phone,
  Receipt,
  Save,
  Trash2,
  Upload,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { LandlordInfo, ReceiptRecord, TenantSession } from '../../types';
import {
  fetchTenantReceipts,
  fetchTenantReceiptsByTenantId,
  subscribePublicBuildingProfile,
  subscribeTenantReceiptsLive,
  submitTenantUpdateRequest,
} from '../../services/publicService';
import {
  DEFAULT_DRIVE_SCRIPT_URL,
  deleteFileFromDrive,
  extractDriveFileId,
  getDriveImagePreviewUrl,
  uploadFileToDrive,
} from '../../services/driveService';
import { cleanPhoneNumber, formatCurrency } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';
import { DocType } from '../common/DocumentUploadCard';

interface TenantPortalViewProps {
  session: TenantSession | null;
  onLoginSuccess: (session: TenantSession) => void;
  onUpdateSession: (session: TenantSession) => void;
  onViewReceipt: (receipt: ReceiptRecord) => void;
}

const getInitials = (name: string): string => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const getStatusBadge = (rec: ReceiptRecord) => {
  const due = Number(rec.remainingDue) || 0;
  const paid = Number(rec.paidAmount) || 0;

  if (due <= 0 && rec.isLatePaid) {
    return {
      label: 'পরিশোধিত (বিলম্বে)',
      subtext: rec.settledInMonth ? `${rec.settledInMonth}-এ পরিশোধিত` : undefined,
      classes: 'bg-amber-50 text-amber-800 border border-amber-200',
    };
  }
  if (due <= 0) {
    return {
      label: 'পরিশোধিত',
      subtext: undefined,
      classes: 'bg-emerald-50 text-[#047857] border border-emerald-200',
    };
  }
  if (paid > 0) {
    return {
      label: 'আংশিক',
      subtext: undefined,
      classes: 'bg-amber-50 text-amber-800 border border-amber-200',
    };
  }
  return {
    label: 'বকেয়া',
    subtext: undefined,
    classes: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
};

export const TenantPortalView: React.FC<TenantPortalViewProps> = ({
  session,
  onLoginSuccess,
  onUpdateSession,
  onViewReceipt,
}) => {
  const [flatInput, setFlatInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [buildingProfile, setBuildingProfile] = useState<Partial<LandlordInfo> | null>(null);

  const [photoUrl, setPhotoUrl] = useState('');
  const [photoLoadError, setPhotoLoadError] = useState(false);
  const [nidUrl, setNidUrl] = useState('');
  const [otherDocUrl, setOtherDocUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState<DocType | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocType | null>(null);
  const [docPendingDelete, setDocPendingDelete] = useState<{
    type: DocType;
    title: string;
    url: string;
  } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    url: string;
  } | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileSaveMessage, setProfileSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const docsStorageKey = session
    ? `rentmaster_tenant_docs_${session.flatNo}_${cleanPhoneNumber(session.mobile)}`
    : null;

  useEffect(() => {
    setPhotoLoadError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!docsStorageKey) {
      setPhotoUrl('');
      setNidUrl('');
      setOtherDocUrl('');
      return;
    }
    try {
      const saved = localStorage.getItem(docsStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setPhotoUrl(parsed.photoUrl || '');
        setNidUrl(parsed.nidUrl || '');
        setOtherDocUrl(parsed.otherDocUrl || '');
      }
    } catch (err) {
      console.warn('Could not read saved tenant docs:', err);
    }
  }, [docsStorageKey]);

  const persistDocs = (next: {
    photoUrl: string;
    nidUrl: string;
    otherDocUrl: string;
  }) => {
    if (!docsStorageKey) return;
    try {
      localStorage.setItem(docsStorageKey, JSON.stringify(next));
    } catch (err) {
      console.warn('Could not save tenant docs locally:', err);
    }
  };

  const activeScriptUrl = (
    buildingProfile?.driveUploadScriptUrl || DEFAULT_DRIVE_SCRIPT_URL
  ).trim();

  const handleTenantFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    docType: DocType
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !session) return;

    setDocError(null);
    setUploadingDoc(docType);
    try {
      const url = await uploadFileToDrive(
        file,
        session.flatNo,
        session.tenantName,
        docType,
        activeScriptUrl
      );
      const next = {
        photoUrl: docType === 'photo' ? url : photoUrl,
        nidUrl: docType === 'nid' ? url : nidUrl,
        otherDocUrl: docType === 'other' ? url : otherDocUrl,
      };
      setPhotoUrl(next.photoUrl);
      setNidUrl(next.nidUrl);
      setOtherDocUrl(next.otherDocUrl);
      persistDocs(next);

      if (docType === 'photo') {
        onUpdateSession({ ...session, photoUrl: next.photoUrl });
      }
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : 'Google Drive-এ আপলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setUploadingDoc(null);
    }
  };

  const confirmDeleteTenantDoc = async () => {
    if (!docPendingDelete) return;
    const { type: docType, url: currentUrl } = docPendingDelete;
    setDocPendingDelete(null);
    setDocError(null);
    setDeletingDoc(docType);
    try {
      await deleteFileFromDrive(currentUrl, activeScriptUrl);
      const next = {
        photoUrl: docType === 'photo' ? '' : photoUrl,
        nidUrl: docType === 'nid' ? '' : nidUrl,
        otherDocUrl: docType === 'other' ? '' : otherDocUrl,
      };
      setPhotoUrl(next.photoUrl);
      setNidUrl(next.nidUrl);
      setOtherDocUrl(next.otherDocUrl);
      persistDocs(next);

      if (docType === 'photo' && session) {
        onUpdateSession({ ...session, photoUrl: '' });
      }
    } catch (err) {
      setDocError(
        err instanceof Error ? err.message : 'Google Drive থেকে ডিলিট করতে সমস্যা হয়েছে।'
      );
    } finally {
      setDeletingDoc(null);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((profile) => {
      setBuildingProfile(profile);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setReceipts([]);
      return;
    }

    let active = true;
    const load = async () => {
      setIsLoadingReceipts(true);
      let data = await fetchTenantReceipts(session.flatNo, session.mobile);
      if (data.length === 0 && session.ownerId && session.tenantId !== undefined) {
        data = await fetchTenantReceiptsByTenantId(
          session.ownerId,
          session.tenantId,
          session.flatNo
        );
      }
      if (!active) return;
      setReceipts(data);
      setIsLoadingReceipts(false);

      if (data.length > 0) {
        const latest = data[0];
        const nextName = latest.tenantName || session.tenantName;
        const nextMobile = latest.tenantPhone || latest.phone || session.mobile;
        const nextOwnerId = session.ownerId || latest.ownerId;
        const nextTenantId = session.tenantId ?? latest.tenantId;

        if (
          nextName !== session.tenantName ||
          nextMobile !== session.mobile ||
          nextOwnerId !== session.ownerId ||
          nextTenantId !== session.tenantId
        ) {
          onUpdateSession({
            ...session,
            tenantName: nextName,
            mobile: nextMobile,
            ownerId: nextOwnerId,
            tenantId: nextTenantId,
          });
        }
      }
    };
    load();
    let unsubLive: (() => void) | null = null;
    if (session.ownerId) {
      unsubLive = subscribeTenantReceiptsLive(
        session.ownerId,
        session.flatNo,
        session.tenantId,
        (liveData) => {
          if (!active || liveData.length === 0) return;
          setReceipts(liveData);
          const latest = liveData[0];
          const nextName = latest.tenantName || session.tenantName;
          const nextMobile = latest.tenantPhone || latest.phone || session.mobile;
          if (nextName !== session.tenantName || nextMobile !== session.mobile) {
            onUpdateSession({
              ...session,
              tenantName: nextName,
              mobile: nextMobile,
            });
          }
        }
      );
    }
    const handleFocus = () => {
      load();
    };
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      if (unsubLive) unsubLive();
      window.removeEventListener('focus', handleFocus);
    };
  }, [session?.flatNo, session?.mobile, session?.ownerId, session?.tenantId]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFlat = flatInput.trim();
    const cleanMobile = mobileInput.trim();
    if (!cleanFlat || !cleanMobile) {
      setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
      return;
    }

    setLoginError('');
    setIsLoggingIn(true);
    try {
      const matched = await fetchTenantReceipts(cleanFlat, cleanMobile);
      if (matched.length === 0) {
        setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
        setIsLoggingIn(false);
        return;
      }

      const latest = matched[0];
      const flatNo = latest.flatNo || cleanFlat.toUpperCase();
      const mobile = latest.tenantPhone || latest.phone || cleanMobile;
      let savedPhotoUrl = '';
      try {
        const savedDocsRaw = localStorage.getItem(
          `rentmaster_tenant_docs_${flatNo}_${cleanPhoneNumber(mobile)}`
        );
        if (savedDocsRaw) {
          savedPhotoUrl = JSON.parse(savedDocsRaw).photoUrl || '';
        }
      } catch {
        savedPhotoUrl = '';
      }

      const nextSession: TenantSession = {
        flatNo,
        mobile,
        tenantName: latest.tenantName || 'ভাড়াটিয়া',
        tenantId: latest.tenantId,
        ownerId: latest.ownerId,
        photoUrl: savedPhotoUrl || undefined,
      };

      setReceipts(matched);
      onLoginSuccess(nextSession);
    } catch (err) {
      console.error('Tenant login failed:', err);
      setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const summary = useMemo(() => {
    const latest = receipts[0] || null;
    const currentDue = latest ? Math.max(0, Number(latest.remainingDue) || 0) : 0;
    const totalPaid = receipts.reduce(
      (sum, rec) => sum + (Number(rec.paidAmount) || 0),
      0
    );
    return {
      latest,
      currentDue,
      totalPaid,
    };
  }, [receipts]);

  const houseName = buildingProfile?.houseName || 'Hazi Vila';
  const ownerTel = cleanPhoneNumber(buildingProfile?.mobile || '01712011254') || '01712011254';

  const openEditModal = () => {
    if (!session) return;
    setEditName(session.tenantName);
    setEditMobile(session.mobile);
    setProfileSaveMessage(null);
    setDocError(null);
    setIsEditModalOpen(true);
  };

  const handleSaveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;

    const trimmedName = editName.trim();
    const trimmedMobile = editMobile.trim();
    if (!trimmedName || !trimmedMobile) {
      setProfileSaveMessage({
        type: 'error',
        text: 'অনুগ্রহ করে নাম এবং মোবাইল নম্বর সঠিকভাবে লিখুন।',
      });
      return;
    }

    const isNameChanged = trimmedName !== session.tenantName.trim();
    const isMobileChanged = trimmedMobile !== session.mobile.trim();
    if (!isNameChanged && !isMobileChanged) {
      setProfileSaveMessage({
        type: 'error',
        text: 'নাম বা মোবাইল নম্বরে কোনো পরিবর্তন করা হয়নি।',
      });
      return;
    }

    setIsSavingProfile(true);
    setProfileSaveMessage(null);

    try {
      const ownerId = session.ownerId || receipts[0]?.ownerId || '';
      const tenantId = session.tenantId ?? receipts[0]?.tenantId;
      const receiptIds = receipts.map((r) => r.id).filter(Boolean);

      const reqResult = await submitTenantUpdateRequest({
        ownerId,
        tenantId,
        flatNo: session.flatNo,
        currentName: session.tenantName,
        currentMobile: session.mobile,
        requestedName: trimmedName,
        requestedMobile: trimmedMobile,
        photoUrl,
        nidUrl,
        otherDocUrl,
        receiptIds,
      });

      if (reqResult.permissionDenied) {
        setProfileSaveMessage({
          type: 'error',
          text: 'রিকোয়েস্ট পাঠানো যায়নি। Firebase Console-এ Firestore Rules-এ tenant_update_requests-এর অনুমতি যুক্ত করুন।',
        });
      } else if (reqResult.submitted) {
        setProfileSaveMessage({
          type: 'success',
          text: 'আপনার তথ্য পরিবর্তনের রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে! অ্যাডমিন Approve করলে ডাটাবেজে আপডেট হবে।',
        });
      }
    } catch (err) {
      console.error('Failed to submit tenant update request:', err);
      setProfileSaveMessage({
        type: 'error',
        text: 'রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const docItems = [
    {
      type: 'photo' as DocType,
      shortTitle: 'ছবি',
      title: 'ভাড়াটিয়ার ছবি',
      icon: Camera,
      accept: 'image/*',
      value: photoUrl,
    },
    {
      type: 'nid' as DocType,
      shortTitle: 'NID',
      title: 'NID / পরিচয়পত্র',
      icon: IdCard,
      accept: 'image/*,.pdf',
      value: nidUrl,
    },
    {
      type: 'other' as DocType,
      shortTitle: 'অন্যান্য',
      title: 'অন্যান্য (Image/PDF)',
      icon: FileText,
      accept: 'image/*,.pdf',
      value: otherDocUrl,
    },
  ] as const;

  // Login View
  if (!session) {
    return (
      <section className="py-8 sm:py-14 px-1">
        <div className="w-full max-w-[500px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500" />

          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <img
                src="/image/logo1.jpg"
                alt="RentMaster Logo"
                className="h-11 w-auto object-contain shrink-0"
              />
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 truncate">
                {houseName} &bull; ভাড়াটিয়া পোর্টাল
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-4 tracking-tight">
              ভাড়াটিয়া পোর্টাল
            </h1>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              আপনার ফ্ল্যাট ও মোবাইল নম্বর দিয়ে সব মাসের ভাড়ার হিসাব ও ডিজিটাল রশিদ দেখুন।
            </p>

            <form onSubmit={handleLoginSubmit} className="space-y-4 mt-6">
              <div className="space-y-1.5">
                <label htmlFor="tenant-login-flat" className="text-xs font-semibold text-slate-700 block">
                  ফ্ল্যাট নম্বর (Flat No)
                </label>
                <div className="relative flex items-center">
                  <Building2
                    className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <input
                    id="tenant-login-flat"
                    type="text"
                    value={flatInput}
                    onChange={(e) => {
                      setLoginError('');
                      setFlatInput(e.target.value.toUpperCase());
                    }}
                    placeholder="যেমন: 2A"
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50/70 border border-slate-200 text-sm sm:text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tenant-login-mobile" className="text-xs font-semibold text-slate-700 block">
                  মোবাইল নম্বর (Mobile Number)
                </label>
                <div className="relative flex items-center">
                  <Phone
                    className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <input
                    id="tenant-login-mobile"
                    type="tel"
                    inputMode="tel"
                    value={mobileInput}
                    onChange={(e) => {
                      setLoginError('');
                      setMobileInput(e.target.value);
                    }}
                    placeholder="যেমন: 017XXXXXXXX"
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50/70 border border-slate-200 text-sm sm:text-base font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                  />
                </div>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full min-h-[48px] mt-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                {isLoggingIn ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>পোর্টালে প্রবেশ করুন</span>
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-slate-100 mt-6 pt-4">
              <p className="text-xs text-slate-500 text-center leading-relaxed">
                তথ্য মিলছে না বা নম্বর পরিবর্তন করেছেন?{' '}
                <a
                  href={`tel:${ownerTel}`}
                  className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  মালিকের সাথে যোগাযোগ করুন
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Tenant Dashboard View
  const latestBadge = summary.latest ? getStatusBadge(summary.latest) : null;
  const buildingAddress = buildingProfile?.address
    ? buildingProfile.houseName
      ? `${buildingProfile.houseName}, ${buildingProfile.address}`
      : buildingProfile.address
    : 'Hazi Vila, Ruppur, Shahzadpur, Sirajganj';

  return (
    <section className="max-w-5xl mx-auto space-y-6">
      {/* Top Resident Identity Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-600 to-teal-600 p-5 sm:p-7 text-white shadow-md">
        <div
          className="pointer-events-none absolute -top-16 -right-14 w-56 h-56 rounded-full bg-white/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-12 w-48 h-48 rounded-full bg-teal-300/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (photoUrl) {
                    setPreviewDoc({ title: 'ভাড়াটিয়ার ছবি', url: photoUrl });
                  } else {
                    openEditModal();
                  }
                }}
                title={photoUrl ? 'ছবি বড় করে দেখুন' : 'প্রোফাইল ছবি আপলোড করুন'}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/15 backdrop-blur-md border-2 border-white/40 ring-4 ring-white/15 shadow-lg flex items-center justify-center text-2xl sm:text-3xl font-bold tracking-wide overflow-hidden hover:ring-white/40 transition-all cursor-pointer"
              >
                {photoUrl && !photoLoadError ? (
                  <img
                    src={getDriveImagePreviewUrl(photoUrl)}
                    alt={session.tenantName}
                    onError={() => setPhotoLoadError(true)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getInitials(session.tenantName)
                )}
              </button>
              <span
                title="ভেরিফায়েড ভাড়াটিয়া"
                className="absolute bottom-0.5 right-0.5 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white shadow-md flex items-center justify-center ring-2 ring-emerald-700"
              >
                <BadgeCheck className="w-4 h-4 sm:w-5 sm:h-5 text-sky-500" strokeWidth={2.25} aria-hidden="true" />
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white break-words">
                  {session.tenantName}
                </h1>
                <span
                  title="ভেরিফায়েড ভাড়াটিয়া"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[11px] font-semibold text-white backdrop-blur-sm"
                >
                  <BadgeCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" strokeWidth={2.25} aria-hidden="true" />
                  <span>Verified</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="bg-white/15 backdrop-blur-sm border border-white/25 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums">
                  <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>ফ্ল্যাট {session.flatNo}</span>
                </span>
                <span className="bg-black/15 border border-white/15 px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-50 inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{session.mobile}</span>
                </span>
              </div>

              <p className="mt-2.5 text-xs sm:text-sm text-emerald-50/90 inline-flex items-center gap-1.5 break-words">
                <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{buildingAddress}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openEditModal}
            className="min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 shadow-sm text-sm font-bold inline-flex items-center justify-center gap-2 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <Edit3 className="w-4 h-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>তথ্য আপডেট করুন</span>
          </button>
        </div>

        {/* Compact Document Status & Quick View Strip */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-50 shrink-0">
            <FileText className="w-3.5 h-3.5 text-emerald-200" strokeWidth={1.75} />
            <span>আমার ডকুমেন্টস:</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 sm:max-w-2xl">
            {docItems.map((docItem) => {
              const Icon = docItem.icon;
              const hasDoc = Boolean(docItem.value);
              return (
                <button
                  key={docItem.type}
                  type="button"
                  onClick={() => {
                    if (hasDoc) {
                      setPreviewDoc({ title: docItem.title, url: docItem.value });
                    } else {
                      openEditModal();
                    }
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                    hasDoc
                      ? 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
                      : 'bg-black/10 hover:bg-black/20 border-white/15 text-emerald-100/85'
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{docItem.shortTitle}</span>
                  </span>
                  {hasDoc ? (
                    <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-400/25 text-white px-2 py-0.5 rounded-md shrink-0">
                      <Eye className="w-3 h-3" strokeWidth={2} />
                      <span>দেখুন</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald-100/80 shrink-0">
                      <Upload className="w-3 h-3" strokeWidth={1.75} />
                      <span>আপলোড</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3 Compact Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="col-span-2 md:col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 flex items-center justify-between gap-3 md:block md:space-y-2">
          <div className="min-w-0 md:space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
              <span>সর্বশেষ বিলের অবস্থা</span>
              <Calendar className="hidden md:block w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base sm:text-lg font-bold text-[#0F172A] truncate mt-0.5 md:mt-0">
              {summary.latest ? summary.latest.rentMonth : '—'}
            </p>
          </div>
          {latestBadge && (
            <span className={`inline-block shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold ${latestBadge.classes}`}>
              {latestBadge.label}
            </span>
          )}
        </div>

        <div className="col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট বকেয়া</span>
            <Wallet className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p
            className={`text-lg sm:text-2xl font-bold tabular-nums truncate ${
              summary.currentDue > 0 ? 'text-rose-600' : 'text-[#059669]'
            }`}
          >
            {summary.currentDue > 0 ? formatCurrency(summary.currentDue) : formatCurrency(0)}
          </p>
          <p className="text-[11px] sm:text-xs text-[#475569] truncate">
            {summary.currentDue > 0 ? 'বকেয়া পরিশোধযোগ্য' : 'কোনো বকেয়া নেই'}
          </p>
        </div>

        <div className="col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট পরিশোধিত</span>
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-[#0F172A] tabular-nums truncate">
            {formatCurrency(summary.totalPaid)}
          </p>
          <p className="text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
            মোট {receipts.length} টি রশিদ
          </p>
        </div>
      </div>

      {/* Rent History List / Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>ভাড়ার সম্পূর্ণ হিস্ট্রি</span>
          </h2>
          <span className="text-xs font-semibold text-[#475569] tabular-nums">
            {receipts.length} টি রেকর্ড
          </span>
        </div>

        {isLoadingReceipts ? (
          <div className="py-14 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#475569]">ভাড়ার হিস্ট্রি লোড হচ্ছে...</p>
          </div>
        ) : receipts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#475569]">
            এই ফ্ল্যাটের জন্য এখনো কোনো রশিদ পাওয়া যায়নি।
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th className="px-6 py-3.5">বিলের মাস</th>
                    <th className="px-6 py-3.5">পরিশোধের তারিখ</th>
                    <th className="px-6 py-3.5 text-right">মোট বিল</th>
                    <th className="px-6 py-3.5 text-right">পরিশোধিত</th>
                    <th className="px-6 py-3.5 text-right">বকেয়া</th>
                    <th className="px-6 py-3.5">অবস্থা</th>
                    <th className="px-6 py-3.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {receipts.map((rec) => {
                    const badge = getStatusBadge(rec);
                    const due = Number(rec.remainingDue) || 0;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-bold text-[#0F172A]">{rec.rentMonth}</td>
                        <td className="px-6 py-4 text-[#475569] tabular-nums">{rec.paymentDate}</td>
                        <td className="px-6 py-4 text-right font-semibold text-[#0F172A] tabular-nums">
                          {formatCurrency(rec.totalBill)}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-[#059669] tabular-nums">
                          {formatCurrency(rec.paidAmount)}
                        </td>
                        <td
                          className={`px-6 py-4 text-right font-semibold tabular-nums ${
                            due > 0 ? 'text-rose-600' : 'text-[#475569]'
                          }`}
                        >
                          {formatCurrency(due)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${badge.classes}`}>
                              {badge.label}
                            </span>
                            {badge.subtext && (
                              <p className="text-[11px] text-[#475569]">{badge.subtext}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(rec)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            <span>রশিদ দেখুন</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {receipts.map((rec) => {
                const badge = getStatusBadge(rec);
                const due = Number(rec.remainingDue) || 0;
                return (
                  <div key={rec.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{rec.rentMonth}</p>
                        <p className="text-xs text-[#475569] tabular-nums mt-0.5">{rec.paymentDate}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${badge.classes}`}>
                          {badge.label}
                        </span>
                        {badge.subtext && (
                          <p className="text-[10px] text-[#475569] mt-0.5">{badge.subtext}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-[#E2E8F0] rounded-xl p-2.5 text-xs">
                      <div>
                        <p className="text-[#475569]">মোট বিল</p>
                        <p className="font-bold text-[#0F172A] tabular-nums mt-0.5">
                          {formatCurrency(rec.totalBill)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#475569]">পরিশোধিত</p>
                        <p className="font-bold text-[#059669] tabular-nums mt-0.5">
                          {formatCurrency(rec.paidAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#475569]">বকেয়া</p>
                        <p className={`font-bold tabular-nums mt-0.5 ${due > 0 ? 'text-rose-600' : 'text-[#475569]'}`}>
                          {formatCurrency(due)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewReceipt(rec)}
                      className="min-h-[44px] w-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>রশিদ দেখুন</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Update Information & Documents Modal */}
      {isEditModalOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
        >
          <div className="bg-white w-full max-w-xl rounded-2xl border border-[#E2E8F0] shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                  <Edit3 className="w-4 h-4" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[#0F172A] truncate">
                    তথ্য ও ডকুমেন্টস আপডেট করুন
                  </h3>
                  <p className="text-xs text-[#475569] truncate">
                    ফ্ল্যাট {session.flatNo} &bull; {houseName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                aria-label="বন্ধ করুন"
                className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E2E8F0] bg-white hover:bg-rose-50 text-[#475569] hover:text-rose-600 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-6">
              {/* Personal Info Update Form */}
              <form onSubmit={handleSaveProfileInfo} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    ব্যক্তিগত তথ্য
                  </h4>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    ফ্ল্যাট {session.flatNo}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="edit-tenant-name" className="text-xs font-semibold text-slate-700 block">
                      ভাড়াটিয়ার নাম
                    </label>
                    <div className="relative flex items-center">
                      <User
                        className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                        strokeWidth={1.75}
                      />
                      <input
                        id="edit-tenant-name"
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        required
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="edit-tenant-mobile" className="text-xs font-semibold text-slate-700 block">
                      মোবাইল নম্বর
                    </label>
                    <div className="relative flex items-center">
                      <Phone
                        className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                        strokeWidth={1.75}
                      />
                      <input
                        id="edit-tenant-mobile"
                        type="tel"
                        inputMode="tel"
                        value={editMobile}
                        onChange={(e) => setEditMobile(e.target.value)}
                        required
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-900 tabular-nums focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                {profileSaveMessage && (
                  <div
                    role="status"
                    className={`rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold border ${
                      profileSaveMessage.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {profileSaveMessage.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={2} />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                    )}
                    <span>{profileSaveMessage.text}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="w-full min-h-[44px] rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isSavingProfile ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>রিকোয়েস্ট পাঠানো হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" strokeWidth={1.75} />
                      <span>অ্যাডমিনের কাছে আপডেট রিকোয়েস্ট পাঠান</span>
                    </>
                  )}
                </button>
              </form>

              <div className="border-t border-slate-200 pt-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    ডকুমেন্টস আপলোড (Google Drive)
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    ফাইল বা ক্যামেরা দিয়ে আপলোড করুন
                  </span>
                </div>

                {docError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-rose-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                    <span>{docError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {docItems.map((docItem) => {
                    const Icon = docItem.icon;
                    const isUploading = uploadingDoc === docItem.type;
                    const isDeleting = deletingDoc === docItem.type;

                    return (
                      <div
                        key={docItem.type}
                        className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                            <Icon className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{docItem.title}</span>
                          </span>
                          {docItem.value && (
                            <button
                              type="button"
                              onClick={() =>
                                setDocPendingDelete({
                                  type: docItem.type,
                                  title: docItem.title,
                                  url: docItem.value,
                                })
                              }
                              disabled={isDeleting}
                              aria-label={`${docItem.title} মুছুন`}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 disabled:opacity-50"
                            >
                              {isDeleting ? (
                                <span className="w-3.5 h-3.5 border-2 border-rose-600 border-t-transparent rounded-full animate-spin block" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              )}
                            </button>
                          )}
                        </div>

                        {isUploading ? (
                          <div className="min-h-[44px] rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 flex flex-col justify-center gap-1.5">
                            <span className="text-[11px] font-semibold text-emerald-700 text-center">
                              আপলোড হচ্ছে...
                            </span>
                            <div className="w-full h-1.5 bg-emerald-200 rounded-full overflow-hidden">
                              <motion.div
                                className="h-full w-1/2 bg-emerald-600 rounded-full"
                                initial={{ x: '-100%' }}
                                animate={{ x: '220%' }}
                                transition={{ repeat: Infinity, duration: 1.15, ease: 'easeInOut' }}
                              />
                            </div>
                          </div>
                        ) : docItem.value ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({ title: docItem.title, url: docItem.value })
                            }
                            className="min-h-[42px] w-full rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                            <span>প্রিভিউ দেখুন</span>
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-1.5">
                            <label className="min-h-[40px] rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors">
                              <Upload className="w-3.5 h-3.5 shrink-0 text-emerald-600" strokeWidth={1.75} />
                              <span>ফাইল</span>
                              <input
                                type="file"
                                accept={docItem.accept}
                                onChange={(e) => handleTenantFileUpload(e, docItem.type)}
                                className="hidden"
                              />
                            </label>
                            <label className="min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors">
                              <Camera className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                              <span>ক্যামেরা</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="environment"
                                onChange={(e) => handleTenantFileUpload(e, docItem.type)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(docPendingDelete)}
        title="ডকুমেন্ট ডিলিট করবেন?"
        description={
          docPendingDelete
            ? `আপনি কি নিশ্চিত যে "${docPendingDelete.title}" ফাইলটি ওয়েবসাইট ও Google Drive (Trash) থেকে ডিলিট করতে চান?`
            : null
        }
        confirmLabel="হ্যাঁ, ডিলিট করুন"
        cancelLabel="বাতিল"
        icon={<Trash2 className="w-7 h-7" strokeWidth={1.75} />}
        onConfirm={confirmDeleteTenantDoc}
        onCancel={() => setDocPendingDelete(null)}
      />

      {/* In-App Document Preview Modal (View without leaving for Drive) */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewDoc(null);
          }}
        >
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#E2E8F0] shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] truncate">
                {previewDoc.title}
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-slate-50 text-xs font-semibold text-[#059669] inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Drive-এ খুলুন</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  aria-label="বন্ধ করুন"
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E2E8F0] bg-white hover:bg-rose-50 text-[#475569] hover:text-rose-600 flex items-center justify-center"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 min-h-[380px] sm:min-h-[480px]">
              {extractDriveFileId(previewDoc.url) ? (
                <iframe
                  src={`https://drive.google.com/file/d/${extractDriveFileId(
                    previewDoc.url
                  )}/preview`}
                  title={previewDoc.title}
                  className="w-full h-[380px] sm:h-[480px] border-0"
                  allow="autoplay"
                />
              ) : (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-[#475569]">প্রিভিউ লোড করা যায়নি।</p>
                  <a
                    href={previewDoc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] text-white text-xs font-semibold"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>লিংক খুলুন</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
