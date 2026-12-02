import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  IdCard,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Tenant } from '../../types';
import {
  DEFAULT_DRIVE_SCRIPT_URL,
  deleteFileFromDrive,
  uploadFileToDrive,
} from '../../services/driveService';
import { ConfirmModal } from '../common/ConfirmModal';

interface TenantFormModalProps {
  isOpen: boolean;
  editingTenant: Tenant | null;
  driveScriptUrl?: string;
  onClose: () => void;
  onSave: (tenant: Tenant) => Promise<void> | void;
}

type DocType = 'photo' | 'nid' | 'other';

interface DocumentUploadCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  accept: string;
  value: string;
  isUploading: boolean;
  isDeleting: boolean;
  placeholder: string;
  onChangeUrl: (val: string) => void;
  onDeleteFile: () => void;
  onSelectFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({
  title,
  icon: Icon,
  accept,
  value,
  isUploading,
  isDeleting,
  placeholder,
  onChangeUrl,
  onDeleteFile,
  onSelectFile,
}) => {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5 truncate">
          <Icon className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{title}</span>
        </span>
        {value && (
          <button
            type="button"
            onClick={onDeleteFile}
            disabled={isDeleting}
            aria-label={`${title} মুছুন`}
            className="text-slate-400 hover:text-rose-600 p-1 rounded shrink-0 disabled:opacity-50"
          >
            {isDeleting ? (
              <span className="w-3.5 h-3.5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin block" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-2.5 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>আপলোড সম্পন্ন</span>
          </span>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline shrink-0"
          >
            <span>দেখুন</span>
            <ExternalLink className="w-3 h-3" strokeWidth={2} />
          </a>
        </div>
      ) : isUploading ? (
        <div className="min-h-[76px] border border-emerald-200 bg-white rounded-xl flex flex-col items-center justify-center gap-2 p-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-emerald-50 text-[#059669] flex items-center justify-center animate-pulse">
              <Upload className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
            <span className="text-[11px] font-semibold text-[#047857]">
              Google Drive-এ আপলোড হচ্ছে...
            </span>
          </div>
          <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full w-1/2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
              initial={{ x: '-100%' }}
              animate={{ x: '220%' }}
              transition={{ repeat: Infinity, duration: 1.15, ease: 'easeInOut' }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label className="min-h-[44px] border border-dashed border-slate-300 hover:border-[#059669] bg-white rounded-xl flex items-center justify-center gap-1.5 px-2 py-2 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#0F172A]">ফাইল</span>
            <input
              type="file"
              accept={accept}
              onChange={onSelectFile}
              className="hidden"
            />
          </label>

          <label className="min-h-[44px] border border-dashed border-emerald-300 hover:border-[#059669] bg-emerald-50/50 hover:bg-emerald-50 rounded-xl flex items-center justify-center gap-1.5 px-2 py-2 cursor-pointer transition-colors">
            <Camera className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#047857]">ক্যামেরা</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onSelectFile}
              className="hidden"
            />
          </label>
        </div>
      )}

      <input
        type="url"
        value={value}
        onChange={(e) => onChangeUrl(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-slate-400 outline-none focus:border-[#059669]"
      />
    </div>
  );
};

export const TenantFormModal: React.FC<TenantFormModalProps> = ({
  isOpen,
  editingTenant,
  driveScriptUrl,
  onClose,
  onSave,
}) => {
  const activeScriptUrl = (driveScriptUrl || DEFAULT_DRIVE_SCRIPT_URL).trim();

  const [photoUrl, setPhotoUrl] = useState('');
  const [nidUrl, setNidUrl] = useState('');
  const [otherDocUrl, setOtherDocUrl] = useState('');
  const [flatNoVal, setFlatNoVal] = useState('');
  const [nameVal, setNameVal] = useState('');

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
      setOtherDocUrl(editingTenant?.otherDocUrl || '');
      setFlatNoVal(editingTenant?.flatNo || '');
      setNameVal(editingTenant?.name || '');
      setUploadError(null);
      setUploadingDoc(null);
      setDeletingDoc(null);
      setDocPendingDelete(null);
    }
  }, [isOpen, editingTenant]);

  if (!isOpen) return null;

  const confirmDeleteDocument = async () => {
    if (!docPendingDelete) return;
    const { type: docType, url: currentUrl } = docPendingDelete;
    setDocPendingDelete(null);
    setUploadError(null);
    setDeletingDoc(docType);
    try {
      await deleteFileFromDrive(currentUrl, activeScriptUrl);
      if (docType === 'photo') setPhotoUrl('');
      else if (docType === 'nid') setNidUrl('');
      else setOtherDocUrl('');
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
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadingDoc(docType);

    try {
      const url = await uploadFileToDrive(
        file,
        flatNoVal,
        nameVal,
        docType,
        activeScriptUrl
      );
      if (docType === 'photo') setPhotoUrl(url);
      else if (docType === 'nid') setNidUrl(url);
      else setOtherDocUrl(url);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Google Drive-এ আপলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = ((fd.get('name') as string) || '').trim();
    const flatNo = ((fd.get('flatNo') as string) || '').trim().toUpperCase();
    const phone = ((fd.get('phone') as string) || '').trim();
    const address = ((fd.get('address') as string) || '').trim();
    const fixedRent = parseFloat(fd.get('fixedRent') as string) || 0;
    const fixedWifi = parseFloat(fd.get('fixedWifi') as string) || 0;

    if (!name || !flatNo) {
      alert('ফ্ল্যাট নম্বর এবং ভাড়াটিয়ার নাম দেওয়া বাধ্যতামূলক!');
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
      otherDocUrl: otherDocUrl.trim() || undefined,
    };

    await onSave(updated);
    onClose();
  };

  const isAnyUploading = uploadingDoc !== null || deletingDoc !== null;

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
                defaultValue={editingTenant?.phone || ''}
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
                onDeleteFile={() =>
                  setDocPendingDelete({ type: 'photo', title: 'ভাড়াটিয়ার ছবি', url: photoUrl })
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
                onDeleteFile={() =>
                  setDocPendingDelete({ type: 'nid', title: 'NID / পরিচয়পত্র', url: nidUrl })
                }
                onSelectFile={(e) => handleFileUpload(e, 'nid')}
              />

              <DocumentUploadCard
                title="অন্যান্য (Image/PDF)"
                icon={FileText}
                accept="image/*,.pdf"
                value={otherDocUrl}
                isUploading={uploadingDoc === 'other'}
                isDeleting={deletingDoc === 'other'}
                placeholder="অথবা Drive লিংক দিন..."
                onChangeUrl={setOtherDocUrl}
                onDeleteFile={() =>
                  setDocPendingDelete({
                    type: 'other',
                    title: 'অন্যান্য ডকুমেন্ট',
                    url: otherDocUrl,
                  })
                }
                onSelectFile={(e) => handleFileUpload(e, 'other')}
              />
            </div>
          </div>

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
              {editingTenant ? 'সেভ করুন' : 'ভাড়াটিয়া যোগ করুন'}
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
