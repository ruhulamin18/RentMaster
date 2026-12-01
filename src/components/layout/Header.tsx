import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User } from 'firebase/auth';
import {
  Building2,
  Calculator,
  History,
  Lock,
  LogOut,
  Menu,
  Search,
  Users,
  X,
} from 'lucide-react';
import { LandlordInfo, Tab } from '../../types';

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  landlord: LandlordInfo;
  user: User | null;
  isAdmin: boolean;
  isSigningIn: boolean;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
}

const MOBILE_MENU_ITEMS: {
  id: Tab;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  requiresAdmin: boolean;
}[] = [
  { id: 'search', label: 'মেমো খুঁজুন (Search)', desc: 'ফ্ল্যাট নম্বর বা নাম দিয়ে রশিদ খুঁজুন', icon: Search, requiresAdmin: false },
  { id: 'calculator', label: 'বিলিং ডেস্ক (Calculator)', desc: 'মাসিক ভাড়ার মেমো তৈরি ও প্রিভিউ করুন', icon: Calculator, requiresAdmin: false },
  { id: 'history', label: 'বিলিং হিস্ট্রি (History)', desc: 'পূর্বের মেমো দেখুন, এডিট ও প্রিন্ট করুন', icon: History, requiresAdmin: true },
  { id: 'tenants', label: 'ভাড়াটিয়া তালিকা (Tenants)', desc: 'ভাড়াটিয়াদের তথ্য সংরক্ষণ ও ব্যবস্থাপনা', icon: Users, requiresAdmin: true },
  { id: 'landlord', label: 'বিল্ডিং প্রোফাইল (Profile)', desc: 'বাড়ির নাম, মালিক ও ডিফল্ট চার্জ সেট করুন', icon: Building2, requiresAdmin: true },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  landlord,
  user,
  isAdmin,
  isSigningIn,
  onSignIn,
  onRequestLogout,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleTenantPortalClick = () => {
    setActiveTab('search');
    setIsMenuOpen(false);
    setTimeout(() => {
      const input = document.getElementById('tenant-search-input');
      input?.focus();
    }, 50);
  };

  return (
    <header className="no-print sticky top-0 z-50 w-full bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Clean Text Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('search')}
          className="flex items-baseline gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2 rounded-lg py-1"
        >
          <span className="text-lg sm:text-xl font-bold text-[#0F172A] tracking-tight">
            RentMaster
          </span>
          {landlord.houseName && (
            <span className="hidden sm:inline-block text-xs font-medium text-[#475569] border-l border-slate-200 pl-2.5 truncate max-w-[160px]">
              {landlord.houseName}
            </span>
          )}
        </button>

        {/* Center: Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {(['search', 'calculator', 'history', 'tenants', 'landlord'] as const).map((tab) => {
            const isActive = activeTab === tab;
            const locked = !isAdmin && (tab === 'history' || tab === 'tenants' || tab === 'landlord');
            const label =
              tab === 'search'
                ? 'Search'
                : tab === 'calculator'
                ? 'Calculator'
                : tab === 'history'
                ? 'History'
                : tab === 'tenants'
                ? 'Tenants'
                : 'Profile';

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1 ${
                  isActive
                    ? 'bg-slate-100 text-[#0F172A]'
                    : 'text-[#475569] hover:text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                <span>{label}</span>
                {locked && <Lock className="w-3 h-3 text-slate-400" strokeWidth={2} aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        {/* Right: Portal Actions / Admin User */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {isAdmin && user ? (
            <div className="flex items-center gap-2.5">
              <div className="hidden md:block text-right">
                <p className="text-xs font-semibold text-[#0F172A] leading-none">
                  {user.displayName?.split(' ')[0] || 'Admin'}
                </p>
                <p className="text-[11px] font-medium text-[#059669] mt-0.5">Admin</p>
              </div>
              <button
                type="button"
                onClick={onRequestLogout}
                className="min-h-[44px] min-w-[44px] px-2.5 flex items-center justify-center gap-2 hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                title="Sign Out"
                aria-label="Sign Out"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="Admin avatar"
                    className="w-7 h-7 rounded-full border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <LogOut className="w-4 h-4 text-[#475569]" strokeWidth={1.75} />
                )}
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={handleTenantPortalClick}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 bg-white text-[#0F172A] hover:bg-slate-50 hover:border-slate-300 text-xs sm:text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1"
              >
                ভাড়াটিয়া লগইন
              </button>
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1"
              >
                {isSigningIn ? 'অপেক্ষা করুন...' : 'অ্যাডমিন লগইন'}
              </button>
            </div>
          )}

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex lg:hidden items-center justify-center min-h-[44px] min-w-[44px] rounded-lg bg-white hover:bg-slate-50 border border-slate-200 transition-colors text-[#0F172A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.75} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden bg-white border-b border-slate-200 overflow-hidden"
          >
            <div className="max-w-6xl mx-auto px-4 py-4 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MOBILE_MENU_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  const IconComponent = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMenuOpen(false);
                      }}
                      className={`min-h-[44px] flex items-center gap-3 p-3 rounded-xl text-left border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                        isActive
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-white hover:bg-slate-50 text-[#0F172A] border-slate-200'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-[#475569]'
                        }`}
                      >
                        <IconComponent className="w-4 h-4" strokeWidth={1.75} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-xs sm:text-sm leading-snug flex items-center gap-1.5">
                          <span>{item.label}</span>
                          {item.requiresAdmin && !isAdmin && (
                            <Lock
                              className={`w-3 h-3 shrink-0 ${isActive ? 'text-white/80' : 'text-slate-400'}`}
                              strokeWidth={2}
                            />
                          )}
                        </p>
                        <p
                          className={`text-xs leading-tight truncate mt-0.5 ${
                            isActive ? 'text-emerald-50' : 'text-[#475569]'
                          }`}
                        >
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {isAdmin && user ? (
                <div className="pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onRequestLogout();
                    }}
                    className="w-full min-h-[44px] bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 py-2.5 px-4 rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.75} />
                    <span>Sign Out ({user.displayName || user.email})</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 sm:hidden border-t border-slate-200 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleTenantPortalClick}
                    className="min-h-[44px] bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 py-2.5 px-3 rounded-xl font-semibold text-xs transition-colors"
                  >
                    ভাড়াটিয়া লগইন
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      onSignIn(e);
                      setIsMenuOpen(false);
                    }}
                    disabled={isSigningIn}
                    className="min-h-[44px] bg-[#059669] hover:bg-[#047857] text-white py-2.5 px-3 rounded-xl font-semibold text-xs transition-colors disabled:opacity-60"
                  >
                    {isSigningIn ? 'অপেক্ষা করুন...' : 'অ্যাডমিন লগইন'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
