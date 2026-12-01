import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Receipt,
  Wallet,
} from 'lucide-react';
import { LandlordInfo, ReceiptRecord, TenantSession } from '../../types';
import {
  fetchTenantReceipts,
  subscribePublicBuildingProfile,
} from '../../services/publicService';
import { cleanPhoneNumber, formatCurrency } from '../../utils/formatters';

interface TenantPortalViewProps {
  session: TenantSession | null;
  onLoginSuccess: (session: TenantSession) => void;
  onLogout: () => void;
  onViewReceipt: (receipt: ReceiptRecord) => void;
}

const getInitials = (name: string): string => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
};

const getStatusBadge = (rec: ReceiptRecord) => {
  const due = Number(rec.remainingDue) || 0;
  const paid = Number(rec.paidAmount) || 0;

  if (due <= 0 && rec.isLatePaid) {
    return {
      label: 'পরিশোধিত (বিলম্বে)',
      subtext: rec.settledInMonth ? `${rec.settledInMonth}-এ পরিশোধিত` : undefined,
      classes: 'bg-amber-50 text-amber-800 border border-amber-200',
    };
  }
  if (due <= 0) {
    return {
      label: 'পরিশোধিত',
      subtext: undefined,
      classes: 'bg-emerald-50 text-[#047857] border border-emerald-200',
    };
  }
  if (paid > 0) {
    return {
      label: 'আংশিক',
      subtext: undefined,
      classes: 'bg-amber-50 text-amber-800 border border-amber-200',
    };
  }
  return {
    label: 'বকেয়া',
    subtext: undefined,
    classes: 'bg-rose-50 text-rose-700 border border-rose-200',
  };
};

