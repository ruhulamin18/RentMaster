import React, { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  Bell,
  Building2,
  Droplets,
  Flame,
  HardDriveUpload,
  Lock,
  LogOut,
  Map,
  MapPin,
  Phone,
  ScrollText,
  SlidersHorizontal,
  Trash2,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import { ComplaintItem, LandlordInfo } from '../types';
import { DEFAULT_DRIVE_SCRIPT_URL } from '../services/driveService';
import { AdminRestrictedCard } from '../components/dashboard/AdminRestrictedCard';
import { NoticesManager } from '../components/admin/NoticesManager';
import { VacantFlatsManager } from '../components/admin/VacantFlatsManager';
import { RulesManager } from '../components/admin/RulesManager';
import { AdminComplaintsManager } from '../components/admin/AdminComplaintsManager';
import { FeedbackBanner, FeedbackState } from '../components/admin/FeedbackBanner';

interface LandlordProfilePageProps {
  isAdmin: boolean;
  user: FirebaseUser | null;
  landlord: LandlordInfo;
  setLandlord: React.Dispatch<React.SetStateAction<LandlordInfo>>;
  isSavingLandlord: boolean;
  complaints?: ComplaintItem[];
  activeSubTab: ProfileSubTab;
  onSubTabChange: (tab: ProfileSubTab) => void;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
  onSaveLandlord: (updated: LandlordInfo) => Promise<void>;
}

export type ProfileSubTab = 'building' | 'notices' | 'vacant' | 'rules' | 'complaints';

const SUB_TABS: {
  id: ProfileSubTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'building', label: 'ভবন ও বিল সেটিংস', icon: Building2 },
  { id: 'notices', label: 'নোটিশ ম্যানেজার', icon: Bell },
  { id: 'vacant', label: 'খালি ফ্ল্যাট', icon: Building2 },
  { id: 'rules', label: 'নিয়মাবলি', icon: ScrollText },
  { id: 'complaints', label: 'অভিযোগ ও মেরামত', icon: Wrench },
];

const PROFILE_FIELDS: {
  label: string;
  id: keyof Pick<LandlordInfo, 'houseName' | 'houseNo' | 'name' | 'mobile' | 'address' | 'postCode'>;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  placeholder: string;
}[] = [
  { label: 'House Name (বাসার নাম)', id: 'houseName', icon: Building2, placeholder: 'যেমন: হাজী ভিলা / রশীদ মঞ্জিল' },
  { label: 'House Number (বাসার নম্বর)', id: 'houseNo', icon: MapPin, placeholder: 'যেমন: ৬১৯' },
  { label: 'Proprietor / Owner (মালিকের নাম)', id: 'name', icon: User, placeholder: 'যেমন: মোঃ নজরুল ইসলাম' },
  { label: 'Contact Mobile (মোবাইল নম্বর)', id: 'mobile', icon: Phone, placeholder: 'যেমন: ০১৭১২০০০০০' },
  { label: 'Full Location (ঠিকানা)', id: 'address', icon: Map, placeholder: 'যেমন: রূপপুর, শাহজাদপুর, সিরাজগঞ্জ' },
  { label: 'Post Code (পোস্ট কোড)', id: 'postCode', icon: MapPin, placeholder: 'যেমন: 6770' },
];

