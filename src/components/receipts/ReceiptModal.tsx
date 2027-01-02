import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { LandlordInfo, ReceiptRecord, Tenant } from '../../types';
import { ReceiptCard } from './ReceiptCard';

interface ReceiptModalProps {
  receipt: ReceiptRecord | null;
  landlord: LandlordInfo;
  tenants: Tenant[];
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  receipt,
  landlord,
  tenants,
  onClose,
}) => {
  useEffect(() => {
    if (!receipt) return;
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
  }, [receipt, onClose]);

  if (!receipt || typeof document === 'undefined') return null;

  const flatNo =
    receipt.flatNo ||
    tenants.find((t) => t.id === Number(receipt.tenantId))?.flatNo ||
    'UNIT';

  return createPortal(
    <div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] flex items-center justify-center p-2 sm:p-6 bg-black/50 backdrop-blur-sm no-print overflow-y-auto"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative z-[1000] bg-white w-full max-w-sm sm:max-w-lg my-auto max-h-[90dvh] rounded-2xl shadow-2xl overflow-y-auto no-scrollbar"
      >
        <div className="theme-surface-fade sticky top-0 right-0 p-3 sm:p-6 flex justify-end z-[110] no-print bg-gradient-to-b from-white via-white/80 to-transparent">
          <button
            onClick={onClose}
            className="bg-slate-100 p-2 sm:p-3 rounded-xl text-slate-500 hover:bg-rose-500 hover:text-white transition-all shadow-sm"
            title="Close Memo"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-2 sm:p-6 md:p-10 -mt-8 sm:-mt-16">
          <ReceiptCard
            data={receipt}
            landlord={receipt.landlordInfo || landlord}
            flatNo={flatNo}
          />
        </div>
      </motion.div>
    </div>,
    document.body
  );
};
