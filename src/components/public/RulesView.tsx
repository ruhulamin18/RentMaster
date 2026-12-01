import React, { useEffect, useState } from 'react';
import { CalendarClock, CreditCard, Lock, ScrollText, Sparkles } from 'lucide-react';
import { BuildingRuleItem } from '../../types';
import { fetchBuildingRules } from '../../services/publicService';

const DEFAULT_RULES: BuildingRuleItem[] = [
  {
    id: 'default-rule-1',
    order: 1,
    title: 'ভাড়া পরিশোধ',
    description: 'প্রতি মাসের ৮ তারিখের মধ্যে ভাড়া ও ইউটিলিটি বিল পরিশোধ করতে হবে।',
  },
  {
    id: 'default-rule-2',
    order: 2,
    title: 'বাসা ছাড়ার নোটিশ',
    description:
      'ফ্ল্যাট ছাড়ার অন্তত ১ মাস (বা ২ মাস) পূর্বে মালিককে লিখিত/মৌখিকভাবে জানাতে হবে।',
  },
  {
    id: 'default-rule-3',
    order: 3,
    title: 'পরিচ্ছন্নতা ও শৃঙ্খলা',
    description:
      'সিঁড়ি, ছাদ ও কমন স্পেস পরিষ্কার রাখতে হবে এবং রাতের বেলায় শব্দদূষণ এড়িয়ে চলতে হবে।',
  },
  {
    id: 'default-rule-4',
    order: 4,
    title: 'নিরাপত্তা',
    description: 'মেইন গেট ব্যবহারের পর সঠিকভাবে বন্ধ রাখতে হবে।',
  },
];

const RULE_ICONS = [CreditCard, CalendarClock, Sparkles, Lock];

export const RulesView: React.FC = () => {
  const [rules, setRules] = useState<BuildingRuleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      const data = await fetchBuildingRules();
      if (!active) return;
      setRules(data.length > 0 ? data : DEFAULT_RULES);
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
            <ScrollText className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              ভবনের নিয়মাবলি
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              সকল বাসিন্দার জন্য প্রযোজ্য শৃঙ্খলা ও নির্দেশনা
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl py-14 px-6 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#475569]">নিয়মাবলি লোড হচ্ছে...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rules.map((rule, idx) => {
            const Icon = RULE_ICONS[idx % RULE_ICONS.length] || ScrollText;
            const orderNum = String(rule.order ?? idx + 1).padStart(2, '0');
            return (
              <article
                key={rule.id}
                className="bg-white border border-[#E2E8F0] hover:border-slate-300 rounded-2xl p-5 sm:p-6 transition-colors space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[#059669] text-xs font-bold tabular-nums">
                      {orderNum}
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
      )}
    </section>
  );
};
