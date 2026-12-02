import React from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Trash2,
  Upload,
} from 'lucide-react';

export type DocType = 'photo' | 'nid' | 'other';

interface DocumentUploadCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  accept: string;
  value: string;
  isUploading: boolean;
  isDeleting: boolean;
  placeholder: string;
  onChangeUrl: (val: string) => void;
  onDeleteFile: () => void;
  onSelectFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({
  title,
  icon: Icon,
  accept,
  value,
  isUploading,
  isDeleting,
  placeholder,
  onChangeUrl,
  onDeleteFile,
  onSelectFile,
}) => {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0F172A] flex items-center gap-1.5 truncate">
          <Icon className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
          <span className="truncate">{title}</span>
        </span>
        {value && (
          <button
            type="button"
            onClick={onDeleteFile}
            disabled={isDeleting}
            aria-label={`${title} মুছুন`}
            className="text-slate-400 hover:text-rose-600 p-1 rounded shrink-0 disabled:opacity-50"
          >
            {isDeleting ? (
              <span className="w-3.5 h-3.5 border-2 border-rose-500 border-t-transparent rounded-full animate-spin block" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            )}
          </button>
        )}
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg px-2.5 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span>আপলোড সম্পন্ন</span>
          </span>
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline shrink-0"
          >
            <span>দেখুন</span>
            <ExternalLink className="w-3 h-3" strokeWidth={2} />
          </a>
        </div>
      ) : isUploading ? (
        <div className="min-h-[76px] border border-emerald-200 bg-white rounded-xl flex flex-col items-center justify-center gap-2 p-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-emerald-50 text-[#059669] flex items-center justify-center animate-pulse">
              <Upload className="w-3.5 h-3.5" strokeWidth={2} />
            </span>
            <span className="text-[11px] font-semibold text-[#047857]">
              Google Drive-এ আপলোড হচ্ছে...
            </span>
          </div>
          <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full w-1/2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
              initial={{ x: '-100%' }}
              animate={{ x: '220%' }}
              transition={{ repeat: Infinity, duration: 1.15, ease: 'easeInOut' }}
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <label className="min-h-[44px] border border-dashed border-slate-300 hover:border-[#059669] bg-white rounded-xl flex items-center justify-center gap-1.5 px-2 py-2 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#0F172A]">ফাইল</span>
            <input
              type="file"
              accept={accept}
              onChange={onSelectFile}
              className="hidden"
            />
          </label>

          <label className="min-h-[44px] border border-dashed border-emerald-300 hover:border-[#059669] bg-emerald-50/50 hover:bg-emerald-50 rounded-xl flex items-center justify-center gap-1.5 px-2 py-2 cursor-pointer transition-colors">
            <Camera className="w-3.5 h-3.5 text-[#059669] shrink-0" strokeWidth={1.75} />
            <span className="text-[11px] font-semibold text-[#047857]">ক্যামেরা</span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onSelectFile}
              className="hidden"
            />
          </label>
        </div>
      )}

      <input
        type="url"
        value={value}
        onChange={(e) => onChangeUrl(e.target.value)}
        placeholder={placeholder}
        className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#E2E8F0] text-xs text-[#0F172A] placeholder:text-slate-400 outline-none focus:border-[#059669]"
      />
    </div>
  );
};
