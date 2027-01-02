import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Building2, Calendar, Eye, History, ReceiptText, X } from 'lucide-react';
import { ReceiptRecord, TenancyHistoryItem, Tenant } from '../../types';
import { formatCurrency, getRecordTimestamp } from '../../utils/formatters';
import { normalizePhone, normalizeStr } from '../../utils/searchHelpers';

interface TenantHistoryModalProps {
  tenant: Tenant | null;
  tenancyHistory: TenancyHistoryItem[];
  receipts: ReceiptRecord[];
  onClose: () => void;
  onViewReceipt?: (rec: ReceiptRecord) => void;
}

export const TenantHistoryModal: React.FC<TenantHistoryModalProps> = ({
  tenant,
  tenancyHistory,
  receipts,
  onClose,
  onViewReceipt,
}) => {
  const tenantTenancies = useMemo(() => {
    if (!tenant) return [];
    return tenancyHistory
      .filter((item) => Number(item.tenantId) === Number(tenant.id))
      .sort((a, b) => {
        // Active tenancy always first
        const aActive = a.status === 'active' ? 1 : 0;
        const bActive = b.status === 'active' ? 1 : 0;
        if (bActive !== aActive) return bActive - aActive;

        // Newest move-in date first
        const moveInCmp = (b.moveInDate || '').localeCompare(a.moveInDate || '');
        if (moveInCmp !== 0) return moveInCmp;

        // Newest move-out date first
        const moveOutCmp = (b.moveOutDate || '').localeCompare(a.moveOutDate || '');
        if (moveOutCmp !== 0) return moveOutCmp;

        // Latest timestamp / ID tie-breaker
        const tsDiff =
          getRecordTimestamp(b.createdAt) - getRecordTimestamp(a.createdAt);
        if (tsDiff !== 0) return tsDiff;

        return (b.tenancyId || '').localeCompare(a.tenancyId || '');
      });
  }, [tenant, tenancyHistory]);

  const tenantReceipts = useMemo(() => {
    if (!tenant) return [];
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
      const recPhone = normalizePhone(r.tenantPhone || r.phone || '').replace(
        /^88(?=0)/,
        ''
      );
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
  }, [tenant, receipts]);

  // Positive = tenant owes (বকেয়া), Negative = tenant gets back (ফেরত পাবে)
  const currentBalance = useMemo(() => {
    const latest = tenantReceipts[0];
    return latest ? Number(latest.remainingDue) || 0 : 0;
  }, [tenantReceipts]);

  useEffect(() => {
    if (!tenant) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tenant, onClose]);

  if (!tenant || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] bg-black/50 backdrop-blur-sm p-3 sm:p-5 flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative z-[1000] bg-white w-full max-w-2xl max-h-[90dvh] rounded-2xl shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#059669] flex items-center justify-center shrink-0">
              <History className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] truncate">
                {tenant.name} — সম্পূর্ণ ইতিহাস
              </h2>
              <p className="text-xs text-[#475569] tabular-nums truncate">
                ID: {tenant.id} &bull; মোবাইল: {tenant.phone || 'N/A'} &bull;{' '}
                {currentBalance > 0 ? (
                  <span className="font-bold text-rose-700">
                    মোট বকেয়া: {formatCurrency(currentBalance)}
                  </span>
                ) : currentBalance < 0 ? (
                  <span className="font-bold text-emerald-700">
                    মোট ফেরত পাবে: {formatCurrency(Math.abs(currentBalance))}
                  </span>
                ) : (
                  <span className="font-semibold text-emerald-700">
                    মোট বকেয়া: {formatCurrency(0)}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-[#E2E8F0] bg-white text-[#475569] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto flex-1">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#059669]" />
              <span>বসবাসের মেয়াদ (Tenancy Timeline)</span>
            </h3>

            {tenantTenancies.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-slate-50 p-4 text-xs text-[#475569]">
                বর্তমান ফ্ল্যাট: <strong>{tenant.flatNo}</strong> (আগের রেকর্ড থেকে স্বয়ংক্রিয়ভাবে লোড হয়েছে)
                {tenant.moveInDate ? ` • প্রবেশ: ${tenant.moveInDate}` : ''}
                {tenant.moveOutDate ? ` • বিদায়: ${tenant.moveOutDate}` : ''}
              </div>
            ) : (
              <div className="space-y-2.5">
                {tenantTenancies.map((item) => {
                  const isActive = item.status === 'active';
                  return (
                    <div
                      key={item.tenancyId}
                      className={`rounded-xl border p-4 space-y-2 ${
                        isActive
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-slate-50 border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#E2E8F0] text-xs font-bold text-[#0F172A]">
                            ফ্ল্যাট {item.flatNo}
                          </span>
                          <span className="text-[11px] font-medium text-[#475569] tabular-nums">
                            {item.tenancyId}
                          </span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isActive ? 'সক্রিয় (Active)' : 'বন্ধ (Closed)'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {item.moveInDate || '—'} → {isActive ? 'বর্তমান' : item.moveOutDate || '—'}
                        </span>
                        <span>ভাড়া: {formatCurrency(item.monthlyRent || 0)}</span>
                        {(item.remainingDue || 0) > 0 ? (
                          <span className="font-bold text-rose-700">
                            বকেয়া: {formatCurrency(item.remainingDue || 0)}
                          </span>
                        ) : (item.remainingDue || 0) < 0 ? (
                          <span className="font-bold text-emerald-700">
                            ফেরত পাবে: {formatCurrency(Math.abs(item.remainingDue || 0))}
                          </span>
                        ) : null}
                      </div>

                      {item.moveOutNote && (
                        <p className="text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-3 py-1.5">
                          নোট: {item.moveOutNote}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0F172A] flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-[#059669]" />
              <span>সব মেমো / রসিদ ({tenantReceipts.length} টি)</span>
            </h3>

            {tenantReceipts.length === 0 ? (
              <p className="text-xs text-[#475569] bg-slate-50 border border-[#E2E8F0] rounded-xl p-4">
                এই ভাড়াটিয়ার কোনো রসিদ এখনো তৈরি হয়নি।
              </p>
            ) : (
              <div className="space-y-2">
                {tenantReceipts.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-[#E2E8F0] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="text-xs space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0F172A]">{rec.rentMonth}</span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[#475569] font-semibold">
                          ফ্ল্যাট {rec.flatNo}
                        </span>
                      </div>
                      <p className="text-[#475569] tabular-nums">
                        মোট: {formatCurrency(rec.totalBill)} &bull; পরিশোধ: {formatCurrency(rec.paidAmount)}
                        {rec.remainingDue > 0
                          ? ` • বাকি: ${formatCurrency(rec.remainingDue)}`
                          : rec.remainingDue < 0
                          ? ` • ফেরত পাবে: ${formatCurrency(Math.abs(rec.remainingDue))}`
                          : ' • পরিশোধিত'}
                      </p>
                    </div>
                    {onViewReceipt && (
                      <button
                        type="button"
                        onClick={() => onViewReceipt(rec)}
                        className="min-h-[34px] px-3 py-1 rounded-lg border border-[#E2E8F0] hover:bg-emerald-50 hover:text-[#059669] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>দেখুন</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] font-semibold rounded-xl text-sm"
          >
            বন্ধ করুন
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};
