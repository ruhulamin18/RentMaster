import React from 'react';
import { motion } from 'framer-motion';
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
    const flatNo = ((fd.get('flatNo') as string) || '').trim();
    const phone = ((fd.get('phone') as string) || '').trim();
    const address = ((fd.get('address') as string) || '').trim();
    const fixedRent = parseFloat(fd.get('fixedRent') as string) || 0;
    const fixedWifi = parseFloat(fd.get('fixedWifi') as string) || 0;

    if (!name || !flatNo) {
      alert('Flat Number and Name are required!');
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
      className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/60 backdrop-blur-md p-3 sm:p-6 flex items-center justify-center min-h-screen"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg my-auto rounded-2xl sm:rounded-[2.5rem] shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] sm:max-h-[90vh] overflow-hidden"
      >
        <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/80 shrink-0 sticky top-0 z-10">
          <div>
            <h3 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight uppercase tracking-wider">
              {editingTenant ? 'ট্যানেন্ট তথ্য এডিট (Modify Profile)' : 'নতুন ট্যানেন্ট যোগ করুন (New Resident)'}
            </h3>
            <p className="text-[10px] font-bold text-slate-400 mt-0.5">
              Flat: {editingTenant?.flatNo || 'New'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200/80 rounded-xl transition-all p-2 flex items-center gap-1 font-extrabold text-xs"
            title="বন্ধ করুন (Close)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span className="hidden sm:inline">বন্ধ (Close)</span>
          </button>
        </div>

        <form
          key={editingTenant ? `edit-${editingTenant.id}` : 'new-tenant'}
          onSubmit={handleSubmit}
          className="p-4 sm:p-8 space-y-3 sm:space-y-5 overflow-y-auto"
        >
          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Flat / Unit *</label>
              <input name="flatNo" defaultValue={editingTenant?.flatNo || ''} placeholder="e.g. 5C" required className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Mobile No.</label>
              <input name="phone" defaultValue={editingTenant?.phone || ''} placeholder="01XXX-XXXXXX" className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Fixed Rent (৳)</label>
              <input name="fixedRent" type="number" defaultValue={editingTenant?.fixedRent || ''} placeholder="5500" className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Fixed WiFi (৳)</label>
              <input name="fixedWifi" type="number" defaultValue={editingTenant?.fixedWifi || ''} placeholder="160" className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Tenant Full Name *</label>
            <input name="name" defaultValue={editingTenant?.name || ''} placeholder="Legal Name" required className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
          </div>

          <div className="space-y-1.5">
            <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Permanent Address</label>
            <input name="address" defaultValue={editingTenant?.address || ''} placeholder="Address Details (Optional)" className="w-full px-3.5 sm:px-5 py-2.5 sm:py-3.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-600 outline-none font-bold text-slate-800 transition-all text-sm" />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl transition-all text-xs"
            >
              বাতিল (Cancel)
            </button>
            <button
              type="submit"
              className="flex-[2] bg-slate-900 text-white font-black py-3.5 rounded-xl shadow-xl shadow-slate-100 hover:bg-black transition-all text-xs uppercase tracking-wider"
            >
              {editingTenant ? 'সেভ করুন (Save Changes)' : 'যোগ করুন (Add Resident)'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
