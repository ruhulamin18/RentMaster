import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  FileText,
  IdCard,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';
import { Tenant } from '../../types';
import {
  DEFAULT_DRIVE_SCRIPT_URL,
  deleteFileFromDrive,
  normalizeDriveFileUrls,
  uploadFileToDrive,
} from '../../services/driveService';
import {
  appendTenantOtherDocToCloud,
  removeTenantOtherDocFromCloud,
  saveTenantDocsToCloud,
} from '../../services/publicService';
import { ConfirmModal } from '../common/ConfirmModal';
import { DocType, DocumentUploadCard } from '../common/DocumentUploadCard';
import {
  getTenantCredentialStatus,
  resetTenantCredential,
  saveTenantCredential,
} from '../../services/tenantAuth';

interface TenantFormModalProps {
  isOpen: boolean;
  editingTenant: Tenant | null;
  ownerId: string;
  driveScriptUrl?: string;
  onClose: () => void;
  onSave: (tenant: Tenant) => Promise<void> | void;
}

export const TenantFormModal: React.FC<TenantFormModalProps> = ({
  isOpen,
  editingTenant,
  ownerId,
  driveScriptUrl,
  onClose,
  onSave,
}) => {
  const activeScriptUrl = (driveScriptUrl || DEFAULT_DRIVE_SCRIPT_URL).trim();

  const [photoUrl, setPhotoUrl] = useState('');
  const [nidUrl, setNidUrl] = useState('');
  const [otherDocUrls, setOtherDocUrls] = useState<string[]>([]);
  const [otherDocUrlInput, setOtherDocUrlInput] = useState('');
  const [flatNoVal, setFlatNoVal] = useState('');
  const [nameVal, setNameVal] = useState('');
  const [phoneVal, setPhoneVal] = useState('');
  const [credentialStatus, setCredentialStatus] = useState<
    'loading' | 'default' | 'custom' | 'error' | null
  >(null);
  const [credentialError, setCredentialError] = useState<string | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [credentialResetRequested, setCredentialResetRequested] = useState(false);
  const [isSavingTenant, setIsSavingTenant] = useState(false);

  const [uploadingDoc, setUploadingDoc] = useState<DocType | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<DocType | null>(null);
  const [docPendingDelete, setDocPendingDelete] = useState<{
    type: DocType;
    title: string;
    url: string;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPhotoUrl(editingTenant?.photoUrl || '');
      setNidUrl(editingTenant?.nidUrl || '');
      setOtherDocUrls(
        normalizeDriveFileUrls(editingTenant?.otherDocUrls, editingTenant?.otherDocUrl)
      );
      setOtherDocUrlInput('');
      setFlatNoVal(editingTenant?.flatNo || '');
      setNameVal(editingTenant?.name || '');
      setPhoneVal(editingTenant?.phone || '');
      setCredentialStatus(editingTenant ? 'loading' : null);
      setCredentialError(null);
      setPasswordDraft('');
      setIsPasswordVisible(false);
      setCredentialResetRequested(false);
      setUploadError(null);
      setUploadingDoc(null);
      setDeletingDoc(null);
      setDocPendingDelete(null);
    }
  }, [isOpen, editingTenant]);

  useEffect(() => {
    if (!isOpen || !editingTenant) return;
    let active = true;
    getTenantCredentialStatus(ownerId, editingTenant.id)
      .then((isCustom) => {
        if (active) setCredentialStatus(isCustom ? 'custom' : 'default');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCredentialStatus('error');
        setCredentialError(
          error instanceof Error ? error.message : 'পাসওয়ার্ডের অবস্থা পাওয়া যায়নি।'
        );
      });
    return () => {
      active = false;
    };
  }, [isOpen, editingTenant, ownerId]);

  if (!isOpen) return null;

  const confirmDeleteDocument = async () => {
    if (!docPendingDelete) return;
    const { type: docType, url: currentUrl } = docPendingDelete;
    setDocPendingDelete(null);
    setUploadError(null);
    setDeletingDoc(docType);
    try {
      await deleteFileFromDrive(currentUrl, activeScriptUrl);
      if (docType === 'photo') {
        if (editingTenant) {
          await saveTenantDocsToCloud(ownerId, flatNoVal, { photoUrl: '' });
        }
        setPhotoUrl('');
      } else if (docType === 'nid') {
        if (editingTenant) {
          await saveTenantDocsToCloud(ownerId, flatNoVal, { nidUrl: '' });
        }
        setNidUrl('');
      } else {
        const nextOtherDocUrls = editingTenant
          ? await removeTenantOtherDocFromCloud(ownerId, flatNoVal, currentUrl)
          : otherDocUrls.filter((url) => url !== currentUrl);
        setOtherDocUrls(nextOtherDocUrls);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Google Drive থেকে ডিলিট করতে সমস্যা হয়েছে।'
      );
    } finally {
      setDeletingDoc(null);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    docType: DocType
  ) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    if (docType !== 'other' && files.length > 1) {
      setUploadError('প্রোফাইল ছবি ও NID-এর জন্য একবারে একটি ফাইল নির্বাচন করুন।');
      return;
    }

    if ((docType === 'photo' && photoUrl) || (docType === 'nid' && nidUrl)) {
      setUploadError('নতুন ফাইল আপলোডের আগে বর্তমান ফাইলটি ডিলিট করুন।');
      return;
    }

    const invalidFile = files.find((file) => {
      const isImage =
        file.type.startsWith('image/') ||
        /\.(avif|bmp|gif|heic|heif|jpe?g|png|svg|webp)$/i.test(file.name);
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      return docType === 'photo' ? !isImage : !isImage && !isPdf;
    });
    if (invalidFile) {
      setUploadError(
        docType === 'photo'
          ? 'প্রোফাইল ছবির জন্য শুধু image ফাইল আপলোড করুন।'
          : 'শুধু image অথবা PDF ফাইল আপলোড করুন।'
      );
      return;
    }

    setUploadError(null);
    setUploadingDoc(docType);

    try {
      if (!flatNoVal.trim() || !nameVal.trim()) {
        throw new Error('ডকুমেন্ট আপলোডের আগে ফ্ল্যাট নম্বর ও ভাড়াটিয়ার নাম দিন।');
      }

      let nextOtherDocUrls = [...otherDocUrls];
      for (const file of files) {
        const url = await uploadFileToDrive(
          file,
          flatNoVal,
          nameVal,
          docType,
          activeScriptUrl
        );
        if (docType === 'photo') {
          if (editingTenant) {
            await saveTenantDocsToCloud(ownerId, flatNoVal, { photoUrl: url });
          }
          setPhotoUrl(url);
        } else if (docType === 'nid') {
          if (editingTenant) {
            await saveTenantDocsToCloud(ownerId, flatNoVal, { nidUrl: url });
          }
          setNidUrl(url);
        } else {
          nextOtherDocUrls = editingTenant
            ? await appendTenantOtherDocToCloud(
                ownerId,
                flatNoVal,
                url,
                nextOtherDocUrls
              )
            : [...nextOtherDocUrls, url];
          setOtherDocUrls(nextOtherDocUrls);
        }
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Google Drive-এ আপলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleAddOtherDocUrl = async () => {
    const url = otherDocUrlInput.trim();
    if (!url) return;
    try {
      new URL(url);
    } catch {
      setUploadError('একটি সঠিক ডকুমেন্ট URL লিখুন।');
      return;
    }
    if (otherDocUrls.includes(url)) {
      setUploadError('এই ডকুমেন্ট লিংকটি ইতিমধ্যে যোগ করা হয়েছে।');
      return;
    }

    let nextOtherDocUrls = [...otherDocUrls, url];
    if (editingTenant) {
      try {
        nextOtherDocUrls = await appendTenantOtherDocToCloud(
          ownerId,
          flatNoVal,
          url,
          otherDocUrls
        );
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'ডকুমেন্ট লিংক সংরক্ষণ করতে সমস্যা হয়েছে।'
        );
        return;
      }
    }
    setOtherDocUrls(nextOtherDocUrls);
    setOtherDocUrlInput('');
    setUploadError(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = ((fd.get('name') as string) || '').trim();
    const flatNo = ((fd.get('flatNo') as string) || '').trim().toUpperCase();
    const phone = phoneVal.trim();
    const address = ((fd.get('address') as string) || '').trim();
    const fixedRent = parseFloat(fd.get('fixedRent') as string) || 0;
    const fixedWifi = parseFloat(fd.get('fixedWifi') as string) || 0;

    if (!name || !flatNo) {
      alert('ফ্ল্যাট নম্বর এবং ভাড়াটিয়ার নাম দেওয়া বাধ্যতামূলক!');
      return;
    }
    if (
      editingTenant &&
      !credentialResetRequested &&
      passwordDraft.length > 0 &&
      (passwordDraft.length < 4 || passwordDraft.length > 128)
    ) {
      setCredentialError('পাসওয়ার্ড ৪ থেকে ১২৮ অক্ষরের মধ্যে হতে হবে।');
      return;
    }

    const tenantId = editingTenant ? editingTenant.id : Date.now();
    const updated: Tenant = {
      id: tenantId,
      name,
      phone: phone || 'N/A',
      address: address || 'N/A',
      flatNo,
      fixedRent,
      fixedWifi,
      photoUrl: photoUrl.trim() || undefined,
      nidUrl: nidUrl.trim() || undefined,
      otherDocUrls,
      otherDocUrl: otherDocUrls[0] || undefined,
    };

    setIsSavingTenant(true);
    setCredentialError(null);
    setUploadError(null);
    let tenantInfoSaved = false;
    try {
      await onSave(updated);
      tenantInfoSaved = true;
      if (editingTenant && (credentialResetRequested || passwordDraft)) {
        if (credentialResetRequested) {
          await resetTenantCredential(ownerId, editingTenant.id);
        } else {
          await saveTenantCredential(ownerId, editingTenant.id, passwordDraft);
        }
      }
      onClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'ভাড়াটিয়ার তথ্য বা পাসওয়ার্ড সংরক্ষণ করতে সমস্যা হয়েছে।';
      if (tenantInfoSaved) setCredentialError(message);
      else setUploadError(message);
    } finally {
      setIsSavingTenant(false);
    }
  };

  const isAnyUploading = uploadingDoc !== null || deletingDoc !== null || isSavingTenant;

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/50 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center min-h-screen"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isAnyUploading) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-2xl my-auto rounded-2xl shadow-xl border border-[#E2E8F0] flex flex-col max-h-[92vh] overflow-hidden"
      >
        <div className="p-4 sm:p-6 border-b border-[#E2E8F0] flex justify-between items-center bg-[#F8FAFC] shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              {editingTenant ? 'ভাড়াটিয়ার তথ্য সম্পাদনা' : 'নতুন ভাড়াটিয়া যোগ করুন'}
            </h2>
            <p className="text-xs font-medium text-[#475569] mt-0.5 tabular-nums">
              ফ্ল্যাট: {editingTenant?.flatNo || 'নতুন'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isAnyUploading}
            className="min-h-[40px] min-w-[40px] text-[#475569] hover:text-rose-600 hover:bg-rose-50 border border-[#E2E8F0] rounded-xl transition-colors flex items-center justify-center disabled:opacity-50"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        <form
          key={editingTenant ? `edit-${editingTenant.id}` : 'new-tenant'}
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 space-y-4 overflow-y-auto"
        >
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tenant-flat" className="text-xs font-semibold text-[#475569] block">
                ফ্ল্যাট নং *
              </label>
              <input
                id="tenant-flat"
                name="flatNo"
                value={flatNoVal}
                onChange={(e) => setFlatNoVal(e.target.value.toUpperCase())}
                placeholder="যেমন: 2A"
                required
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tenant-phone" className="text-xs font-semibold text-[#475569] block">
                মোবাইল নম্বর
              </label>
              <input
                id="tenant-phone"
                name="phone"
                type="tel"
                value={phoneVal}
                onChange={(e) => setPhoneVal(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] tabular-nums transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tenant-rent" className="text-xs font-semibold text-[#475569] block">
                নির্ধারিত ভাড়া (৳)
              </label>
              <input
                id="tenant-rent"
                name="fixedRent"
                type="number"
                min={0}
                defaultValue={editingTenant?.fixedRent || ''}
                placeholder="5500"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] tabular-nums transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tenant-wifi" className="text-xs font-semibold text-[#475569] block">
                নির্ধারিত ওয়াইফাই (৳)
              </label>
              <input
                id="tenant-wifi"
                name="fixedWifi"
                type="number"
                min={0}
                defaultValue={editingTenant?.fixedWifi || ''}
                placeholder="160"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] tabular-nums transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tenant-name" className="text-xs font-semibold text-[#475569] block">
              ভাড়াটিয়ার পূর্ণ নাম *
            </label>
            <input
              id="tenant-name"
              name="name"
              value={nameVal}
              onChange={(e) => setNameVal(e.target.value)}
              placeholder="ভাড়াটিয়ার নাম লিখুন"
              required
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tenant-address" className="text-xs font-semibold text-[#475569] block">
              স্থায়ী ঠিকানা
            </label>
            <input
              id="tenant-address"
              name="address"
              defaultValue={editingTenant?.address || ''}
              placeholder="ঠিকানা (ঐচ্ছিক)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none font-semibold text-sm text-[#0F172A] transition-colors"
            />
          </div>

          {/* Photo, NID & Others Google Drive Upload Section */}
          <div className="pt-2 border-t border-[#E2E8F0] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-[#0F172A]">
                ছবি, NID ও অন্যান্য ডকুমেন্ট (Google Drive)
              </h3>
              {!activeScriptUrl && (
                <span className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                  সেটিংস থেকে Drive Script URL দিন
                </span>
              )}
            </div>

            {uploadError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <DocumentUploadCard
                title="ভাড়াটিয়ার ছবি"
                icon={Camera}
                accept="image/*"
                value={photoUrl}
                isUploading={uploadingDoc === 'photo'}
                isDeleting={deletingDoc === 'photo'}
                placeholder="অথবা ছবির Drive লিংক..."
                onChangeUrl={setPhotoUrl}
                onDeleteFile={(url) =>
                  setDocPendingDelete({ type: 'photo', title: 'ভাড়াটিয়ার ছবি', url })
                }
                onSelectFile={(e) => handleFileUpload(e, 'photo')}
              />

              <DocumentUploadCard
                title="NID / পরিচয়পত্র"
                icon={IdCard}
                accept="image/*,.pdf"
                value={nidUrl}
                isUploading={uploadingDoc === 'nid'}
                isDeleting={deletingDoc === 'nid'}
                placeholder="অথবা NID Drive লিংক..."
                onChangeUrl={setNidUrl}
                onDeleteFile={(url) =>
                  setDocPendingDelete({ type: 'nid', title: 'NID / পরিচয়পত্র', url })
                }
                onSelectFile={(e) => handleFileUpload(e, 'nid')}
              />

              <DocumentUploadCard
                title="অন্যান্য (Image/PDF)"
                icon={FileText}
                accept="image/*,.pdf"
                value={otherDocUrls}
                isMultiple
                isUploading={uploadingDoc === 'other'}
                isDeleting={deletingDoc === 'other'}
                placeholder="অথবা Drive লিংক দিন..."
                urlInputValue={otherDocUrlInput}
                onChangeUrl={setOtherDocUrlInput}
                onAddUrl={handleAddOtherDocUrl}
                onDeleteFile={(url) =>
                  setDocPendingDelete({ type: 'other', title: 'অন্যান্য ডকুমেন্ট', url })
                }
                onSelectFile={(e) => handleFileUpload(e, 'other')}
              />
            </div>
          </div>

          {editingTenant && (
            <section className="pt-3 border-t border-[#E2E8F0] space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-700" strokeWidth={1.85} />
                <h3 className="text-xs font-bold text-[#0F172A]">
                  পোর্টাল লগইন পাসওয়ার্ড / পিন
                </h3>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative min-w-0 flex-1">
                  <label htmlFor="tenant-portal-password" className="sr-only">
                    নতুন পোর্টাল লগইন পাসওয়ার্ড / পিন
                  </label>
                  <input
                    id="tenant-portal-password"
                    type={isPasswordVisible ? 'text' : 'password'}
                    value={passwordDraft}
                    onChange={(e) => {
                      setPasswordDraft(e.target.value);
                      setCredentialResetRequested(false);
                      setCredentialError(null);
                    }}
                    autoComplete="new-password"
                    placeholder={
                      credentialStatus === 'loading'
                        ? 'পাসওয়ার্ডের অবস্থা লোড হচ্ছে...'
                        : credentialStatus === 'custom'
                        ? '••••••••'
                        : credentialStatus === 'default'
                        ? `ডিফল্ট: ${phoneVal || 'মোবাইল নম্বর'}`
                        : 'নতুন পাসওয়ার্ড বা PIN লিখুন'
                    }
                    className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-medium text-[#0F172A]"
                  />
                  <button
                    type="button"
                    onClick={() => setIsPasswordVisible((visible) => !visible)}
                    aria-label={isPasswordVisible ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখান'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {isPasswordVisible ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordDraft(phoneVal);
                    setCredentialResetRequested(true);
                    setCredentialStatus('default');
                    setCredentialError(null);
                  }}
                  className="min-h-[44px] shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  ডিফল্ট রিসেট
                </button>
              </div>

              {credentialResetRequested || credentialStatus === 'default' ? (
                <p className="text-[11px] leading-relaxed text-amber-700">
                  বর্তমানে ডিফল্ট পাসওয়ার্ড (মোবাইল নম্বর) চালু আছে
                  {credentialResetRequested ? ' — সেভ করলে পরিবর্তনটি কার্যকর হবে।' : '।'}
                </p>
              ) : credentialStatus === 'custom' ? (
                <p className="text-[11px] leading-relaxed text-slate-500">
                  কাস্টম পাসওয়ার্ড চালু আছে। নিরাপত্তার জন্য সংরক্ষিত পাসওয়ার্ড দেখা যাবে না; নতুনটি লিখে পরিবর্তন করুন।
                </p>
              ) : credentialStatus === 'loading' ? (
                <p className="text-[11px] text-slate-500">Firebase থেকে পাসওয়ার্ডের অবস্থা যাচাই হচ্ছে...</p>
              ) : null}
              {credentialError && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {credentialError}
                </p>
              )}
            </section>
          )}

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isAnyUploading}
              className="min-h-[44px] flex-1 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] font-semibold py-2.5 rounded-xl transition-colors text-xs sm:text-sm disabled:opacity-50"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isAnyUploading}
              className="min-h-[44px] flex-[2] bg-[#059669] hover:bg-[#047857] text-white font-semibold py-2.5 rounded-xl transition-colors text-xs sm:text-sm disabled:opacity-50"
            >
              {isSavingTenant
                ? 'সংরক্ষণ হচ্ছে...'
                : editingTenant
                ? 'সেভ করুন'
                : 'ভাড়াটিয়া যোগ করুন'}
            </button>
          </div>
        </form>
      </motion.div>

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
        onConfirm={confirmDeleteDocument}
        onCancel={() => setDocPendingDelete(null)}
      />
    </div>
  );
};
