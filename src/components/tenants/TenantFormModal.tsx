import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Tenant } from '../../types';

interface TenantFormModalProps {
  isOpen: boolean;
  editingTenant: Tenant | null;
  onClose: () => void;
  onSave: (tenant: Tenant) => Promise<void> | void;
}

export const TenantFormModal: React.FC<TenantFormModalProps> = ({
  isOpen,
  editingTenant,
  onClose,
  onSave,
}) => {
  if (!isOpen) return null;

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
    };

    await onSave(updated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/50 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center min-h-screen"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg my-auto rounded-2xl shadow-xl border border-[#E2E8F0] flex flex-col max-h-[90vh] overflow-hidden"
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
            className="min-h-[40px] min-w-[40px] text-[#475569] hover:text-rose-600 hover:bg-rose-50 border border-[#E2E8F0] rounded-xl transition-colors flex items-center justify-center"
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
                defaultValue={editingTenant?.flatNo || ''}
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
              defaultValue={editingTenant?.name || ''}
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

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#0F172A] font-semibold py-2.5 rounded-xl transition-colors text-xs sm:text-sm"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-[2] bg-[#059669] hover:bg-[#047857] text-white font-semibold py-2.5 rounded-xl transition-colors text-xs sm:text-sm"
            >
              {editingTenant ? 'সেভ করুন' : 'ভাড়াটিয়া যোগ করুন'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
