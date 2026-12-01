import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Calculator,
  History,
  Lock,
  LogOut,
  Menu,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import { LandlordInfo, Tab } from '../../types';

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  landlord: LandlordInfo;
  user: FirebaseUser | null;
  isAdmin: boolean;
  isSigningIn: boolean;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
}

const NAV_ITEMS: {
  id: Tab;
  label: string;
  mobileLabel: string;
  desc: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  requiresAdmin: boolean;
}[] = [
  {
    id: 'search',
    label: 'Search',
    mobileLabel: 'মেমো খুঁজুন (Search)',
    desc: 'ফ্ল্যাট নম্বর বা নাম দিয়ে রশিদ খুঁজুন',
    icon: Search,
    requiresAdmin: false,
  },
  {
    id: 'calculator',
    label: 'Calculator',
    mobileLabel: 'বিলিং ডেস্ক (Calculator)',
    desc: 'মাসিক ভাড়ার মেমো তৈরি ও প্রিভিউ করুন',
    icon: Calculator,
    requiresAdmin: false,
  },
  {
    id: 'history',
    label: 'History',
    mobileLabel: 'বিলিং হিস্ট্রি (History)',
    desc: 'পূর্বের মেমো দেখুন, এডিট ও প্রিন্ট করুন',
    icon: History,
    requiresAdmin: true,
  },
  {
    id: 'tenants',
    label: 'Tenants',
    mobileLabel: 'ভাড়াটিয়া তালিকা (Tenants)',
    desc: 'ভাড়াটিয়াদের তথ্য সংরক্ষণ ও ব্যবস্থাপনা',
    icon: Users,
    requiresAdmin: true,
  },
  {
    id: 'landlord',
    label: 'Profile',
    mobileLabel: 'বিল্ডিং প্রোফাইল (Profile)',
    desc: 'বাড়ির নাম, মালিক ও ডিফল্ট চার্জ সেট করুন',
    icon: User,
    requiresAdmin: true,
  },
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

  const displayName = user?.displayName?.split(' ')[0] || 'Admin';

  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
        {/* Left: Brand & Building Context */}
        <div className="flex items-center min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            aria-label="Home"
            className="flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <img
              src="/image/logo.jpg"
              alt="Logo"
              className="h-12 sm:h-14 w-auto object-contain rounded-lg"
            />
          </button>

          {landlord.houseName && (
            <>
              <span className="hidden sm:block h-4 w-px bg-slate-200 mx-3 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline-block text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-md truncate max-w-[160px]">
                {landlord.houseName}
              </span>
            </>
          )}
        </div>

        {/* Center: Clean Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const locked = item.requiresAdmin && !isAdmin;
            const IconComponent = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <IconComponent className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
                {locked && (
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Unified User Profile Pill / Portal Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && user ? (
            <button
              type="button"
              onClick={onRequestLogout}
              title="Sign Out"
              aria-label={`Sign Out (${displayName})`}
              className="flex items-center gap-2.5 pl-2.5 pr-1.5 py-1 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
            >
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{displayName}</p>
                <p className="text-[11px] font-medium text-emerald-600 leading-tight">Admin</p>
              </div>
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={displayName}
                  className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-100 ring-1 ring-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </button>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={handleTenantPortalClick}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300 text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
              >
                ভাড়াটিয়া লগইন
              </button>
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
              >
                {isSigningIn ? 'অপেক্ষা করুন...' : 'অ্যাডমিন লগইন'}
              </button>
            </div>
          )}

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex md:hidden items-center justify-center min-h-[40px] min-w-[40px] rounded-lg bg-white hover:bg-slate-50 border border-slate-200 transition-colors text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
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
            className="md:hidden bg-white border-b border-slate-200 overflow-hidden shadow-sm"
          >
            <div className="max-w-7xl mx-auto px-4 py-3 space-y-2">
              <div className="grid grid-cols-1 gap-1.5">
                {NAV_ITEMS.map((item) => {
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
                      aria-current={isActive ? 'page' : undefined}
                      className={`min-h-[44px] flex items-center gap-3 p-2.5 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700 font-semibold'
                          : 'bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <IconComponent className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-snug flex items-center gap-1.5">
                          <span>{item.mobileLabel}</span>
                          {item.requiresAdmin && !isAdmin && (
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                          )}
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
                    className="w-full min-h-[44px] bg-white text-rose-700 hover:bg-rose-50 border border-rose-200 py-2 px-3 rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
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
                    className="min-h-[44px] bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 py-2 px-3 rounded-lg font-medium text-xs transition-colors"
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
                    className="min-h-[44px] bg-[#059669] hover:bg-[#047857] text-white py-2 px-3 rounded-lg font-semibold text-xs transition-colors disabled:opacity-60"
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
