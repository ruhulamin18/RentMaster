import React, { useEffect, useState } from 'react';
import { Bell, Pencil, Pin, Plus, Trash2 } from 'lucide-react';
import { NoticeItem } from '../../types';
import {
  createNotice,
  deleteNotice,
  fetchPublicNotices,
  updateNotice,
} from '../../services/publicService';
import { ConfirmModal } from '../common/ConfirmModal';
import { FeedbackBanner, FeedbackState } from './FeedbackBanner';

export const NoticesManager: React.FC = () => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noticeToDelete, setNoticeToDelete] = useState<NoticeItem | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<'সাধারণ' | 'জরুরি'>('সাধারণ');
  const [isPinned, setIsPinned] = useState(false);

  const loadNotices = async () => {
    setIsLoading(true);
    const data = await fetchPublicNotices();
    setNotices(data);
    setIsLoading(false);
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('সাধারণ');
    setIsPinned(false);
  };

  const handleEdit = (item: NoticeItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description);
    setCategory(item.category === 'জরুরি' ? 'জরুরি' : 'সাধারণ');
    setIsPinned(Boolean(item.isPinned));
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    if (!cleanTitle || !cleanDesc) {
      setFeedback({ type: 'error', message: 'নোটিশের শিরোনাম এবং বিস্তারিত দেওয়া বাধ্যতামূলক।' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      if (editingId) {
        await updateNotice(editingId, {
          title: cleanTitle,
          description: cleanDesc,
          category,
          isPinned,
        });
        setFeedback({ type: 'success', message: 'নোটিশ সফলভাবে আপডেট হয়েছে।' });
      } else {
        await createNotice({
          title: cleanTitle,
          description: cleanDesc,
          category,
          isPinned,
        });
        setFeedback({ type: 'success', message: 'নতুন নোটিশ সফলভাবে প্রকাশ করা হয়েছে।' });
      }
      resetForm();
      await loadNotices();
    } catch (error) {
      console.error('Notice save error:', error);
      setFeedback({ type: 'error', message: 'নোটিশ সেভ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!noticeToDelete) return;
    try {
      await deleteNotice(noticeToDelete.id);
      setFeedback({ type: 'success', message: 'নোটিশটি মুছে ফেলা হয়েছে।' });
      if (editingId === noticeToDelete.id) resetForm();
      await loadNotices();
    } catch (error) {
      console.error('Notice delete error:', error);
      setFeedback({ type: 'error', message: 'নোটিশ ডিলিট করতে সমস্যা হয়েছে।' });
    } finally {
      setNoticeToDelete(null);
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
            <Bell className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            <span>{editingId ? 'নোটিশ সম্পাদনা করুন' : 'নতুন নোটিশ যোগ করুন'}</span>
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

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 space-y-1.5">
            <label htmlFor="notice-title" className="text-xs font-semibold text-[#475569] block">
              শিরোনাম *
            </label>
            <input
              id="notice-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: মাসিক ভাড়া পরিশোধ সংক্রান্ত বিজ্ঞপ্তি"
              required
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="notice-category" className="text-xs font-semibold text-[#475569] block">
              ক্যাটাগরি
            </label>
            <select
              id="notice-category"
              value={category}
              onChange={(e) => setCategory(e.target.value === 'জরুরি' ? 'জরুরি' : 'সাধারণ')}
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] transition-colors"
            >
              <option value="সাধারণ">সাধারণ</option>
              <option value="জরুরি">জরুরি</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="notice-desc" className="text-xs font-semibold text-[#475569] block">
            বিস্তারিত বিবরণ *
          </label>
          <textarea
            id="notice-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="নোটিশের বিস্তারিত তথ্য লিখুন..."
            required
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] transition-colors"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[44px]">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              className="w-4 h-4 accent-[#059669] rounded"
            />
            <span className="text-sm font-medium text-[#0F172A] flex items-center gap-1.5">
              <Pin className="w-3.5 h-3.5 text-[#059669]" strokeWidth={2} />
              <span>নোটিশ বোর্ডের সবার উপরে পিন করুন</span>
            </span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>{isSubmitting ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'নোটিশ প্রকাশ করুন'}</span>
          </button>
        </div>
      </form>

      {/* List Card */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A]">
          প্রকাশিত নোটিশসমূহ ({notices.length})
        </h3>

        {isLoading ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl py-10 text-center">
            <div className="w-7 h-7 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : notices.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center text-sm text-[#475569]">
            Firebase-এ এখনো কোনো নোটিশ যোগ করা হয়নি। উপরের ফর্ম থেকে নতুন নোটিশ যোগ করুন।
          </div>
        ) : (
          notices.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold border ${
                      item.category === 'জরুরি'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-slate-100 text-[#475569] border-[#E2E8F0]'
                    }`}
                  >
                    {item.category}
                  </span>
                  {item.isPinned && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-emerald-50 text-[#059669] border border-emerald-200">
                      <Pin className="w-3 h-3" strokeWidth={2} />
                      পিন করা
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">{item.title}</h4>
                <p className="text-xs sm:text-sm text-[#475569] line-clamp-2">{item.description}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(item)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNoticeToDelete(item)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(noticeToDelete)}
        title="নোটিশ ডিলিট করবেন?"
        description={
          noticeToDelete
            ? `আপনি কি "${noticeToDelete.title}" নোটিশটি স্থায়ীভাবে মুছে ফেলতে চান?`
            : null
        }
        confirmLabel="হ্যাঁ, ডিলিট করুন"
        cancelLabel="বাতিল"
        icon={<Trash2 className="w-7 h-7" strokeWidth={1.75} />}
        onConfirm={confirmDelete}
        onCancel={() => setNoticeToDelete(null)}
      />
    </div>
  );
};
