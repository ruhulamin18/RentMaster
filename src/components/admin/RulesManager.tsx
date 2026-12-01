import React, { useEffect, useState } from 'react';
import { Pencil, Plus, ScrollText, Trash2 } from 'lucide-react';
import { BuildingRuleItem } from '../../types';
import {
  createBuildingRule,
  deleteBuildingRule,
  fetchBuildingRules,
  updateBuildingRule,
} from '../../services/publicService';
import { ConfirmModal } from '../common/ConfirmModal';
import { FeedbackBanner, FeedbackState } from './FeedbackBanner';

export const RulesManager: React.FC = () => {
  const [rules, setRules] = useState<BuildingRuleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ruleToDelete, setRuleToDelete] = useState<BuildingRuleItem | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [order, setOrder] = useState('1');

  const loadRules = async () => {
    setIsLoading(true);
    const data = await fetchBuildingRules();
    setRules(data);
    if (!editingId) {
      setOrder(String(data.length + 1));
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadRules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetForm = (nextCount = rules.length) => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setOrder(String(nextCount + 1));
  };

  const handleEdit = (rule: BuildingRuleItem) => {
    setEditingId(rule.id);
    setTitle(rule.title);
    setDescription(rule.description);
    setOrder(String(rule.order ?? 1));
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const numOrder = parseInt(order, 10) || 1;

    if (!cleanTitle || !cleanDesc) {
      setFeedback({ type: 'error', message: 'নিয়মের শিরোনাম ও বিবরণ দেওয়া বাধ্যতামূলক।' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      if (editingId) {
        await updateBuildingRule(editingId, {
          title: cleanTitle,
          description: cleanDesc,
          order: numOrder,
        });
        setFeedback({ type: 'success', message: 'নিয়মটি সফলভাবে আপডেট হয়েছে।' });
      } else {
        await createBuildingRule({
          title: cleanTitle,
          description: cleanDesc,
          order: numOrder,
        });
        setFeedback({ type: 'success', message: 'নতুন নিয়ম সফলভাবে যোগ করা হয়েছে।' });
      }
      resetForm();
      await loadRules();
    } catch (error) {
      console.error('Rule save error:', error);
      setFeedback({ type: 'error', message: 'নিয়ম সেভ করতে সমস্যা হয়েছে।' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!ruleToDelete) return;
    try {
      await deleteBuildingRule(ruleToDelete.id);
      setFeedback({ type: 'success', message: 'নিয়মটি মুছে ফেলা হয়েছে।' });
      if (editingId === ruleToDelete.id) resetForm();
      await loadRules();
    } catch (error) {
      console.error('Rule delete error:', error);
      setFeedback({ type: 'error', message: 'নিয়ম ডিলিট করতে সমস্যা হয়েছে।' });
    } finally {
      setRuleToDelete(null);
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
            <ScrollText className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            <span>{editingId ? 'নিয়ম সম্পাদনা করুন' : 'নতুন নিয়ম যোগ করুন'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => resetForm()}
              className="text-xs font-semibold text-[#475569] hover:text-[#0F172A] px-3 py-1.5 rounded-lg border border-[#E2E8F0]"
            >
              বাতিল
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="rule-title" className="text-xs font-semibold text-[#475569] block">
              নিয়মের শিরোনাম *
            </label>
            <input
              id="rule-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="যেমন: ভাড়া পরিশোধ"
              required
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="rule-order" className="text-xs font-semibold text-[#475569] block">
              ক্রম (Order)
            </label>
            <input
              id="rule-order"
              type="number"
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              min={1}
              required
              className="w-full min-h-[44px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="rule-desc" className="text-xs font-semibold text-[#475569] block">
            বিবরণ *
          </label>
          <textarea
            id="rule-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="নিয়মের বিস্তারিত লিখুন..."
            required
            className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:bg-white focus:border-[#059669]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-[44px] px-5 py-2.5 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>{isSubmitting ? 'সেভ হচ্ছে...' : editingId ? 'আপডেট করুন' : 'নিয়ম যোগ করুন'}</span>
          </button>
        </div>
      </form>

      {/* Rules List */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A]">
          সংরক্ষিত নিয়মাবলি ({rules.length})
        </h3>

        {isLoading ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl py-10 text-center">
            <div className="w-7 h-7 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : rules.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center text-sm text-[#475569]">
            Firebase-এ এখনো কোনো নিয়ম যোগ করা হয়নি (পাবলিক পেজে ডিফল্ট নিয়মাবলি দেখাচ্ছে)।
          </div>
        ) : (
          rules.map((rule) => (
            <div
              key={rule.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[#059669] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {rule.order}
                </span>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">{rule.title}</h4>
                  <p className="text-xs sm:text-sm text-[#475569] mt-0.5">{rule.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(rule)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E2E8F0] hover:bg-slate-50 text-[#0F172A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRuleToDelete(rule)}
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
        isOpen={Boolean(ruleToDelete)}
        title="নিয়ম ডিলিট করবেন?"
        description={
          ruleToDelete
            ? `আপনি কি "${ruleToDelete.title}" নিয়মটি স্থায়ীভাবে মুছে ফেলতে চান?`
            : null
        }
        confirmLabel="হ্যাঁ, ডিলিট করুন"
        cancelLabel="বাতিল"
        icon={<Trash2 className="w-7 h-7" strokeWidth={1.75} />}
        onConfirm={confirmDelete}
        onCancel={() => setRuleToDelete(null)}
      />
    </div>
  );
};
