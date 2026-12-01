import React from 'react';
import { User } from 'firebase/auth';
import { LandlordInfo } from '../types';
import { AdminRestrictedCard } from '../components/dashboard/AdminRestrictedCard';

interface LandlordProfilePageProps {
  isAdmin: boolean;
  user: User | null;
  landlord: LandlordInfo;
  setLandlord: React.Dispatch<React.SetStateAction<LandlordInfo>>;
  isSavingLandlord: boolean;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
  onSaveLandlord: (updated: LandlordInfo) => Promise<void>;
}

const PROFILE_FIELDS: {
  label: string;
  id: keyof Pick<LandlordInfo, 'houseName' | 'houseNo' | 'name' | 'mobile' | 'address'>;
  icon: string;
  placeholder: string;
}[] = [
  { label: 'House Name (বাসার নাম)', id: 'houseName', icon: '🏠', placeholder: 'যেমন: হাজী ভিলা / রশীদ মঞ্জিল' },
  { label: 'House Number (বাসার নম্বর)', id: 'houseNo', icon: '📍', placeholder: 'যেমন: ৬১৯' },
  { label: 'Proprietor / Owner (মালিকের নাম)', id: 'name', icon: '👤', placeholder: 'যেমন: মোঃ নজরুল ইসলাম' },
  { label: 'Contact Mobile (মোবাইল নম্বর)', id: 'mobile', icon: '📱', placeholder: 'যেমন: ০১৭১২০০০০০' },
  { label: 'Full Location (ঠিকানা)', id: 'address', icon: '🌎', placeholder: 'যেমন: রূপপুর, শাহজাদপুর, সিরাজগঞ্জ' },
];

