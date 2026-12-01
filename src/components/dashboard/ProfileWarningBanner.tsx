import React from 'react';

interface ProfileWarningBannerProps {
  onSetupProfile: () => void;
}

export const ProfileWarningBanner: React.FC<ProfileWarningBannerProps> = ({ onSetupProfile }) => {
  return (
    <div className="mb-6 p-4 bg-amber-50/90 border border-amber-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 shadow-sm">
      <div className="flex items-start gap-2.5">
        <span className="text-xl shrink-0">⚠️</span>
        <div>
          <p className="text-xs sm:text-sm font-black text-amber-950">আপনার নতুন একাউন্টের বিল্ডিং প্রোফাইল সেট করা নেই!</p>
          <p className="text-xs text-amber-800 mt-0.5">ফায়ারবেসে আপনার বাসার নাম, মালিকের নাম ও মোবাইল সেভ করতে Building Profile সেটআপ করুন।</p>
        </div>
      </div>
      <button
        onClick={onSetupProfile}
        className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-all shrink-0 w-full sm:w-auto text-center"
      >
        প্রোফাইল সেট করুন &rarr;
      </button>
    </div>
  );
};