export const LandlordProfilePage: React.FC<LandlordProfilePageProps> = ({
  isAdmin,
  user,
  landlord,
  setLandlord,
  isSavingLandlord,
  complaints = [],
  activeSubTab,
  onSubTabChange,
  onSignIn,
  onRequestLogout,
  onSaveLandlord,
}) => {
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const subTab = activeSubTab;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    const fd = new FormData(e.currentTarget);
    const updated: LandlordInfo = {
      houseName: ((fd.get('houseName') as string) || '').trim(),
      houseNo: ((fd.get('houseNo') as string) || '').trim(),
      name: ((fd.get('name') as string) || '').trim(),
      mobile: ((fd.get('mobile') as string) || '').trim(),
      address: ((fd.get('address') as string) || '').trim(),
      postCode: ((fd.get('postCode') as string) || '').trim(),
      defaultGasBill: parseFloat(fd.get('defaultGasBill') as string) || 0,
      defaultGarbageBill: parseFloat(fd.get('defaultGarbageBill') as string) || 0,
      defaultWaterBill: parseFloat(fd.get('defaultWaterBill') as string) || 0,
      defaultElectricityRate: parseFloat(fd.get('defaultElectricityRate') as string) || 0,
      driveUploadScriptUrl: ((fd.get('driveUploadScriptUrl') as string) || '').trim(),
    };

    if (!updated.houseName || !updated.name || !updated.mobile) {
      setFeedback({
        type: 'error',
        message: 'বাসার নাম, মালিকের নাম এবং মোবাইল নম্বর দেওয়া বাধ্যতামূলক!',
      });
      return;
    }

    try {
      await onSaveLandlord(updated);
      setFeedback({
        type: 'success',
        message: 'ভবনের তথ্য ও ডিফল্ট চার্জ সফলভাবে সংরক্ষণ করা হয়েছে।',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'তথ্য সংরক্ষণ করতে সমস্যা হয়েছে।',
      });
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-8">
        <AdminRestrictedCard
          badge="Admin Restricted"
          title="Building Settings"
          description="Please sign in with your Google Landlord account to configure property details & public content."
          buttonLabel="Sign In as Landlord"
          onSignIn={onSignIn}
          icon={<Lock className="w-7 h-7" strokeWidth={1.75} />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              Building Profile (বিল্ডিং সেটিং)
            </h1>
            <p className="text-xs font-medium text-[#475569] mt-1">
              {user ? `Signed in as: ${user.email}` : 'Configure property details & public content'}
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={onRequestLogout}
              className="min-h-[44px] self-start sm:self-auto bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <LogOut className="w-4 h-4 text-rose-600" strokeWidth={1.75} />
              <span>লগআউট (Sign Out)</span>
            </button>
          )}
        </div>

        {/* 4-Tab Horizontal Sub-Navigation */}
        <div
          className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2E8F0]"
          role="tablist"
          aria-label="Building Profile Sections"
        >
          {SUB_TABS.map((tab) => {
            const isActive = subTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSubTabChange(tab.id)}
                className={`navigation-link min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  isActive
                    ? 'navigation-active bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                    : 'bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-[#E2E8F0]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Building Info & Default Charges */}
      {subTab === 'building' && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-8 space-y-6">
          <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />

          {(!landlord.houseName || !landlord.name || !landlord.mobile) && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-900">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="text-xs sm:text-sm">
                <p className="font-bold text-amber-950">
                  আপনার নতুন একাউন্টের বিল্ডিং প্রোফাইল সেভ করা হয়নি!
                </p>
                <p className="mt-1 text-amber-800 leading-relaxed">
                  নিচের ঘরগুলোতে আপনার <strong>বাসার নাম</strong>, <strong>মালিকের নাম</strong> এবং{' '}
                  <strong>মোবাইল নম্বর</strong> পূরণ করুন এবং{' '}
                  <strong>"Save Changes (ফায়ারবেসে সেভ করুন)"</strong> বাটনে ক্লিক করে সংরক্ষণ করুন।
                </p>
              </div>
            </div>
          )}

          <form
            key={user ? user.uid : 'guest'}
            onSubmit={handleSubmit}
            className="space-y-6 sm:space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {PROFILE_FIELDS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.id} className="space-y-1.5">
                    <label
                      htmlFor={`profile-${item.id}`}
                      className="flex items-center gap-2 text-xs font-semibold text-[#475569]"
                    >
                      <Icon className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} />
                      <span>{item.label}</span>
                    </label>
                    <input
                      id={`profile-${item.id}`}
                      name={item.id}
                      value={landlord[item.id] || ''}
                      onChange={(e) =>
                        setLandlord((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder={item.placeholder}
                      required={item.id !== 'houseNo' && item.id !== 'address'}
                      className="w-full min-h-[46px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm sm:text-base font-semibold text-[#0F172A] outline-none focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 transition-all placeholder:text-slate-400"
                    />
                  </div>
                );
              })}
            </div>

            {/* Fixed Default Utility Bills Section */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start gap-2.5">
                <SlidersHorizontal
                  className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    ডিফল্ট ফিক্সড মেমো বিলসমূহ (Fixed Default Charges)
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    ভাড়াটিয়া সিলেক্ট করলে এই ফিক্সড টাকাগুলো মেমোতে স্বয়ংক্রিয়ভাবে বসে যাবে।
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="default-electricity-rate"
                    className="text-xs font-semibold text-[#475569] flex items-center gap-1.5"
                  >
                    <Zap className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                    <span>বিদ্যুৎ রেট / ইউনিট (৳)</span>
                  </label>
                  <input
                    id="default-electricity-rate"
                    type="number"
                    step="any"
                    name="defaultElectricityRate"
                    value={
                      landlord.defaultElectricityRate !== undefined
                        ? landlord.defaultElectricityRate
                        : 8
                    }
                    onChange={(e) =>
                      setLandlord((prev) => ({
                        ...prev,
                        defaultElectricityRate: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="8"
                    className="w-full min-h-[44px] bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-bold text-[#0F172A] outline-none focus:border-[#059669] tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="default-gas"
                    className="text-xs font-semibold text-[#475569] flex items-center gap-1.5"
                  >
                    <Flame className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                    <span>গ্যাস বিল (Gas Bill ৳)</span>
                  </label>
                  <input
                    id="default-gas"
                    type="number"
                    name="defaultGasBill"
                    value={landlord.defaultGasBill !== undefined ? landlord.defaultGasBill : 1080}
                    onChange={(e) =>
                      setLandlord((prev) => ({
                        ...prev,
                        defaultGasBill: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="1080"
                    className="w-full min-h-[44px] bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-bold text-[#0F172A] outline-none focus:border-[#059669] tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="default-garbage"
                    className="text-xs font-semibold text-[#475569] flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                    <span>ময়লা বিল (Garbage Bill ৳)</span>
                  </label>
                  <input
                    id="default-garbage"
                    type="number"
                    name="defaultGarbageBill"
                    value={
                      landlord.defaultGarbageBill !== undefined ? landlord.defaultGarbageBill : 50
                    }
                    onChange={(e) =>
                      setLandlord((prev) => ({
                        ...prev,
                        defaultGarbageBill: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="50"
                    className="w-full min-h-[44px] bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-bold text-[#0F172A] outline-none focus:border-[#059669] tabular-nums"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="default-water"
                    className="text-xs font-semibold text-[#475569] flex items-center gap-1.5"
                  >
                    <Droplets className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                    <span>পানি / সার্ভিস বিল (Water Bill ৳)</span>
                  </label>
                  <input
                    id="default-water"
                    type="number"
                    name="defaultWaterBill"
                    value={
                      landlord.defaultWaterBill !== undefined ? landlord.defaultWaterBill : 0
                    }
                    onChange={(e) =>
                      setLandlord((prev) => ({
                        ...prev,
                        defaultWaterBill: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="0"
                    className="w-full min-h-[44px] bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-sm font-bold text-[#0F172A] outline-none focus:border-[#059669] tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Google Drive Document Upload Setup */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-4 sm:p-6 space-y-3">
              <div className="flex items-start gap-2.5">
                <HardDriveUpload
                  className="w-4 h-4 text-[#059669] shrink-0 mt-0.5"
                  strokeWidth={1.75}
                />
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    Google Drive ডকুমেন্ট আপলোড সেটআপ (ভাড়াটিয়ার ছবি ও NID)
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    আপনার নির্ধারিত Google Drive ফোল্ডারে (1OMOjUakNGYMF3bcnjYyYCGW4E37OAavE) সরাসরি আপলোড করতে Apps Script Web App URL পেস্ট করে সেভ করুন।
                  </p>
                </div>
              </div>
              <input
                id="drive-script-url"
                name="driveUploadScriptUrl"
                type="url"
                value={landlord.driveUploadScriptUrl ?? DEFAULT_DRIVE_SCRIPT_URL}
                onChange={(e) =>
                  setLandlord((prev) => ({
                    ...prev,
                    driveUploadScriptUrl: e.target.value,
                  }))
                }
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full min-h-[44px] bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium text-[#0F172A] outline-none focus:border-[#059669] placeholder:text-slate-400"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSavingLandlord}
                className="w-full min-h-[48px] bg-[#059669] hover:bg-[#047857] text-white font-semibold py-3.5 px-6 rounded-xl transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                {isSavingLandlord ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Firebase-এ সেভ হচ্ছে...</span>
                  </>
                ) : (
                  <span>Save Changes (ফায়ারবেসে সেভ করুন)</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Notices Manager */}
      {subTab === 'notices' && <NoticesManager />}

      {/* Tab 3: Vacant Flats / To-Let Manager */}
      {subTab === 'vacant' && <VacantFlatsManager />}

      {/* Tab 4: Building Rules Manager */}
      {subTab === 'rules' && <RulesManager />}

      {/* Tab 5: Complaints Manager */}
      {subTab === 'complaints' && <AdminComplaintsManager complaints={complaints} />}
    </div>
  );
};
