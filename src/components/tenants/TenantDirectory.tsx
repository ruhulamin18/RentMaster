import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Bell,
  Camera,
  Check,
  ExternalLink,
  Eye,
  FileText,
  History,
  IdCard,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { ReceiptRecord, TenancyHistoryItem, Tenant, TenantUpdateRequest } from '../../types';
import {
  GOOGLE_DRIVE_FOLDER_URL,
  normalizeDriveFileUrls,
} from '../../services/driveService';
import { formatCurrency, getRecordTimestamp, toBengaliDigits } from '../../utils/formatters';
import { normalizePhone, normalizeStr } from '../../utils/searchHelpers';
import { AdminRestrictedCard } from '../dashboard/AdminRestrictedCard';
import { MoveOutModal } from './MoveOutModal';
import { ReadmitTenantModal } from './ReadmitTenantModal';
import { TenantFormModal } from './TenantFormModal';
import { TenantHistoryModal } from './TenantHistoryModal';

interface TenantDirectoryProps {
  isAdmin: boolean;
  ownerId: string;
  tenants: Tenant[];
  tenancyHistory?: TenancyHistoryItem[];
  receipts?: ReceiptRecord[];
  driveScriptUrl?: string;
  updateRequests?: TenantUpdateRequest[];
  onApproveUpdateRequest?: (request: TenantUpdateRequest) => Promise<void>;
  onRejectUpdateRequest?: (requestId: string) => Promise<void>;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onViewTenantPortal: (tenant: Tenant) => void;
  onViewReceipt?: (rec: ReceiptRecord) => void;
  onSaveTenant: (tenant: Tenant) => Promise<void> | void;
  onMoveOutTenant?: (params: {
    tenant: Tenant;
    moveOutDate: string;
    moveOutNote: string;
    remainingDue: number;
    settleDue: boolean;
    addToVacant: boolean;
  }) => Promise<void>;
  onReadmitTenant?: (params: {
    tenant: Tenant;
    flatNo: string;
    fixedRent: number;
    fixedWifi: number;
    moveInDate: string;
  }) => Promise<void>;
  onRequestDeleteTenant: (tenant: Tenant) => void;
}

