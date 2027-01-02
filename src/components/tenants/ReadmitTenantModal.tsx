import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import { Tenant } from '../../types';

interface ReadmitTenantModalProps {
  tenant: Tenant | null;
  activeFlats: string[];
  onClose: () => void;
  onConfirm: (params: {
    tenant: Tenant;
    flatNo: string;
    fixedRent: number;
    fixedWifi: number;
    moveInDate: string;
  }) => Promise<void>;
}

export const ReadmitTenantModal: React.FC<ReadmitTenantModalProps> = ({
  tenant,
  activeFlats,
  onClose,
  onConfirm,
}) => {
  const [flatNo, setFlatNo] = useState('');
  const [fixedRent, setFixedRent] = useState('');
  const [fixedWifi, setFixedWifi] = useState('');
  const [moveInDate, setMoveInDate] = useState(new Date().toISOString().slice(0, 10));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (tenant) {
      setFlatNo(tenant.flatNo || '');
      setFixedRent(tenant.fixedRent ? String(tenant.fixedRent) : '');
      setFixedWifi(tenant.fixedWifi ? String(tenant.fixedWifi) : '');
      setMoveInDate(new Date().toISOString().slice(0, 10));
      setError(null);
    }
  }, [tenant]);

  useEffect(() => {
    if (!tenant) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tenant, isSubmitting, onClose]);

  if (!tenant || typeof document === 'undefined') return null;

  const normalizedFlat = flatNo.trim().toUpperCase();
  const isFlatOccupied = activeFlats.some(
    (f) => f.trim().toUpperCase() === normalizedFlat
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalizedFlat) {
      setError('ফ্ল্যাট নম্বর দেওয়া বাধ্যতামূলক।');
      return;
    }
    if (!moveInDate) {
      setError('নতুন প্রবেশের তারিখ (Move-in Date) নির্বাচন করুন।');
      return;
    }
    if (isFlatOccupied) {
      setError(`ফ্ল্যাট ${normalizedFlat}-এ ইতিমধ্যেই একজন সক্রিয় ভাড়াটিয়া আছেন। আগে তাকে Move Out করুন অথবা অন্য ফ্ল্যাট নির্বাচন করুন।`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        tenant,
        flatNo: normalizedFlat,
        fixedRent: parseFloat(fixedRent) || 0,
        fixedWifi: parseFloat(fixedWifi) || 0,
        moveInDate,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-admit করতে সমস্যা হয়েছে।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] bg-black/50 backdrop-blur-sm p-3 sm:p-5 flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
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
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#059669] flex items-center justify-center shrink-0">
              <RefreshCw className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#0F172A] truncate">
                পুনরায় যুক্ত করুন (Re-admit Tenant)
              </h2>
              <p className="text-xs text-[#475569] truncate">
                {tenant.name} &bull; ID: {tenant.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl border border-[#E2E8F0] bg-white text-[#475569] hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 disabled:opacity-50"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1">
              <p className="font-bold">একই প্রোফাইল ও পোর্টাল পুনরায় সক্রিয় হবে</p>
              <p className="text-emerald-800">
                পুরনো <strong>Tenant ID ({tenant.id})</strong>, ডকুমেন্ট ও আগের সব মেয়াদের ইতিহাস অক্ষত থাকবে এবং নতুন একটি <strong>Tenancy ID</strong> তৈরি হবে।
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="readmit-flat" className="text-xs font-semibold text-[#475569] block">
                  নতুন ফ্ল্যাট নং *
                </label>
                <input
                  id="readmit-flat"
                  type="text"
                  required
                  value={flatNo}
                  onChange={(e) => setFlatNo(e.target.value.toUpperCase())}
                  placeholder="যেমন: 2A"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-semibold text-[#0F172A]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="readmit-date" className="text-xs font-semibold text-[#475569] block">
                  প্রবেশের তারিখ *
                </label>
                <input
                  id="readmit-date"
                  type="date"
                  required
                  value={moveInDate}
                  onChange={(e) => setMoveInDate(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="readmit-rent" className="text-xs font-semibold text-[#475569] block">
                  মাসিক ভাড়া (৳)
                </label>
                <input
                  id="readmit-rent"
                  type="number"
                  min={0}
                  value={fixedRent}
                  onChange={(e) => setFixedRent(e.target.value)}
                  placeholder="5500"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-semibold text-[#0F172A] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="readmit-wifi" className="text-xs font-semibold text-[#475569] block">
                  ওয়াইফাই (৳)
                </label>
                <input
                  id="readmit-wifi"
                  type="number"
                  min={0}
                  value={fixedWifi}
                  onChange={(e) => setFixedWifi(e.target.value)}
                  placeholder="160"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-semibold text-[#0F172A] tabular-nums"
                />
              </div>
            </div>

            {isFlatOccupied && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-amber-800">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>ফ্ল্যাট {normalizedFlat} বর্তমানে অন্য একজন ভাড়াটিয়ার নামে সক্রিয় আছে।</span>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {error}
              </p>
            )}
          </div>

          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] flex-1 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] font-semibold rounded-xl text-sm disabled:opacity-50"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isFlatOccupied}
              className="min-h-[44px] flex-[2] bg-[#059669] hover:bg-[#047857] text-white font-semibold rounded-xl text-sm shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'সক্রিয় করা হচ্ছে...' : 'Re-admit ও পোর্টাল সক্রিয় করুন'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>,
    document.body
  );
};
