import React, { useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  Calculator,
  CheckCircle2,
  DoorOpen,
  History,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react';
import {
  ComplaintItem,
  LandlordInfo,
  ReceiptRecord,
  Tab,
  Tenant,
  TenantUpdateRequest,
  VacantFlatItem,
} from '../../types';
import {
  formatCurrency,
  getRecordTimestamp,
  sortReceiptsByFlatAndName,
  toBengaliDigits,
} from '../../utils/formatters';

interface AdminDashboardProps {
  landlord: LandlordInfo;
  tenants: Tenant[];
  receipts: ReceiptRecord[];
  vacantFlats: VacantFlatItem[];
  complaints: ComplaintItem[];
  pendingRequests: TenantUpdateRequest[];
  onNavigate: (tab: Tab) => void;
  onViewReceipt: (receipt: ReceiptRecord) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  landlord,
  tenants,
  receipts,
  vacantFlats,
  complaints,
  pendingRequests,
  onNavigate,
  onViewReceipt,
}) => {
  const stats = useMemo(() => {
    const latestMonth = receipts[0]?.rentMonth || '';
    const monthlyReceipts = latestMonth
      ? receipts.filter((r) => r.rentMonth === latestMonth)
      : [];
    const monthlyCollection = monthlyReceipts.reduce(
      (sum, r) => sum + (Number(r.paidAmount) || 0),
      0
    );

    const latestByTenant = new Map<string, ReceiptRecord>();
    receipts.forEach((r) => {
      const key = String(r.tenantId || r.flatNo || r.id);
      const prev = latestByTenant.get(key);
      if (
        !prev ||
        getRecordTimestamp(r.createdAt, r.paymentDate) >
          getRecordTimestamp(prev.createdAt, prev.paymentDate)
      ) {
        latestByTenant.set(key, r);
      }
    });
    const totalDue = Array.from(latestByTenant.values()).reduce(
      (sum, r) => sum + Math.max(0, Number(r.remainingDue) || 0),
      0
    );

    const activeTenants = tenants.filter((t) => t.status !== 'moved_out');
    const normalizeFlatKey = (val: string | undefined) =>
      (val || '').trim().toUpperCase().replace(/\s+/g, '');

    const occupiedFlatSet = new Set(
      activeTenants.map((t) => normalizeFlatKey(t.flatNo)).filter(Boolean)
    );
    const availableVacantFlats = vacantFlats.filter((f) => f.isAvailable);
    const vacantFlatSet = new Set(
      availableVacantFlats
        .map((f) => normalizeFlatKey(f.flatNumber || f.flatNo))
        .filter((key) => key && !occupiedFlatSet.has(key))
    );

    const occupiedFlats = occupiedFlatSet.size > 0 ? occupiedFlatSet.size : activeTenants.length;
    const availableVacantCount = availableVacantFlats.length;
    const totalFlats = new Set([...occupiedFlatSet, ...vacantFlatSet]).size;

    const pendingComplaintsCount = complaints.filter((c) => c.status !== 'resolved').length;

    return {
      totalFlats,
      occupiedFlats,
      availableVacantCount,
      latestMonth,
      monthlyCollection,
      totalDue,
      pendingComplaintsCount,
    };
  }, [tenants, receipts, vacantFlats, complaints]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-[#047857] rounded-2xl p-5 sm:p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-100 uppercase tracking-wider">
            অ্যাডমিন ড্যাশবোর্ড
          </p>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-1">
            {landlord.houseName || 'RentMaster'} ওভারভিউ
          </h1>
          <p className="text-xs sm:text-sm text-emerald-50/90 mt-1">
            ফ্ল্যাট, মাসিক আদায়, বকেয়া ও ভাড়াটিয়াদের তথ্য এক নজরে দেখুন
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('calculator')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors shrink-0 cursor-pointer"
        >
          <Calculator className="w-4 h-4" strokeWidth={2} />
          <span>নতুন বিল তৈরি করুন</span>
        </button>
      </div>

      {/* Pending Action Alerts */}
      {(pendingRequests.length > 0 || stats.pendingComplaintsCount > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pendingRequests.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('tenants')}
              className="text-left bg-amber-50 hover:bg-amber-100/80 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {toBengaliDigits(pendingRequests.length)} টি তথ্য আপডেট রিকোয়েস্ট
                  </p>
                  <p className="text-xs text-slate-600">Approve বা বাতিল করতে ক্লিক করুন</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
            </button>
          )}

          {stats.pendingComplaintsCount > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('admin-notices-complaints')}
              className="text-left bg-rose-50 hover:bg-rose-100/80 border border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" strokeWidth={2} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {toBengaliDigits(stats.pendingComplaintsCount)} টি অমীমাংসিত অভিযোগ
                  </p>
                  <p className="text-xs text-slate-600">সমাধান আপডেট করতে ক্লিক করুন</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-rose-700 shrink-0" />
            </button>
          )}
        </div>
      )}

      {/* 4 Overview Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট ফ্ল্যাট</span>
            <Building2 className="w-4 h-4 text-emerald-600" strokeWidth={1.75} />
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {toBengaliDigits(stats.totalFlats)} টি
          </p>
          <p className="text-xs text-[#475569] tabular-nums">
            ভাড়াটিয়া: {toBengaliDigits(stats.occupiedFlats)} জন
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>খালি ফ্ল্যাট</span>
            <DoorOpen className="w-4 h-4 text-teal-600" strokeWidth={1.75} />
          </div>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {toBengaliDigits(stats.availableVacantCount)} টি
          </p>
          <p className="text-xs text-[#475569]">পাবলিক পেজে দৃশ্যমান</p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মাসিক আদায়</span>
            <CheckCircle2 className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
          </div>
          <p className="text-xl sm:text-2xl font-bold text-[#059669] tabular-nums truncate">
            {formatCurrency(stats.monthlyCollection)}
          </p>
          <p className="text-xs text-[#475569] truncate">
            {stats.latestMonth || 'সর্বশেষ মাস'}
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট বকেয়া</span>
            <Wallet className="w-4 h-4 text-rose-500" strokeWidth={1.75} />
          </div>
          <p
            className={`text-xl sm:text-2xl font-bold tabular-nums truncate ${
              stats.totalDue > 0 ? 'text-rose-600' : 'text-[#059669]'
            }`}
          >
            {formatCurrency(stats.totalDue)}
          </p>
          <p className="text-xs text-[#475569]">
            {stats.totalDue > 0 ? 'আদায়যোগ্য বকেয়া' : 'সব পরিশোধিত'}
          </p>
        </div>
      </div>

      {/* Recent Receipts */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            <span>সাম্প্রতিক রশিদসমূহ</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#059669] hover:text-[#047857] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>সব দেখুন</span>
            <History className="w-3.5 h-3.5" />
          </button>
        </div>

        {receipts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#475569]">
            এখনো কোনো রশিদ তৈরি করা হয়নি।
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {sortReceiptsByFlatAndName<ReceiptRecord>(receipts.slice(0, 5)).map((rec) => {
              const due = Number(rec.remainingDue) || 0;
              return (
                <div
                  key={rec.id}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0F172A] truncate">
                      {rec.tenantName}{' '}
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md ml-1">
                        {rec.flatNo}
                      </span>
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5">
                      {rec.rentMonth} &bull; {rec.paymentDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right tabular-nums">
                      <p className="text-xs font-bold text-[#059669]">
                        আদায়: {formatCurrency(rec.paidAmount)}
                      </p>
                      {due > 0 ? (
                        <p className="text-[11px] font-semibold text-rose-600">
                          পাওনা: {formatCurrency(due)}
                        </p>
                      ) : due < 0 ? (
                        <p className="text-[11px] font-semibold text-sky-700">
                          ফেরত পাবে: {formatCurrency(Math.abs(due))}
                        </p>
                      ) : (
                        <p className="text-[11px] font-semibold text-slate-500">
                          হিসাব সমান: {formatCurrency(0)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewReceipt(rec)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      দেখুন
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { tab: 'tenants' as Tab, label: 'ভাড়াটিয়া তালিকা', icon: Users },
          { tab: 'admin-vacant' as Tab, label: 'খালি ফ্ল্যাট', icon: DoorOpen },
          { tab: 'admin-notices-complaints' as Tab, label: 'নোটিশ ও অভিযোগ', icon: Bell },
          { tab: 'history' as Tab, label: 'সকল রশিদ', icon: History },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className="bg-white hover:bg-emerald-50/60 border border-[#E2E8F0] hover:border-emerald-200 rounded-xl p-3.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
            >
              <Icon className="w-4 h-4 text-[#059669] shrink-0" strokeWidth={1.75} />
              <span className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
