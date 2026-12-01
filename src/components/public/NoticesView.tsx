import React, { useEffect, useState } from 'react';
import { Bell, Calendar, Pin } from 'lucide-react';
import { NoticeItem } from '../../types';
import { fetchPublicNotices } from '../../services/publicService';

const DEFAULT_NOTICES: NoticeItem[] = [
  {
    id: 'default-pinned-1',
    title: 'মাসিক ভাড়া পরিশোধ সংক্রান্ত জরুরি বিজ্ঞপ্তি',
    description: 'প্রতি মাসের ৮ তারিখের মধ্যে মাসিক ভাড়া পরিশোধ করার জন্য অনুরোধ করা হলো।',
    category: 'জরুরি',
    date: 'প্রতি মাস',
    isPinned: true,
  },
  {
    id: 'default-general-2',
    title: 'সিঁড়ি ও কমন স্পেস পরিষ্কার-পরিচ্ছন্ন রাখা',
    description:
      'ভবনের সিঁড়ি, ছাদ এবং পার্কিং এলাকায় ময়লা-আবর্জনা ফেলা থেকে বিরত থাকুন এবং নির্ধারিত স্থানে বর্জ্য ফেলুন।',
    category: 'সাধারণ',
    date: 'চলমান',
    isPinned: false,
  },
  {
    id: 'default-general-3',
    title: 'নিরাপত্তা ও মেইন গেট ব্যবহার',
    description:
      'রাত ১১টার পর মেইন গেট তালাবদ্ধ থাকবে। যাতায়াতের সময় গেট সঠিকভাবে বন্ধ রাখতে সকল ভাড়াটিয়াকে অনুরোধ করা হচ্ছে।',
    category: 'সাধারণ',
    date: 'চলমান',
    isPinned: false,
  },
];

const formatNoticeDate = (notice: NoticeItem): string => {
  if (notice.date) return notice.date;
  const ts = notice.createdAt?.toDate?.();
  if (ts instanceof Date) {
    return ts.toLocaleDateString('bn-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }
  return 'সাম্প্রতিক';
};

export const NoticesView: React.FC = () => {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      const data = await fetchPublicNotices();
      if (!active) return;
      setNotices(data.length > 0 ? data : DEFAULT_NOTICES);
      setIsLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              নোটিশ বোর্ড
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Hazi Vila-র সর্বশেষ ঘোষণা ও জরুরি নির্দেশনা
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl py-14 px-6 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#475569]">নোটিশ লোড হচ্ছে...</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map((notice) => {
            const isUrgent = notice.category === 'জরুরি';
            return (
              <article
                key={notice.id}
                className={`bg-white border rounded-2xl p-5 sm:p-6 transition-colors ${
                  notice.isPinned
                    ? 'border-amber-300/80'
                    : 'border-[#E2E8F0] hover:border-slate-300'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                        isUrgent
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-slate-100 text-[#475569] border-[#E2E8F0]'
                      }`}
                    >
                      {notice.category || 'সাধারণ'}
                    </span>
                    {notice.isPinned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-[#059669] border border-emerald-200/80">
                        <Pin className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                        <span>পিন করা</span>
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569]">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                    <span>{formatNoticeDate(notice)}</span>
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                  {notice.title}
                </h2>
                <p className="text-sm text-[#475569] mt-1.5 leading-relaxed">
                  {notice.description}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
