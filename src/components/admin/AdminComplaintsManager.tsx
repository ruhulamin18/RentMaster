import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertCircle, CheckCircle2, Clock, Wrench } from 'lucide-react';
import { ComplaintItem } from '../../types';
import { updateComplaintStatus } from '../../services/publicService';
import { toBengaliDigits } from '../../utils/formatters';

interface AdminComplaintsManagerProps {
  complaints: ComplaintItem[];
}

const STATUS_BADGE: Record<
  ComplaintItem['status'],
  { label: string; classes: string }
> = {
  pending: {
    label: 'অপেক্ষমাণ',
    classes: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  in_progress: {
    label: 'কাজ চলছে',
    classes: 'bg-sky-50 text-sky-800 border border-sky-200',
  },
  resolved: {
    label: 'সমাধান হয়েছে',
    classes: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  },
};

export const AdminComplaintsManager: React.FC<AdminComplaintsManagerProps> = ({
  complaints,
}) => {
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const handleStatusChange = async (
    id: string,
    status: ComplaintItem['status']
  ) => {
    setUpdatingId(id);
    try {
      await updateComplaintStatus(id, status, noteById[id]);
    } catch (err) {
      console.error('Failed to update complaint status:', err);
      toast.error('অভিযোগের অবস্থা আপডেট করতে সমস্যা হয়েছে।');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <Wrench className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A]">
              ভাড়াটিয়া অভিযোগ ও মেরামত
            </h2>
            <p className="text-xs text-[#475569]">
              ভাড়াটিয়াদের পাঠানো অভিযোগ দেখুন ও সমাধানের অবস্থা আপডেট করুন
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
          মোট {toBengaliDigits(complaints.length)} টি
        </span>
      </div>

      {complaints.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-sm text-[#475569]">
          এখনো কোনো অভিযোগ বা মেরামত রিকোয়েস্ট আসেনি।
        </div>
      ) : (
        <div className="space-y-3">
          {complaints.map((item) => {
            const badge = STATUS_BADGE[item.status] || STATUS_BADGE.pending;
            const isBusy = updatingId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#E2E8F0] p-4 space-y-3 bg-slate-50/50"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                        ফ্ল্যাট {item.flatNo}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        {item.tenantName} ({item.mobile})
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[11px] font-semibold">
                        {item.category}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A]">{item.title}</h3>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <span className={`px-2.5 py-1 rounded-md text-xs font-semibold shrink-0 ${badge.classes}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-200/80">
                  <input
                    type="text"
                    placeholder="মন্তব্য লিখুন (ঐচ্ছিক)..."
                    value={noteById[item.id] ?? item.adminNote ?? ''}
                    onChange={(e) =>
                      setNoteById((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
                  />

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy || item.status === 'pending'}
                      onClick={() => handleStatusChange(item.id, 'pending')}
                      className="h-9 px-2.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>অপেক্ষমাণ</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || item.status === 'in_progress'}
                      onClick={() => handleStatusChange(item.id, 'in_progress')}
                      className="h-9 px-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>চলমান</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || item.status === 'resolved'}
                      onClick={() => handleStatusChange(item.id, 'resolved')}
                      className="h-9 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>সমাধান</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