export const LandlordProfilePage: React.FC<LandlordProfilePageProps> = ({
  isAdmin,
  user,
  landlord,
  setLandlord,
  isSavingLandlord,
  onSignIn,
  onRequestLogout,
  onSaveLandlord,
}) => {
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const updated: LandlordInfo = {
      houseName: ((fd.get('houseName') as string) || '').trim(),
      houseNo: ((fd.get('houseNo') as string) || '').trim(),
      name: ((fd.get('name') as string) || '').trim(),
      mobile: ((fd.get('mobile') as string) || '').trim(),
      address: ((fd.get('address') as string) || '').trim(),
      defaultGasBill: parseFloat(fd.get('defaultGasBill') as string) || 0,
      defaultGarbageBill: parseFloat(fd.get('defaultGarbageBill') as string) || 0,
      defaultWaterBill: parseFloat(fd.get('defaultWaterBill') as string) || 0,
    };

    if (!updated.houseName || !updated.name || !updated.mobile) {
      alert('বাসার নাম, মালিকের নাম এবং মোবাইল নম্বর দেওয়া বাধ্যতামূলক!');
      return;
    }

    await onSaveLandlord(updated);
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-8 md:p-10 border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      {!isAdmin ? (
        <AdminRestrictedCard
          badge="Admin Restricted"
          title="Building Settings"
          description="Please sign in with your Google Landlord account to configure property details & contact info."
          buttonLabel="Sign In as Landlord"
          onSignIn={onSignIn}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m11 4a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v14z" />
            </svg>
          }
        />
      ) : (
        <>
          <div className="mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                Building Profile (বিল্ডিং সেটিং)
              </h2>
              <p className="text-slate-500 font-medium mt-1 uppercase tracking-widest text-[9px] sm:text-[10px]">
                {isAdmin && user ? `Signed in as: ${user.email}` : 'Configure property details'}
              </p>
            </div>
            {isAdmin && user && (
              <button
                type="button"
                onClick={onRequestLogout}
                className="self-start sm:self-auto bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all shadow-sm"
              >
                <svg className="w-4 h-4 text-rose-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span>লগআউট (Sign Out)</span>
              </button>
            )}
          </div>

          {(!landlord.houseName || !landlord.name || !landlord.mobile) && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3 text-amber-900 shadow-sm">
              <span className="text-xl shrink-0">⚠️</span>
              <div className="text-xs sm:text-sm">
                <p className="font-extrabold text-amber-950">আপনার নতুন একাউন্টের বিল্ডিং প্রোফাইল সেভ করা হয়নি!</p>
                <p className="mt-1 text-amber-800 leading-relaxed font-medium">
                  নিচের ঘরগুলোতে আপনার <strong>বাসার নাম</strong>, <strong>মালিকের নাম</strong> এবং <strong>মোবাইল নম্বর</strong> পূরণ করুন এবং <strong>"Save Changes (ফায়ারবেসে সেভ করুন)"</strong> বাটনে ক্লিক করে তথ্যগুলো ফায়ারবেসে সংরক্ষণ করুন।
                </p>
              </div>
            </div>
          )}

          <form key={isAdmin && user ? user.uid : 'guest'} onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {PROFILE_FIELDS.map((item) => (
                <div key={item.id} className="space-y-1.5 sm:space-y-2">
                  <div className="flex items-center gap-2 ml-1">
                    <span className="text-base sm:text-lg opacity-80">{item.icon}</span>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
                      {item.label}
                    </label>
                  </div>
                  <input
                    name={item.id}
                    value={landlord[item.id] || ''}
                    onChange={(e) => setLandlord((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder={item.placeholder}
                    required={item.id !== 'houseNo' && item.id !== 'address'}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl px-4 sm:px-6 py-3 sm:py-4 text-sm sm:text-base font-bold text-slate-800 outline-none focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-50 transition-all shadow-sm placeholder:text-slate-300"
                  />
                </div>
              ))}
            </div>

            {/* Fixed Default Utility Bills Section */}
            <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl sm:rounded-3xl p-4 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">⚙️</span>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
                    ডিফল্ট ফিক্সড মেমো বিলসমূহ (Fixed Default Charges)
                  </h3>
                  <p className="text-[10px] sm:text-xs text-slate-500 font-medium">
                    ভাড়াটিয়া সিলেক্ট করলে এই ফিক্সড টাকাগুলো মেমোতে স্বয়ংক্রিয়ভাবে বসে যাবে। প্রয়োজন অনুযায়ী এখান থেকে পরিবর্তন করতে পারবেন।
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-wider block ml-1">
                    🔥 গ্যাস বিল (Gas Bill ৳)
                  </label>
                  <input
                    type="number"
                    name="defaultGasBill"
                    value={landlord.defaultGasBill !== undefined ? landlord.defaultGasBill : 1080}
                    onChange={(e) => setLandlord((prev) => ({ ...prev, defaultGasBill: parseFloat(e.target.value) || 0 }))}
                    placeholder="1080"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-black text-slate-900 outline-none focus:border-indigo-600 shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-wider block ml-1">
                    🗑️ ময়লা বিল (Garbage Bill ৳)
                  </label>
                  <input
                    type="number"
                    name="defaultGarbageBill"
                    value={landlord.defaultGarbageBill !== undefined ? landlord.defaultGarbageBill : 50}
                    onChange={(e) => setLandlord((prev) => ({ ...prev, defaultGarbageBill: parseFloat(e.target.value) || 0 }))}
                    placeholder="50"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-black text-slate-900 outline-none focus:border-indigo-600 shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-wider block ml-1">
                    💧 পানি / সার্ভিস বিল (Water Bill ৳)
                  </label>
                  <input
                    type="number"
                    name="defaultWaterBill"
                    value={landlord.defaultWaterBill !== undefined ? landlord.defaultWaterBill : 0}
                    onChange={(e) => setLandlord((prev) => ({ ...prev, defaultWaterBill: parseFloat(e.target.value) || 0 }))}
                    placeholder="0"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm font-black text-slate-900 outline-none focus:border-indigo-600 shadow-sm"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 sm:pt-4">
              <button
                type="submit"
                disabled={isSavingLandlord}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3.5 sm:py-5 rounded-xl sm:rounded-2xl shadow-lg shadow-indigo-100 transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSavingLandlord ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Firebase-এ সেভ হচ্ছে...</span>
                  </>
                ) : (
                  <span>Save Changes (ফায়ারবেসে সেভ করুন)</span>
                )}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
};