export const TenantPortalView: React.FC<TenantPortalViewProps> = ({
  session,
  onLoginSuccess,
  onLogout,
  onViewReceipt,
}) => {
  const [flatInput, setFlatInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [receipts, setReceipts] = useState<ReceiptRecord[]>([]);
  const [isLoadingReceipts, setIsLoadingReceipts] = useState(false);
  const [buildingProfile, setBuildingProfile] = useState<Partial<LandlordInfo> | null>(null);

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((profile) => {
      setBuildingProfile(profile);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setReceipts([]);
      return;
    }

    let active = true;
    const load = async () => {
      setIsLoadingReceipts(true);
      const data = await fetchTenantReceipts(session.flatNo, session.mobile);
      if (!active) return;
      setReceipts(data);
      setIsLoadingReceipts(false);
    };
    load();
    return () => {
      active = false;
    };
  }, [session]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFlat = flatInput.trim();
    const cleanMobile = mobileInput.trim();
    if (!cleanFlat || !cleanMobile) {
      setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
      return;
    }

    setLoginError('');
    setIsLoggingIn(true);
    try {
      const matched = await fetchTenantReceipts(cleanFlat, cleanMobile);
      if (matched.length === 0) {
        setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
        setIsLoggingIn(false);
        return;
      }

      const latest = matched[0];
      const nextSession: TenantSession = {
        flatNo: latest.flatNo || cleanFlat.toUpperCase(),
        mobile: latest.tenantPhone || latest.phone || cleanMobile,
        tenantName: latest.tenantName || 'ভাড়াটিয়া',
      };

      setReceipts(matched);
      onLoginSuccess(nextSession);
    } catch (err) {
      console.error('Tenant login failed:', err);
      setLoginError('সঠিক ফ্ল্যাট নম্বর ও মোবাইল নম্বর দিন। কোনো রেকর্ড পাওয়া যায়নি।');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const summary = useMemo(() => {
    const latest = receipts[0] || null;
    const currentDue = latest ? Math.max(0, Number(latest.remainingDue) || 0) : 0;
    const totalPaid = receipts.reduce(
      (sum, rec) => sum + (Number(rec.paidAmount) || 0),
      0
    );
    return {
      latest,
      currentDue,
      totalPaid,
    };
  }, [receipts]);

  const houseName = buildingProfile?.houseName || 'Hazi Vila';
  const ownerTel = cleanPhoneNumber(buildingProfile?.mobile || '01712011254') || '01712011254';

  // Login View
  if (!session) {
    return (
      <section className="py-8 sm:py-14 px-1">
        <div className="w-full max-w-[500px] mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500" />

          <div className="p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <img
                src="/image/logo1.jpg"
                alt="RentMaster Logo"
                className="h-11 w-auto object-contain shrink-0"
              />
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600 truncate">
                {houseName} &bull; ভাড়াটিয়া পোর্টাল
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mt-4 tracking-tight">
              ভাড়াটিয়া পোর্টাল
            </h1>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              আপনার ফ্ল্যাট ও মোবাইল নম্বর দিয়ে সব মাসের ভাড়ার হিসাব ও ডিজিটাল রশিদ দেখুন।
            </p>

            <form onSubmit={handleLoginSubmit} className="space-y-4 mt-6">
              <div className="space-y-1.5">
                <label htmlFor="tenant-login-flat" className="text-xs font-semibold text-slate-700 block">
                  ফ্ল্যাট নম্বর (Flat No)
                </label>
                <div className="relative flex items-center">
                  <Building2
                    className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <input
                    id="tenant-login-flat"
                    type="text"
                    value={flatInput}
                    onChange={(e) => {
                      setLoginError('');
                      setFlatInput(e.target.value.toUpperCase());
                    }}
                    placeholder="যেমন: 2A"
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50/70 border border-slate-200 text-sm sm:text-base font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="tenant-login-mobile" className="text-xs font-semibold text-slate-700 block">
                  মোবাইল নম্বর (Mobile Number)
                </label>
                <div className="relative flex items-center">
                  <Phone
                    className="w-[18px] h-[18px] text-slate-400 absolute left-3.5 pointer-events-none"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <input
                    id="tenant-login-mobile"
                    type="tel"
                    inputMode="tel"
                    value={mobileInput}
                    onChange={(e) => {
                      setLoginError('');
                      setMobileInput(e.target.value);
                    }}
                    placeholder="যেমন: 017XXXXXXXX"
                    required
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-slate-50/70 border border-slate-200 text-sm sm:text-base font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all"
                  />
                </div>
              </div>

              {loginError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoggingIn}
                className="w-full min-h-[48px] mt-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm shadow-sm shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
              >
                {isLoggingIn ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>যাচাই করা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>পোর্টালে প্রবেশ করুন</span>
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-slate-100 mt-6 pt-4">
              <p className="text-xs text-slate-500 text-center leading-relaxed">
                তথ্য মিলছে না বা নম্বর পরিবর্তন করেছেন?{' '}
                <a
                  href={`tel:${ownerTel}`}
                  className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  মালিকের সাথে যোগাযোগ করুন
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Tenant Dashboard View
  const latestBadge = summary.latest ? getStatusBadge(summary.latest) : null;
  const buildingAddress = buildingProfile?.address
    ? buildingProfile.houseName
      ? `${buildingProfile.houseName}, ${buildingProfile.address}`
      : buildingProfile.address
    : 'Hazi Vila, Ruppur, Shahzadpur, Sirajganj';

  return (
    <section className="max-w-5xl mx-auto space-y-6">
      {/* Top Resident Identity Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 p-5 sm:p-6 text-white shadow-sm">
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-14 -left-10 w-40 h-40 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-lg sm:text-xl font-bold tracking-wide shrink-0">
              {getInitials(session.tenantName)}
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white break-words">
                {session.tenantName}
              </h1>

              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className="bg-white/15 backdrop-blur-sm border border-white/20 px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums">
                  <Building2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>ফ্ল্যাট {session.flatNo}</span>
                </span>
                <span className="bg-black/15 border border-white/10 px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-50 inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>{session.mobile}</span>
                </span>
              </div>

              <p className="mt-2.5 text-xs sm:text-sm text-emerald-50/90 inline-flex items-center gap-1.5 break-words">
                <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{buildingAddress}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all backdrop-blur-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>লগআউট</span>
          </button>
        </div>
      </div>

      {/* 3 Compact Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="col-span-2 md:col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 flex items-center justify-between gap-3 md:block md:space-y-2">
          <div className="min-w-0 md:space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
              <span>সর্বশেষ বিলের অবস্থা</span>
              <Calendar className="hidden md:block w-4 h-4 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <p className="text-base sm:text-lg font-bold text-[#0F172A] truncate mt-0.5 md:mt-0">
              {summary.latest ? summary.latest.rentMonth : '—'}
            </p>
          </div>
          {latestBadge && (
            <span className={`inline-block shrink-0 px-2.5 py-0.5 rounded-md text-xs font-semibold ${latestBadge.classes}`}>
              {latestBadge.label}
            </span>
          )}
        </div>

        <div className="col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট বকেয়া</span>
            <Wallet className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p
            className={`text-lg sm:text-2xl font-bold tabular-nums truncate ${
              summary.currentDue > 0 ? 'text-rose-600' : 'text-[#059669]'
            }`}
          >
            {summary.currentDue > 0 ? formatCurrency(summary.currentDue) : formatCurrency(0)}
          </p>
          <p className="text-[11px] sm:text-xs text-[#475569] truncate">
            {summary.currentDue > 0 ? 'বকেয়া পরিশোধযোগ্য' : 'কোনো বকেয়া নেই'}
          </p>
        </div>

        <div className="col-span-1 bg-white border border-[#E2E8F0] rounded-2xl p-3.5 sm:p-5 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>মোট পরিশোধিত</span>
            <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="text-lg sm:text-2xl font-bold text-[#0F172A] tabular-nums truncate">
            {formatCurrency(summary.totalPaid)}
          </p>
          <p className="text-[11px] sm:text-xs text-[#475569] tabular-nums truncate">
            মোট {receipts.length} টি রশিদ
          </p>
        </div>
      </div>

      {/* Rent History List / Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <span>ভাড়ার সম্পূর্ণ হিস্ট্রি</span>
          </h2>
          <span className="text-xs font-semibold text-[#475569] tabular-nums">
            {receipts.length} টি রেকর্ড
          </span>
        </div>

        {isLoadingReceipts ? (
          <div className="py-14 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#475569]">ভাড়ার হিস্ট্রি লোড হচ্ছে...</p>
          </div>
        ) : receipts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#475569]">
            এই ফ্ল্যাটের জন্য এখনো কোনো রশিদ পাওয়া যায়নি।
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th className="px-6 py-3.5">বিলের মাস</th>
                    <th className="px-6 py-3.5">পরিশোধের তারিখ</th>
                    <th className="px-6 py-3.5 text-right">মোট বিল</th>
                    <th className="px-6 py-3.5 text-right">পরিশোধিত</th>
                    <th className="px-6 py-3.5 text-right">বকেয়া</th>
                    <th className="px-6 py-3.5">অবস্থা</th>
                    <th className="px-6 py-3.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {receipts.map((rec) => {
                    const badge = getStatusBadge(rec);
                    const due = Number(rec.remainingDue) || 0;
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-bold text-[#0F172A]">{rec.rentMonth}</td>
                        <td className="px-6 py-4 text-[#475569] tabular-nums">{rec.paymentDate}</td>
                        <td className="px-6 py-4 text-right font-semibold text-[#0F172A] tabular-nums">
                          {formatCurrency(rec.totalBill)}
                        </td>
                        <td className="px-6 py-4 text-right font-semibold text-[#059669] tabular-nums">
                          {formatCurrency(rec.paidAmount)}
                        </td>
                        <td
                          className={`px-6 py-4 text-right font-semibold tabular-nums ${
                            due > 0 ? 'text-rose-600' : 'text-[#475569]'
                          }`}
                        >
                          {formatCurrency(due)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${badge.classes}`}>
                              {badge.label}
                            </span>
                            {badge.subtext && (
                              <p className="text-[11px] text-[#475569]">{badge.subtext}</p>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(rec)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                          >
                            <Eye className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                            <span>রশিদ দেখুন</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="md:hidden divide-y divide-[#E2E8F0]">
              {receipts.map((rec) => {
                const badge = getStatusBadge(rec);
                const due = Number(rec.remainingDue) || 0;
                return (
                  <div key={rec.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{rec.rentMonth}</p>
                        <p className="text-xs text-[#475569] tabular-nums mt-0.5">{rec.paymentDate}</p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${badge.classes}`}>
                          {badge.label}
                        </span>
                        {badge.subtext && (
                          <p className="text-[10px] text-[#475569] mt-0.5">{badge.subtext}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-[#E2E8F0] rounded-xl p-2.5 text-xs">
                      <div>
                        <p className="text-[#475569]">মোট বিল</p>
                        <p className="font-bold text-[#0F172A] tabular-nums mt-0.5">
                          {formatCurrency(rec.totalBill)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#475569]">পরিশোধিত</p>
                        <p className="font-bold text-[#059669] tabular-nums mt-0.5">
                          {formatCurrency(rec.paidAmount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#475569]">বকেয়া</p>
                        <p className={`font-bold tabular-nums mt-0.5 ${due > 0 ? 'text-rose-600' : 'text-[#475569]'}`}>
                          {formatCurrency(due)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewReceipt(rec)}
                      className="min-h-[44px] w-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold py-2 px-4 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>রশিদ দেখুন</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
