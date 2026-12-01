import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Bell,
  Building2,
  Calculator,
  History,
  Home,
  LogOut,
  Menu,
  Phone,
  ScrollText,
  User,
  Users,
  X,
} from 'lucide-react';
import { LandlordInfo, Tab, TenantSession } from '../../types';

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  landlord: LandlordInfo;
  user: FirebaseUser | null;
  isAdmin: boolean;
  isSigningIn: boolean;
  tenantSession?: TenantSession | null;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
}

const NAV_ITEMS: {
  id: Tab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  requiresAdmin: boolean;
}[] = [
  {
    id: 'search',
    label: 'হোম',
    mobileLabel: 'হোম',
    icon: Home,
    requiresAdmin: false,
  },
  {
    id: 'calculator',
    label: 'ক্যালকুলেটর',
    mobileLabel: 'ক্যালকুলেটর (বিলিং ডেস্ক)',
    icon: Calculator,
    requiresAdmin: false,
  },
  {
    id: 'notices',
    label: 'নোটিশ',
    mobileLabel: 'নোটিশ বোর্ড',
    icon: Bell,
    requiresAdmin: false,
  },
  {
    id: 'vacant',
    label: 'খালি ফ্ল্যাট',
    mobileLabel: 'খালি ফ্ল্যাট (টু-লেট)',
    icon: Building2,
    requiresAdmin: false,
  },
  {
    id: 'rules',
    label: 'নিয়মাবলি',
    mobileLabel: 'ভবনের নিয়মাবলি',
    icon: ScrollText,
    requiresAdmin: false,
  },
  {
    id: 'contact',
    label: 'যোগাযোগ',
    mobileLabel: 'যোগাযোগ',
    icon: Phone,
    requiresAdmin: false,
  },
  {
    id: 'history',
    label: 'History',
    mobileLabel: 'বিলিং হিস্ট্রি (History)',
    icon: History,
    requiresAdmin: true,
  },
  {
    id: 'tenants',
    label: 'Tenants',
    mobileLabel: 'ভাড়াটিয়া তালিকা (Tenants)',
    icon: Users,
    requiresAdmin: true,
  },
  {
    id: 'landlord',
    label: 'Profile',
    mobileLabel: 'বিল্ডিং প্রোফাইল (Profile)',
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
  tenantSession,
  onSignIn,
  onRequestLogout,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleTenantPortalClick = () => {
    setActiveTab('tenant-portal');
    setIsMenuOpen(false);
  };

  const displayName = user?.displayName?.split(' ')[0] || 'Admin';
  const isAuthenticatedAdmin = Boolean(isAdmin && user);
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.requiresAdmin || isAuthenticatedAdmin
  );

  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3">
        {/* Left: Logo & Building Context */}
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
              className="h-9 sm:h-10 w-auto object-contain rounded-lg"
            />
          </button>

          {landlord.houseName && (
            <>
              <span className="hidden xl:block h-4 w-px bg-slate-200 mx-3 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline-block text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-md truncate max-w-[140px]">
                {landlord.houseName}
              </span>
            </>
          )}
        </div>

        {/* Center: Clean Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          {visibleNavItems.map((item) => {
            const isActive = activeTab === item.id;
            const IconComponent = item.icon;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-2.5 xl:px-3 py-2 rounded-lg text-xs xl:text-sm font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <IconComponent className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Unified User Profile Pill / Portal Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticatedAdmin && user ? (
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
                className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs xl:text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 ${
                  tenantSession
                    ? 'border-emerald-200 bg-emerald-50 text-[#047857] hover:bg-emerald-100 font-semibold'
                    : 'border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                {tenantSession ? `আমার পোর্টাল (${tenantSession.flatNo})` : 'ভাড়াটিয়া লগইন'}
              </button>
              <button
                type="button"
                onClick={onSignIn}
                disabled={isSigningIn}
                className="min-h-[40px] px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs xl:text-sm font-semibold transition-colors whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1"
              >
                {isSigningIn ? 'অপেক্ষা করুন...' : 'অ্যাডমিন লগইন'}
              </button>
            </div>
          )}

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex lg:hidden items-center justify-center min-h-[40px] min-w-[40px] rounded-lg bg-white hover:bg-slate-50 border border-slate-200 transition-colors text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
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
            className="lg:hidden bg-white border-b border-slate-200 overflow-hidden shadow-sm"
          >
            <div className="max-w-7xl mx-auto px-4 py-3 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {visibleNavItems.map((item) => {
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
                        <p className="text-sm leading-snug">{item.mobileLabel}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {isAuthenticatedAdmin && user ? (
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
                    className={`min-h-[44px] border py-2 px-3 rounded-lg font-medium text-xs transition-colors ${
                      tenantSession
                        ? 'bg-emerald-50 border-emerald-200 text-[#047857] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {tenantSession ? `আমার পোর্টাল (${tenantSession.flatNo})` : 'ভাড়াটিয়া লগইন'}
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
