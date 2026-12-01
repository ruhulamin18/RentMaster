import React from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface FeedbackState {
  type: 'success' | 'error';
  message: string;
}

interface FeedbackBannerProps {
  feedback: FeedbackState | null;
  onDismiss: () => void;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({
  feedback,
  onDismiss,
}) => {
  if (!feedback) return null;

  const isSuccess = feedback.type === 'success';

  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-[#047857]'
          : 'bg-rose-50 border-rose-200 text-rose-800'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#059669]" strokeWidth={2} />
        ) : (
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
        )}
        <span className="truncate sm:whitespace-normal">{feedback.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="বার্তা বন্ধ করুন"
        className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
      >
        <X className="w-4 h-4" strokeWidth={2} />
      </button>
    </div>
  );
};