export const TenantDirectory: React.FC<TenantDirectoryProps> = ({
  isAdmin,
  ownerId,
  tenants,
  tenancyHistory = [],
  receipts = [],
  driveScriptUrl,
  updateRequests = [],
  onApproveUpdateRequest,
  onRejectUpdateRequest,
  onSignIn,
  onViewTenantPortal,
  onViewReceipt,
  onSaveTenant,
  onMoveOutTenant,
  onReadmitTenant,
  onRequestDeleteTenant,
}) => {
  const [directoryTab, setDirectoryTab] = useState<'active' | 'history'>('active');
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [moveOutTarget, setMoveOutTarget] = useState<Tenant | null>(null);
  const [readmitTarget, setReadmitTarget] = useState<Tenant | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Tenant | null>(null);
  const [filterQuery, setFilterQuery] = useState('');
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  const activeTenants = useMemo(
    () => tenants.filter((t) => t.status !== 'moved_out'),
    [tenants]
  );

  const formerTenants = useMemo(
    () => tenants.filter((t) => t.status === 'moved_out'),
    [tenants]
  );

  const activeFlats = useMemo(
    () => activeTenants.map((t) => (t.flatNo || '').trim().toUpperCase()).filter(Boolean),
    [activeTenants]
  );

  const pendingRequests = useMemo(
    () => updateRequests.filter((r) => r.status === 'pending'),
    [updateRequests]
  );

  const getTenantReceiptsSorted = (tenant: Tenant) => {
    const flatNorm = normalizeStr(tenant.flatNo || '');
    const phoneNorm = normalizePhone(tenant.phone || '').replace(/^88(?=0)/, '');
    const nameNorm = normalizeStr(tenant.name || '');

    const matched = receipts.filter((r) => {
      const hasRecTenantId =
        r.tenantId !== undefined &&
        r.tenantId !== null &&
        String(r.tenantId).trim() !== '';

      // If receipt has a tenantId, strictly match by tenantId only (never leak by flatNo!)
      if (hasRecTenantId) {
        return String(r.tenantId) === String(tenant.id);
      }

      // Legacy receipts without tenantId: require flatNo + matching phone or name
      const recFlat = r.flatNoNorm || normalizeStr(r.flatNo || '');
      if (!flatNorm || recFlat !== flatNorm) return false;
      const recPhone = normalizePhone(r.tenantPhone || r.phone || '').replace(/^88(?=0)/, '');
      if (phoneNorm && recPhone) return recPhone === phoneNorm;
      const recName = normalizeStr(r.tenantName || '');
      if (nameNorm && recName) return recName === nameNorm;
      return false;
    });

    return [...matched].sort(
      (a, b) =>
        getRecordTimestamp(b.createdAt, b.paymentDate) -
        getRecordTimestamp(a.createdAt, a.paymentDate)
    );
  };

  const getTenantLatestReceipt = (tenant: Tenant): ReceiptRecord | null => {
    const list = getTenantReceiptsSorted(tenant);
    return list[0] || null;
  };

  // Positive = tenant owes (বকেয়া), Negative = tenant gets back (পাওনা/অগ্রিম)
  const getTenantBalance = (tenant: Tenant): number => {
    const latest = getTenantLatestReceipt(tenant);
    return latest ? Number(latest.remainingDue) || 0 : 0;
  };

  const getTenantDue = (tenantId: number) => {
    const t = tenants.find((item) => Number(item.id) === Number(tenantId));
    return t ? getTenantBalance(t) : 0;
  };

  const getTenancyCount = (tenantId: number) =>
    tenancyHistory.filter((h) => Number(h.tenantId) === Number(tenantId)).length;

  const displayedTenants = useMemo(() => {
    const source = directoryTab === 'active' ? activeTenants : formerTenants;
    const q = filterQuery.trim().toLowerCase();
    return [...source]
      .sort((a, b) =>
        (a.flatNo || '').localeCompare(b.flatNo || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      )
      .filter((t) => {
        if (!q) return true;
        return (
          (t.name || '').toLowerCase().includes(q) ||
          (t.flatNo || '').toLowerCase().includes(q) ||
          (t.phone || '').toLowerCase().includes(q) ||
          (t.address || '').toLowerCase().includes(q) ||
          String(t.id || '').includes(q)
        );
      });
  }, [directoryTab, activeTenants, formerTenants, filterQuery]);

  const totalFixedRent = useMemo(
    () => activeTenants.reduce((sum, t) => sum + (Number(t.fixedRent) || 0), 0),
    [activeTenants]
  );

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        <AdminRestrictedCard
          badge="Private Directory"
          title="Tenant Directory Restricted"
          description="Resident details are private to the property owner. Please sign in with your Google Landlord account to access or manage residents."
          buttonLabel="Sign In as Landlord"
          onSignIn={onSignIn}
          icon={<Lock className="w-7 h-7" strokeWidth={1.75} />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Tenant Update Requests */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" strokeWidth={2} />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  ভাড়াটিয়া তথ্য পরিবর্তনের রিকোয়েস্ট
                </h2>
                <p className="text-xs text-slate-600">
                  অনুমোদন (Approve) করলে শুধু সংশ্লিষ্ট ভাড়াটিয়ার নাম, নম্বর ও ডকুমেন্ট আপডেট হবে।
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold tabular-nums">
              {toBengaliDigits(pendingRequests.length)} টি অপেক্ষমাণ
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingRequests.map((req) => {
              const isBusy = processingRequestId === req.id;
              const isNameChanged = req.requestedName.trim() !== req.currentName.trim();
              const isMobileChanged = req.requestedMobile.trim() !== req.currentMobile.trim();
              const otherDocUrls = normalizeDriveFileUrls(
                req.otherDocUrls,
                req.otherDocUrl
              );
              return (
                <div
                  key={req.id}
                  className="bg-white rounded-xl border border-amber-200/80 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        ফ্ল্যাট {req.flatNo}
                      </span>
                      {isNameChanged ? (
                        <span className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 flex-wrap">
                          <span className="text-slate-500 line-through">{req.currentName}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-slate-900 font-bold">{req.requestedName}</span>
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-slate-900">
                          {req.currentName}
                        </span>
                      )}
                    </div>

                    {isMobileChanged && (
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                        <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                        <span className="text-slate-500 line-through">{req.currentMobile}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-bold text-slate-900">{req.requestedMobile}</span>
                      </div>
                    )}

                    {(req.photoUrl || req.nidUrl || otherDocUrls.length > 0) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {req.photoUrl && (
                          <a
                            href={req.photoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                          >
                            <Camera className="w-3 h-3 text-emerald-600" />
                            <span>ছবি</span>
                          </a>
                        )}
                        {req.nidUrl && (
                          <a
                            href={req.nidUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                          >
                            <IdCard className="w-3 h-3 text-emerald-600" />
                            <span>NID</span>
                          </a>
                        )}
                        {otherDocUrls.map((url, index) => (
                          <a
                            key={`${url}-${index}`}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                          >
                            <FileText className="w-3 h-3 text-emerald-600" />
                            <span>অন্যান্য {index + 1}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (!onApproveUpdateRequest) return;
                        setProcessingRequestId(req.id);
                        try {
                          await onApproveUpdateRequest(req);
                        } catch (err) {
                          console.error('Failed to approve tenant update request:', err);
                          toast.error('রিকোয়েস্ট Approve করতে সমস্যা হয়েছে।');
                        } finally {
                          setProcessingRequestId(null);
                        }
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.25} />
                      <span>{isBusy ? 'অপেক্ষা করুন...' : 'Approve করুন'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={async () => {
                        if (!onRejectUpdateRequest) return;
                        setProcessingRequestId(req.id);
                        try {
                          await onRejectUpdateRequest(req.id);
                        } catch (err) {
                          console.error('Failed to reject tenant update request:', err);
                          toast.error('রিকোয়েস্ট বাতিল করতে সমস্যা হয়েছে।');
                        } finally {
                          setProcessingRequestId(null);
                        }
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>বাতিল</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Header, Tabs & Actions */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                  ভাড়াটিয়া তালিকা
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-[#047857] text-xs font-semibold tabular-nums">
                  সক্রিয় {toBengaliDigits(activeTenants.length)} জন
                </span>
                {formerTenants.length > 0 && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-slate-100 border border-[#E2E8F0] text-[#475569] text-xs font-semibold tabular-nums">
                    প্রাক্তন {toBengaliDigits(formerTenants.length)} জন
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5 tabular-nums">
                সক্রিয় ভাড়াটিয়াদের মাসিক নির্ধারিত ভাড়া:{' '}
                <span className="font-bold text-[#0F172A]">{formatCurrency(totalFixedRent)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={GOOGLE_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
              <span>Drive ফোল্ডার</span>
            </a>

            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="min-h-[44px] bg-[#059669] hover:bg-[#047857] text-white px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>নতুন ভাড়াটিয়া</span>
            </button>
          </div>
        </div>

        {/* Active vs Former Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-3">
          <button
            type="button"
            onClick={() => setDirectoryTab('active')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              directoryTab === 'active'
                ? 'bg-[#059669] text-white'
                : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>বর্তমান ভাড়াটিয়া ({toBengaliDigits(activeTenants.length)})</span>
          </button>

          <button
            type="button"
            onClick={() => setDirectoryTab('history')}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
              directoryTab === 'history'
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-[#475569] hover:bg-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            <span>প্রাক্তন ভাড়াটিয়া / History ({toBengaliDigits(formerTenants.length)})</span>
          </button>
        </div>

        {/* Search / Filter Bar */}
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="ফ্ল্যাট নম্বর, ভাড়াটিয়ার নাম, মোবাইল বা Tenant ID দিয়ে খুঁজুন..."
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-medium text-[#0F172A] placeholder:text-slate-400 transition-colors"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="অনুসন্ধান মুছুন"
              className="absolute right-2 p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {/* Directory Content */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        {displayedTenants.length === 0 ? (
          <div className="p-10 sm:p-14 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-200/70 text-[#059669] rounded-xl flex items-center justify-center mx-auto">
              {directoryTab === 'active' ? (
                <Users className="w-6 h-6" strokeWidth={1.75} />
              ) : (
                <History className="w-6 h-6" strokeWidth={1.75} />
              )}
            </div>
            <h2 className="text-base font-bold text-[#0F172A]">
              {filterQuery
                ? 'কোনো ফলাফল পাওয়া যায়নি'
                : directoryTab === 'active'
                ? 'কোনো সক্রিয় ভাড়াটিয়া যুক্ত নেই'
                : 'কোনো প্রাক্তন ভাড়াটিয়ার রেকর্ড নেই'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] max-w-sm mx-auto">
              {filterQuery
                ? 'অন্য ফ্ল্যাট নম্বর, নাম বা মোবাইল দিয়ে চেষ্টা করুন।'
                : directoryTab === 'active'
                ? 'উপরের "নতুন ভাড়াটিয়া" বাটনে ক্লিক করে আপনার প্রথম ভাড়াটিয়া যোগ করুন।'
                : 'কোনো ভাড়াটিয়াকে Move Out করলে তার সব তথ্য ও রসিদ এখানে Archive হিসেবে সংরক্ষিত থাকবে।'}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile View: Stacked Cards */}
            <div className="block md:hidden divide-y divide-[#E2E8F0]">
              {displayedTenants.map((tenant) => {
                const isFormer = tenant.status === 'moved_out';
                const due = getTenantDue(tenant.id);
                const count = getTenancyCount(tenant.id);
                const otherDocUrls = normalizeDriveFileUrls(
                  tenant.otherDocUrls,
                  tenant.otherDocUrl
                );
                return (
                  <div key={tenant.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center min-w-[2.75rem] h-11 px-2.5 rounded-xl font-bold text-sm tabular-nums shrink-0 border ${
                            isFormer
                              ? 'bg-slate-100 border-[#E2E8F0] text-[#475569]'
                              : 'bg-emerald-50 border-emerald-200/70 text-[#047857]'
                          }`}
                        >
                          {tenant.flatNo}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#0F172A] leading-snug break-words">
                            {tenant.name}
                          </h3>
                          <p className="text-[11px] text-[#475569] tabular-nums mt-0.5">
                            ID: {tenant.id}
                            {count > 0 ? ` • ${count} মেয়াদ` : ''}
                          </p>
                          <p className="text-xs text-[#475569] flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{tenant.address || 'N/A'}</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
                      {tenant.phone && tenant.phone !== 'N/A' && (
                        <a
                          href={`tel:${tenant.phone}`}
                          className="inline-flex items-center gap-1 text-[#059669] font-semibold bg-emerald-50/70 px-2.5 py-1 rounded-lg border border-emerald-200/70"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{tenant.phone}</span>
                        </a>
                      )}
                      {!isFormer && (
                        <span className="bg-slate-50 text-[#0F172A] border border-[#E2E8F0] px-2.5 py-1 rounded-lg font-semibold">
                          ভাড়া: {formatCurrency(tenant.fixedRent || 0)}
                        </span>
                      )}
                      {due > 0 ? (
                        <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1 rounded-lg font-bold">
                          বকেয়া: {formatCurrency(due)}
                        </span>
                      ) : due < 0 ? (
                        <span className="bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1 rounded-lg font-bold">
                          ফেরত পাবে: {formatCurrency(Math.abs(due))}
                        </span>
                      ) : (
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg font-semibold">
                          পরিশোধিত (৳ 0)
                        </span>
                      )}
                      {isFormer && tenant.moveOutDate && (
                        <span className="bg-slate-100 text-[#475569] px-2.5 py-1 rounded-lg font-medium">
                          বিদায়: {tenant.moveOutDate}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => onViewTenantPortal(tenant)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:bg-emerald-50 hover:text-[#059669] inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>পোর্টাল</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(tenant)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:bg-slate-100 inline-flex items-center gap-1"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>ইতিহাস</span>
                      </button>
                      {!isFormer ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingTenant(tenant)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:bg-emerald-50 hover:text-[#059669] inline-flex items-center gap-1"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>এডিট</span>
                          </button>
                          {onMoveOutTenant && (
                            <button
                              type="button"
                              onClick={() => setMoveOutTarget(tenant)}
                              className="min-h-[36px] px-2.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Move Out</span>
                            </button>
                          )}
                        </>
                      ) : (
                        onReadmitTenant && (
                          <button
                            type="button"
                            onClick={() => setReadmitTarget(tenant)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Re-admit</span>
                          </button>
                        )
                      )}
                      {tenant.photoUrl && (
                        <a
                          href={tenant.photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          <Camera className="w-3 h-3" />
                          <span>ছবি</span>
                        </a>
                      )}
                      {tenant.nidUrl && (
                        <a
                          href={tenant.nidUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          <IdCard className="w-3 h-3" />
                          <span>NID</span>
                        </a>
                      )}
                      {otherDocUrls.map((url, idx) => (
                        <a
                          key={`${url}-${idx}`}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2 py-1 rounded-lg text-[11px] font-semibold"
                        >
                          <FileText className="w-3 h-3" />
                          <span>ডক {idx + 1}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop & Tablet View: SaaS Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th className="px-5 py-3.5">ফ্ল্যাট</th>
                    <th className="px-5 py-3.5">ভাড়াটিয়া</th>
                    <th className="px-5 py-3.5">যোগাযোগ</th>
                    <th className="px-5 py-3.5">
                      {directoryTab === 'active' ? 'নির্ধারিত ভাড়া' : 'বিদায়ের তারিখ'}
                    </th>
                    <th className="px-5 py-3.5">বকেয়া / পাওনা</th>
                    <th className="px-5 py-3.5">ডকুমেন্টস</th>
                    <th className="px-5 py-3.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {displayedTenants.map((tenant) => {
                    const isFormer = tenant.status === 'moved_out';
                    const due = getTenantDue(tenant.id);
                    const count = getTenancyCount(tenant.id);
                    const otherDocUrls = normalizeDriveFileUrls(
                      tenant.otherDocUrls,
                      tenant.otherDocUrl
                    );
                    return (
                      <tr key={tenant.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center justify-center min-w-[2.75rem] h-10 px-3 rounded-xl font-bold text-sm tabular-nums border ${
                              isFormer
                                ? 'bg-slate-100 border-[#E2E8F0] text-[#475569]'
                                : 'bg-emerald-50 border-emerald-200/70 text-[#047857]'
                            }`}
                          >
                            {tenant.flatNo}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col">
                            <span className="text-[#0F172A] font-bold">{tenant.name}</span>
                            <span className="text-[11px] text-[#475569] tabular-nums">
                              ID: {tenant.id}
                              {count > 0 ? ` • ${count} টি মেয়াদ` : ''}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {tenant.phone && tenant.phone !== 'N/A' ? (
                            <a
                              href={`tel:${tenant.phone}`}
                              className="inline-flex items-center gap-1.5 text-[#0F172A] hover:text-[#059669] font-semibold text-xs bg-slate-50 hover:bg-emerald-50 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-emerald-200 tabular-nums transition-colors"
                            >
                              <Phone className="w-3.5 h-3.5 text-[#059669]" strokeWidth={1.75} />
                              <span>{tenant.phone}</span>
                            </a>
                          ) : (
                            <span className="text-slate-400 font-medium text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                              N/A
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex flex-col gap-1 tabular-nums text-xs">
                            {isFormer ? (
                              <span className="font-semibold text-[#475569]">
                                বিদায়: {tenant.moveOutDate || '—'}
                              </span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-[#0F172A] text-sm">
                                  {formatCurrency(tenant.fixedRent || 0)}
                                </span>
                                {!!tenant.fixedWifi && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] bg-slate-50 border border-[#E2E8F0] px-2 py-0.5 rounded-md">
                                    <Wifi className="w-3 h-3 text-slate-400" strokeWidth={1.75} />
                                    {formatCurrency(tenant.fixedWifi)}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="tabular-nums text-xs">
                            {due > 0 ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                                বকেয়া: {formatCurrency(due)}
                              </span>
                            ) : due < 0 ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 font-bold">
                                ফেরত পাবে: {formatCurrency(Math.abs(due))}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                                পরিশোধিত (৳ 0)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {tenant.photoUrl && (
                              <a
                                href={tenant.photoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold"
                              >
                                <Camera className="w-3 h-3" />
                                <span>ছবি</span>
                              </a>
                            )}
                            {tenant.nidUrl && (
                              <a
                                href={tenant.nidUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold"
                              >
                                <IdCard className="w-3 h-3" />
                                <span>NID</span>
                              </a>
                            )}
                            {otherDocUrls.map((url, idx) => (
                              <a
                                key={`${url}-${idx}`}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold"
                              >
                                <FileText className="w-3 h-3" />
                                <span>অন্যান্য {idx + 1}</span>
                              </a>
                            ))}
                            {!tenant.photoUrl && !tenant.nidUrl && otherDocUrls.length === 0 && (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onViewTenantPortal(tenant)}
                              title="পোর্টাল দেখুন"
                              className="min-h-[36px] min-w-[36px] rounded-xl text-[#475569] hover:bg-emerald-50 hover:text-[#059669] border border-transparent hover:border-emerald-200 flex items-center justify-center"
                            >
                              <Eye className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(tenant)}
                              title="ইতিহাস দেখুন"
                              className="min-h-[36px] min-w-[36px] rounded-xl text-[#475569] hover:bg-slate-100 border border-transparent hover:border-[#E2E8F0] flex items-center justify-center"
                            >
                              <History className="w-4 h-4" strokeWidth={1.75} />
                            </button>
                            {!isFormer ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingTenant(tenant)}
                                  title="সম্পাদনা"
                                  className="min-h-[36px] min-w-[36px] rounded-xl text-[#475569] hover:bg-emerald-50 hover:text-[#059669] border border-transparent hover:border-emerald-200 flex items-center justify-center"
                                >
                                  <Pencil className="w-4 h-4" strokeWidth={1.75} />
                                </button>
                                {onMoveOutTenant && (
                                  <button
                                    type="button"
                                    onClick={() => setMoveOutTarget(tenant)}
                                    title="বিদায় / Move Out"
                                    className="min-h-[36px] px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold inline-flex items-center gap-1"
                                  >
                                    <LogOut className="w-3.5 h-3.5" />
                                    <span>Move Out</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRequestDeleteTenant(tenant)}
                                  title="স্থায়ীভাবে মুছুন"
                                  className="min-h-[36px] min-w-[36px] rounded-xl text-[#475569] hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-200 flex items-center justify-center"
                                >
                                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                                </button>
                              </>
                            ) : (
                              onReadmitTenant && (
                                <button
                                  type="button"
                                  onClick={() => setReadmitTarget(tenant)}
                                  title="পুনরায় যুক্ত করুন"
                                  className="min-h-[36px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Re-admit</span>
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <TenantFormModal
        isOpen={Boolean(editingTenant || isAdding)}
        editingTenant={editingTenant}
        activeTenants={activeTenants}
        formerTenants={formerTenants}
        ownerId={ownerId}
        driveScriptUrl={driveScriptUrl}
        onClose={() => {
          setEditingTenant(null);
          setIsAdding(false);
        }}
        onSave={onSaveTenant}
        onReadmitExisting={(tenant) => {
          setIsAdding(false);
          setEditingTenant(null);
          setReadmitTarget(tenant);
        }}
      />

      {onMoveOutTenant && (
        <MoveOutModal
          tenant={moveOutTarget}
          outstandingDue={moveOutTarget ? getTenantBalance(moveOutTarget) : 0}
          latestReceipt={moveOutTarget ? getTenantLatestReceipt(moveOutTarget) : null}
          onClose={() => setMoveOutTarget(null)}
          onConfirm={onMoveOutTenant}
        />
      )}

      {onReadmitTenant && (
        <ReadmitTenantModal
          tenant={readmitTarget}
          activeFlats={activeFlats}
          onClose={() => setReadmitTarget(null)}
          onConfirm={onReadmitTenant}
        />
      )}

      <TenantHistoryModal
        tenant={historyTarget}
        tenancyHistory={tenancyHistory}
        receipts={receipts}
        onClose={() => setHistoryTarget(null)}
        onViewReceipt={onViewReceipt}
      />
    </div>
  );
};
