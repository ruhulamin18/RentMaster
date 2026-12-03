import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Bell,
  Building2,
  Calculator,
  ChevronDown,
  History,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Phone,
  Receipt,
  ScrollText,
  Settings,
  User,
  Users,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { LandlordInfo, Tab, TenantSession } from '../../types';
import { getDriveImagePreviewUrl } from '../../services/driveService';
import { toBengaliDigits } from '../../utils/formatters';

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  landlord: LandlordInfo;
  user: FirebaseUser | null;
  isAdmin: boolean;
  isSigningIn: boolean;
  tenantSession?: TenantSession | null;
  pendingRequestCount?: number;
  pendingComplaintCount?: number;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onRequestLogout: () => void;
  onTenantLogout?: () => void;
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
    label: 'ভাড়া ক্যালকুলেটর',
    mobileLabel: 'ভাড়া ক্যালকুলেটর',
    icon: Calculator,
    requiresAdmin: false,
  },
  {
    id: 'vacant',
    label: 'খালি ফ্ল্যাট',
    mobileLabel: 'খালি ফ্ল্যাট',
    icon: Building2,
    requiresAdmin: false,
  },
  {
    id: 'notices',
    label: 'নোটিশ',
    mobileLabel: 'নোটিশ',
    icon: Bell,
    requiresAdmin: false,
  },
  {
    id: 'rules',
    label: 'নিয়মাবলি',
    mobileLabel: 'নিয়মাবলি',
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
];

const ADMIN_NAV_ITEMS: {
  id: Tab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'admin-dashboard', label: 'ড্যাশবোর্ড', mobileLabel: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'calculator', label: 'বিল তৈরি ও আপডেট', mobileLabel: 'বিল তৈরি ও আপডেট', icon: Calculator },
  { id: 'history', label: 'রশিদসমূহ', mobileLabel: 'রশিদসমূহ', icon: History },
  { id: 'tenants', label: 'ভাড়াটিয়া', mobileLabel: 'ভাড়াটিয়া', icon: Users },
  { id: 'landlord', label: 'সেটিংস', mobileLabel: 'সেটিংস', icon: Settings },
];

