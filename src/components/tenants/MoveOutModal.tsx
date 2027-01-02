import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Home, Info, LogOut, ReceiptText, ShieldCheck, X } from 'lucide-react';
import { ReceiptRecord, Tenant } from '../../types';
import { formatCurrency } from '../../utils/formatters';

import { ConfirmModal } from '../common/ConfirmModal';

interface MoveOutModalProps {
  tenant: Tenant | null;
  outstandingDue: number;
  latestReceipt?: ReceiptRecord | null;
  onClose: () => void;
  onConfirm: (params: {
    tenant: Tenant;
    moveOutDate: string;
    moveOutNote: string;
    remainingDue: number;
    settleDue: boolean;
    addToVacant: boolean;
  }) => Promise<void>;
}

export const MoveOutModal: React.FC<MoveOutModalProps> = ({
  tenant,
  outstandingDue,
  latestReceipt = null,
  onClose,
  onConfirm,
}) => {
  const [moveOutDate, setMoveOutDate] = useState(new Date().toISOString().slice(0, 10));
  const [moveOutNote, setMoveOutNote] = useState('');
  const [settleDue, setSettleDue] = useState(false);
  const [addToVacant, setAddToVacant] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFinalConfirm, setShowFinalConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tenant) {
      setMoveOutDate(new Date().toISOString().slice(0, 10));
      setMoveOutNote('');
      setSettleDue(false);
      setAddToVacant(true);
      setShowFinalConfirm(false);
      setError(null);
    }
  }, [tenant]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!tenant) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting && !showFinalConfirm) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tenant, isSubmitting, showFinalConfirm, onClose]);

  if (!tenant || typeof document === 'undefined') return null;

  const hasDue = outstandingDue > 0;
  const hasCredit = outstandingDue < 0;
  const creditAmount = Math.abs(outstandingDue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveOutDate) {
      setError('বিদায়ের তারিখ নির্বাচন করা বাধ্যতামূলক।');
      return;
    }
    setError(null);
    setShowFinalConfirm(true);
  };

  const executeMoveOut = async () => {
    setShowFinalConfirm(false);
    setIsSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        tenant,
        moveOutDate,
        moveOutNote: moveOutNote.trim(),
        remainingDue: outstandingDue,
        settleDue: hasDue ? settleDue : false,
        addToVacant,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Move Out সম্পন্ন করতে সমস্যা হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] bg-black/50 backdrop-blur-sm p-3 sm:p-5 flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-out-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="relative z-[1000] bg-white w-full max-w-lg max-h-[90dvh] rounded-2xl shadow-2xl border border-[#E2E8F0] flex flex-col overflow-hidden"
      >
        {/* Fixed Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <LogOut className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 id="move-out-modal-title" className="text-base font-bold text-[#0F172A] truncate">
                ভাড়াটিয়া বিদায় (Move Out)
              </h2>
              <p className="text-xs text-[#475569] truncate">
                ফ্ল্যাট <strong className="text-[#0F172A]">{tenant.flatNo}</strong> &bull; {tenant.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-[#E2E8F0] bg-white text-[#475569] hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 flex items-center justify-center transition-colors shrink-0 disabled:opacity-50"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form wraps scrollable body + fixed footer */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 space-y-3.5 overflow-y-auto flex-1">
            {/* Safe archive notice */}
            <div className="rounded-xl bg-slate-50 border border-[#E2E8F0] p-3 flex items-start gap-2.5 text-xs">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-bold text-[#0F172A]">কোনো তথ্য ডিলিট হবে না</p>
                <p className="text-[#475569] leading-relaxed">
                  সব রসিদ, মেমো, ডকুমেন্ট ও অভিযোগ Archive থাকবে এবং পোর্টাল Read-only মোডে থাকবে। ভবিষ্যতে আবার চাইলে Re-admit করতে পারবেন।
                </p>
              </div>
            </div>

            {/* Latest History Summary */}
            {latestReceipt && (
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-3.5 text-xs space-y-2 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#0F172A]">
                    <ReceiptText className="w-3.5 h-3.5 text-[#059669]" />
                    <span>সর্বশেষ হিসাব (History)</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#475569] font-semibold">
                    {latestReceipt.rentMonth}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1.5 border-t border-slate-100 tabular-nums">
                  <div>
                    <p className="text-[11px] text-[#475569]">মোট বিল</p>
                    <p className="font-bold text-[#0F172A]">{formatCurrency(Number(latestReceipt.totalBill) || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#475569]">পরিশোধ</p>
                    <p className="font-bold text-[#059669]">{formatCurrency(Number(latestReceipt.paidAmount) || 0)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#475569]">{hasCredit ? 'ফেরত পাবে' : 'বকেয়া'}</p>
                    <p className={`font-bold ${hasDue ? 'text-rose-700' : hasCredit ? 'text-sky-700' : 'text-[#059669]'}`}>
                      {hasCredit ? formatCurrency(creditAmount) : formatCurrency(Math.max(0, outstandingDue))}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Balance Status Card */}
            {hasDue ? (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-rose-900">
                      ভাড়াটিয়ার কাছে বকেয়া: {formatCurrency(outstandingDue)}
                    </p>
                    <p className="text-xs text-rose-700">চূড়ান্ত হিসাব কীভাবে সংরক্ষণ করবেন?</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 bg-white border border-rose-200 rounded-xl p-2.5 cursor-pointer hover:border-rose-300 transition-colors">
                    <input
                      type="radio"
                      name="settlement"
                      checked={!settleDue}
                      onChange={() => setSettleDue(false)}
                      className="mt-0.5 accent-[#059669]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-[#0F172A] block">বকেয়া রেখেই আর্কাইভ করুন (Archive with Due)</span>
                      <span className="text-[#475569]">নতুন ভাড়াটিয়ার বিলে যোগ হবে না; বন্ধ মেয়াদে আলাদা থাকবে।</span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 bg-white border border-emerald-200 rounded-xl p-2.5 cursor-pointer hover:border-emerald-300 transition-colors">
                    <input
                      type="radio"
                      name="settlement"
                      checked={settleDue}
                      onChange={() => setSettleDue(true)}
                      className="mt-0.5 accent-[#059669]"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-[#0F172A] block">চূড়ান্ত পরিশোধ (Final Settlement)</span>
                      <span className="text-[#475569]">বকেয়া রসিদ পরিশোধিত চিহ্নিত হবে এবং বাকি ০ টাকা হবে।</span>
                    </div>
                  </label>
                </div>
              </div>
            ) : hasCredit ? (
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div className="text-xs text-sky-900 space-y-0.5">
                  <p className="font-bold">ভাড়াটিয়া ফেরত পাবে (অগ্রিম/জমা): {formatCurrency(creditAmount)}</p>
                  <p className="text-sky-800">চূড়ান্ত নোটে টাকা ফেরত দেওয়ার তথ্য লিখে রাখতে পারেন।</p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#059669]" />
                <span>কোনো বকেয়া বা পাওনা নেই! হিসাব পরিষ্কার রয়েছে।</span>
              </div>
            )}

            {/* Move Out Date */}
            <div className="space-y-1">
              <label htmlFor="move-out-date" className="text-xs font-semibold text-[#475569] block">
                বিদায়ের তারিখ (Move-out Date) *
              </label>
              <input
                id="move-out-date"
                type="date"
                required
                value={moveOutDate}
                onChange={(e) => setMoveOutDate(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-semibold text-[#0F172A] transition-colors"
              />
            </div>

            {/* Move Out Note */}
            <div className="space-y-1">
              <label htmlFor="move-out-note" className="text-xs font-semibold text-[#475569] block">
                চূড়ান্ত নোট / মন্তব্য (ঐচ্ছিক)
              </label>
              <textarea
                id="move-out-note"
                rows={2}
                value={moveOutNote}
                onChange={(e) => setMoveOutNote(e.target.value)}
                placeholder="যেমন: চাবি বুঝে নেওয়া হয়েছে, মিটার রিডিং ও ডিপোজিট সেটেলড..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm text-[#0F172A] transition-colors resize-none"
              />
            </div>

            {/* Add to Vacant Flat */}
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100/70 cursor-pointer text-xs font-semibold text-[#0F172A] transition-colors">
              <input
                type="checkbox"
                checked={addToVacant}
                onChange={(e) => setAddToVacant(e.target.checked)}
                className="accent-[#059669] w-4 h-4 rounded"
              />
              <Home className="w-4 h-4 text-[#059669] shrink-0" />
              <span>ফ্ল্যাট {tenant.flatNo}-কে খালি ফ্ল্যাট (To-Let) তালিকায় যুক্ত করুন</span>
            </label>

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>

          {/* Sticky Footer Actions */}
          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] flex-1 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] font-semibold rounded-xl text-sm transition-colors disabled:opacity-50"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] flex-[2] bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl text-sm shadow-sm transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'সংরক্ষণ হচ্ছে...' : 'Move Out নিশ্চিত করুন'}
            </button>
          </div>
        </form>
      </motion.div>

      <ConfirmModal
        isOpen={showFinalConfirm}
        title="Move Out নিশ্চিতকরণ"
        description={
          <>
            আপনি কি নিশ্চিত যে{' '}
            <span className="font-extrabold text-slate-900">
              {tenant.name} (ফ্ল্যাট {tenant.flatNo})
            </span>
            -কে Move Out করতে চান? তার সব রসিদ ও ইতিহাস Archive হিসেবে সংরক্ষিত থাকবে।
          </>
        }
        confirmLabel="হ্যাঁ, Move Out করুন"
        cancelLabel="বাতিল (Cancel)"
        variant="warning"
        icon={<LogOut className="w-7 h-7" strokeWidth={2} />}
        onConfirm={executeMoveOut}
        onCancel={() => setShowFinalConfirm(false)}
      />
    </div>,
    document.body
  );
};
