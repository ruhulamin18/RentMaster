import React, { useEffect, useState } from 'react';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { VacantFlatItem } from '../../types';
import {
  createVacantFlat,
  deleteVacantFlat,
  fetchAllVacantFlats,
  updateVacantFlat,
} from '../../services/publicService';
import { formatCurrency } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';
import { FeedbackBanner, FeedbackState } from './FeedbackBanner';

export const VacantFlatsManager: React.FC = () => {
  const [flats, setFlats] = useState<VacantFlatItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [flatToDelete, setFlatToDelete] = useState<VacantFlatItem | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [flatNumber, setFlatNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [rentAmount, setRentAmount] = useState('');
  const [rooms, setRooms] = useState('');
  const [details, setDetails] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  const loadFlats = async () => {
    setIsLoading(true);
    const data = await fetchAllVacantFlats();
    setFlats(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadFlats();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFlatNumber('');
    setFloor('');
    setRentAmount('');
    setRooms('');
    setDetails('');
    setIsAvailable(true);
  };

  const handleEdit = (flat: VacantFlatItem) => {
    setEditingId(flat.id);
    setFlatNumber(flat.flatNumber || flat.flatNo || '');
    setFloor(flat.floor || '');
    setRentAmount(String(flat.rentAmount ?? flat.rent ?? ''));
    setRooms(flat.rooms || '');
    setDetails(flat.details || '');
    setIsAvailable(Boolean(flat.isAvailable));
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFlat = flatNumber.trim();
    const numericRent = parseFloat(rentAmount) || 0;
    if (!cleanFlat || numericRent <= 0) {
      setFeedback({ type: 'error', message: 'ফ্ল্যাট নম্বর এবং সঠিক ভাড়ার পরিমাণ দিন।' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    const payload = {
      flatNumber: cleanFlat,
      flatNo: cleanFlat,
      floor: floor.trim(),
      rentAmount: numericRent,
      rent: numericRent,
      rooms: rooms.trim(),
      details: details.trim(),
      isAvailable,
    };

    try {
      if (editingId) {
        await updateVacantFlat(editingId, payload);
        setFeedback({ type: 'success', message: 'ফ্ল্যাটের তথ্য আপডেট হয়েছে।' });
      } else {
        await createVacantFlat(payload);
        setFeedback({ type: 'success', message: 'নতুন টু-লেট তথ্য যোগ করা হয়েছে।' });
      }
      resetForm();
      await loadFlats();
    } catch (error) {
      console.error('Vacant flat save error:', error);
      setFeedback({ type: 'error', message: 'ফ্ল্যাট সেভ করতে সমস্যা হয়েছে।' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAvailability = async (flat: VacantFlatItem) => {
    try {
      const nextStatus = !flat.isAvailable;
      await updateVacantFlat(flat.id, { isAvailable: nextStatus });
      setFlats((prev) =>
        prev.map((item) => (item.id === flat.id ? { ...item, isAvailable: nextStatus } : item))
      );
      setFeedback({
        type: 'success',
        message: `ফ্ল্যাট ${flat.flatNumber || flat.flatNo} এখন "${
          nextStatus ? 'Available' : 'Occupied'
        }" হিসেবে চিহ্নিত হয়েছে।`,
      });
    } catch (error) {
      console.error('Toggle availability error:', error);
      setFeedback({ type: 'error', message: 'স্ট্যাটাস পরিবর্তন করতে সমস্যা হয়েছে।' });
    }
  };

  const confirmDelete = async () => {
    if (!flatToDelete) return;
    try {
      await deleteVacantFlat(flatToDelete.id);
      setFeedback({ type: 'success', message: 'ফ্ল্যাট এন্ট্রি ডিলিট করা হয়েছে।' });
      if (editingId === flatToDelete.id) resetForm();
      await loadFlats();
    } catch (error) {
      console.error('Delete flat error:', error);
      setFeedback({ type: 'error', message: 'ডিলিট করতে সমস্যা হয়েছে।' });
    } finally {
      setFlatToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            <span>{editingId ? 'টু-লেট তথ্য সম্পাদনা করুন' : 'নতুন খালি ফ্ল্যাট যোগ করুন'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] px-3 py-1.5 rounded-lg border border-[#E2E8F0]"
            >
              বাতিল
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="flat-number" className="text-xs font-semibold text-[#475569] block">
              ফ্ল্যাট নম্বর *
            </label>
            <input
              id="flat-number"
              type="text"
              value={flatNumber}
              onChange={(e) => setFlatNumber(e.target.value)}
              placeholder="যেমন: 2B"
              required
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="flat-floor" className="text-xs font-semibold text-[#475569] block">
              তলা (Floor)
            </label>
            <input
              id="flat-floor"
              type="text"
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
              placeholder="যেমন: ২য় তলা"
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="flat-rent" className="text-xs font-semibold text-[#475569] block">
              মাসিক ভাড়া (৳) *
            </label>
            <input
              id="flat-rent"
              type="number"
              value={rentAmount}
              onChange={(e) => setRentAmount(e.target.value)}
              placeholder="5500"
              required
              min={0}
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="flat-rooms" className="text-xs font-semibold text-[#475569] block">
              রুমের বিবরণ
            </label>
            <input
              id="flat-rooms"
              type="text"
              value={rooms}
              onChange={(e) => setRooms(e.target.value)}
              placeholder="যেমন: ২ বেড, ২ বাথ, ১ বারান্দা"
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="flat-details" className="text-xs font-semibold text-[#475569] block">
            অতিরিক্ত তথ্য
          </label>
          <textarea
            id="flat-details"
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="ফ্যামিলি বাসা, গ্যাস ও পানির সুবিধা ইত্যাদি..."
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[44px]">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="w-4 h-4 accent-[#059669] rounded"
            />
            <span className="text-sm font-medium text-[#0F172A]">
              পাবলিক টু-লেট পেজে খালি (Available) হিসেবে দেখান
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>{isSubmitting ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'ফ্ল্যাট যোগ করুন'}</span>
          </button>
        </div>
      </form>

      {/* Flats List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A]">
          সকল ফ্ল্যাট তালিকা ({flats.length})
        </h3>

        {isLoading ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl py-10 text-center">
            <div className="w-7 h-7 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : flats.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center text-sm text-[#475569]">
            কোনো ফ্ল্যাট যোগ করা হয়নি।
          </div>
        ) : (
          flats.map((flat) => {
            const labelNo = flat.flatNumber || flat.flatNo || 'N/A';
            const rent = Number(flat.rentAmount ?? flat.rent) || 0;

            return (
              <div
                key={flat.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-slate-100 text-[#0F172A] border border-[#E2E8F0] tabular-nums">
                      ফ্ল্যাট {labelNo}
                    </span>
                    {flat.floor && (
                      <span className="text-xs font-medium text-[#475569]">{flat.floor}</span>
                    )}
                    <span className="text-xs font-bold text-[#059669] tabular-nums">
                      {formatCurrency(rent)} / মাস
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold border ${
                        flat.isAvailable
                          ? 'bg-emerald-50 text-[#047857] border-emerald-200'
                          : 'bg-slate-100 text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      {flat.isAvailable ? 'Available' : 'Occupied'}
                    </span>
                  </div>
                  {flat.rooms && (
                    <p className="text-xs font-medium text-[#0F172A]">{flat.rooms}</p>
                  )}
                  {flat.details && (
                    <p className="text-xs text-[#475569]">{flat.details}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(flat)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      flat.isAvailable
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-[#047857] hover:bg-emerald-100'
                    }`}
                  >
                    {flat.isAvailable ? 'Mark Occupied' : 'Mark Available'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(flat)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlatToDelete(flat)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(flatToDelete)}
        title="ফ্ল্যাট তথ্য ডিলিট করবেন?"
        description={
          flatToDelete
            ? `আপনি কি ফ্ল্যাট ${
                flatToDelete.flatNumber || flatToDelete.flatNo
              }-এর টু-লেট তথ্য মুছে ফেলতে চান?`
            : null
        }
        confirmLabel="হ্যাঁ, ডিলিট করুন"
        cancelLabel="বাতিল"
        icon={<Trash2 className="w-7 h-7" strokeWidth={1.75} />}
        onConfirm={confirmDelete}
        onCancel={() => setFlatToDelete(null)}
      />
    </div>
  );
};