const TENANT_PERSONAL_ITEMS: {
  id: Tab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'tenant-portal', label: 'আমার বিল', icon: Wallet },
  { id: 'tenant-receipts', label: 'রশিদসমূহ', icon: Receipt },
  { id: 'tenant-complaints', label: 'অভিযোগ / মেরামত', icon: Wrench },
  { id: 'tenant-profile', label: 'প্রোফাইল', icon: User },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  landlord,
  user,
  isAdmin,
  isSigningIn,
  tenantSession,
  pendingRequestCount = 0,
  pendingComplaintCount = 0,
  onSignIn,
  onRequestLogout,
  onTenantLogout,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isTenantMenuOpen, setIsTenantMenuOpen] = useState(false);
  const [isLoginMenuOpen, setIsLoginMenuOpen] = useState(false);
  const [tenantPhotoError, setTenantPhotoError] = useState(false);
  const tenantMenuRef = useRef<HTMLDivElement>(null);
  const loginMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTenantPhotoError(false);
  }, [tenantSession?.photoUrl]);

  useEffect(() => {
    if (!isTenantMenuOpen && !isLoginMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (tenantMenuRef.current && !tenantMenuRef.current.contains(event.target as Node)) {
        setIsTenantMenuOpen(false);
      }
      if (loginMenuRef.current && !loginMenuRef.current.contains(event.target as Node)) {
        setIsLoginMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTenantMenuOpen(false);
        setIsLoginMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isTenantMenuOpen, isLoginMenuOpen]);

  const handleTenantTabClick = (tab: Tab = 'tenant-portal') => {
    setActiveTab(tab);
    setIsMenuOpen(false);
    setIsTenantMenuOpen(false);
    setIsLoginMenuOpen(false);
  };

  const tenantInitials = (tenantSession?.tenantName || 'T')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'T';

  const displayName = user?.displayName?.split(' ')[0] || 'Admin';
  const isAuthenticatedAdmin = Boolean(isAdmin && user);
  const visibleNavItems = isAuthenticatedAdmin ? ADMIN_NAV_ITEMS : NAV_ITEMS;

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
                {item.id === 'tenants' && pendingRequestCount > 0 && (
                  <span
                    className="ml-0.5 px-1.5 min-w-[18px] h-[18px] rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none"
                    title={`${toBengaliDigits(pendingRequestCount)} টি অপেক্ষমাণ রিকোয়েস্ট`}
                  >
                    {toBengaliDigits(pendingRequestCount)}
                  </span>
                )}
                {item.id === 'landlord' && pendingComplaintCount > 0 && (
                  <span
                    className="ml-0.5 px-1.5 min-w-[18px] h-[18px] rounded-full bg-amber-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums leading-none"
                    title={`${toBengaliDigits(pendingComplaintCount)} টি অমীমাংসিত অভিযোগ`}
                  >
                    {toBengaliDigits(pendingComplaintCount)}
                  </span>
                )}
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
              {tenantSession ? (
                <div className="relative" ref={tenantMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsTenantMenuOpen((prev) => !prev)}
                    aria-expanded={isTenantMenuOpen}
                    aria-haspopup="menu"
                    title={`${tenantSession.tenantName} • ফ্ল্যাট ${tenantSession.flatNo}`}
                    className={`flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 ${
                      activeTab === 'tenant-portal' || isTenantMenuOpen
                        ? 'border-emerald-300 bg-emerald-50/80 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-emerald-200 hover:bg-emerald-50/40'
                    }`}
                  >
                    <div className="relative shrink-0">
                      {tenantSession.photoUrl && !tenantPhotoError ? (
                        <img
                          src={getDriveImagePreviewUrl(tenantSession.photoUrl)}
                          alt={tenantSession.tenantName}
                          onError={() => setTenantPhotoError(true)}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-emerald-200"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 ring-1 ring-emerald-200 flex items-center justify-center text-xs font-bold text-emerald-800">
                          {tenantInitials}
                        </div>
                      )}
                      <span
                        className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-xs font-bold text-emerald-800 whitespace-nowrap tabular-nums">
                      ফ্ল্যাট {tenantSession.flatNo}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                        isTenantMenuOpen ? 'rotate-180 text-emerald-600' : ''
                      }`}
                      strokeWidth={2}
                    />
                  </button>

                  <AnimatePresence>
                    {isTenantMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        role="menu"
                        className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-lg py-1.5 z-50"
                      >
                        <div className="px-3.5 py-2 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {tenantSession.tenantName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            ফ্ল্যাট {tenantSession.flatNo} &bull; {tenantSession.mobile}
                          </p>
                        </div>

                        <div className="p-1">
                          {TENANT_PERSONAL_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeTab === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="menuitem"
                                onClick={() => handleTenantTabClick(item.id)}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors text-left ${
                                  isActive
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                                }`}
                              >
                                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                                <span>{item.label}</span>
                              </button>
                            );
                          })}

                          <div className="my-1 border-t border-slate-100" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setIsTenantMenuOpen(false);
                              onTenantLogout?.();
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors text-left"
                          >
                            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                            <span>লগআউট</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="relative" ref={loginMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsLoginMenuOpen((prev) => !prev)}
                    aria-expanded={isLoginMenuOpen}
                    aria-haspopup="menu"
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs xl:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                    <span>লগইন</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isLoginMenuOpen ? 'rotate-180' : ''
                      }`}
                      strokeWidth={2}
                    />
                  </button>

                  <AnimatePresence>
                    {isLoginMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.15 }}
                        role="menu"
                        className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-slate-200 shadow-lg p-1.5 z-50 space-y-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => handleTenantTabClick('tenant-portal')}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-left cursor-pointer"
                        >
                          <Building2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                          <span>ভাড়াটিয়া লগইন</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isSigningIn}
                          onClick={(e) => {
                            setIsLoginMenuOpen(false);
                            onSignIn(e);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-left disabled:opacity-60 cursor-pointer"
                        >
                          <User className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
                          <span>{isSigningIn ? 'অপেক্ষা করুন...' : 'অ্যাডমিন লগইন'}</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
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
                      <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                        <p className="text-sm leading-snug whitespace-nowrap">{item.mobileLabel}</p>
                        {item.id === 'tenants' && pendingRequestCount > 0 && (
                          <span className="px-1.5 min-w-[20px] h-[20px] rounded-full bg-rose-500 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums">
                            {toBengaliDigits(pendingRequestCount)}
                          </span>
                        )}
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
              ) : tenantSession ? (
                <div className="pt-2 sm:hidden border-t border-slate-200 space-y-2">
                  <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/80">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {tenantSession.photoUrl && !tenantPhotoError ? (
                        <img
                          src={getDriveImagePreviewUrl(tenantSession.photoUrl)}
                          alt={tenantSession.tenantName}
                          onError={() => setTenantPhotoError(true)}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover ring-1 ring-emerald-200 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-100 ring-1 ring-emerald-200 flex items-center justify-center text-xs font-bold text-emerald-800 shrink-0">
                          {tenantInitials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {tenantSession.tenantName}
                        </p>
                        <p className="text-[11px] font-medium text-emerald-700">
                          ফ্ল্যাট {tenantSession.flatNo}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TENANT_PERSONAL_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleTenantTabClick(item.id)}
                          className={`min-h-[42px] px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                            isActive
                              ? 'bg-emerald-50 border-emerald-200 text-[#047857]'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0 text-emerald-600" strokeWidth={1.75} />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      onTenantLogout?.();
                    }}
                    className="w-full min-h-[42px] bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 py-2 px-3 rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>লগআউট</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 sm:hidden border-t border-slate-200 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTenantTabClick('tenant-portal')}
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
