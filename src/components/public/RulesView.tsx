import React from 'react';
import { CalendarClock, CreditCard, Lock, ScrollText, Sparkles } from 'lucide-react';

const BUILDING_RULES = [
  {
    number: '০১',
    title: 'ভাড়া পরিশোধ',
    description: 'প্রতি মাসের ৮ তারিখের মধ্যে ভাড়া ও ইউটিলিটি বিল পরিশোধ করতে হবে।',
    icon: CreditCard,
  },
  {
    number: '০২',
    title: 'বাসা ছাড়ার নোটিশ',
    description:
      'ফ্ল্যাট ছাড়ার অন্তত ১ মাস (বা ২ মাস) পূর্বে মালিককে লিখিত/মৌখিকভাবে জানাতে হবে।',
    icon: CalendarClock,
  },
  {
    number: '০৩',
    title: 'পরিচ্ছন্নতা ও শৃঙ্খলা',
    description:
      'সিঁড়ি, ছাদ ও কমন স্পেস পরিষ্কার রাখতে হবে এবং রাতের বেলায় শব্দদূষণ এড়িয়ে চলতে হবে।',
    icon: Sparkles,
  },
  {
    number: '০৪',
    title: 'নিরাপত্তা',
    description: 'মেইন গেট ব্যবহারের পর সঠিকভাবে বন্ধ রাখতে হবে।',
    icon: Lock,
  },
];

export const RulesView: React.FC = () => {
  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
            <ScrollText className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              ভবনের নিয়মাবলি
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              Hazi Vila-র সকল বাসিন্দার জন্য প্রযোজ্য শৃঙ্খলা ও নির্দেশনা
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BUILDING_RULES.map((rule) => {
          const Icon = rule.icon;
          return (
            <article
              key={rule.number}
              className="bg-white border border-[#E2E8F0] hover:border-slate-300 rounded-2xl p-5 sm:p-6 transition-colors space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[#059669] text-xs font-bold tabular-nums">
                    {rule.number}
                  </span>
                  <h2 className="text-base font-bold text-[#0F172A]">{rule.title}</h2>
                </div>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <p className="text-sm text-[#475569] leading-relaxed">{rule.description}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
};
