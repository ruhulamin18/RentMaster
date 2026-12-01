import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { User } from 'firebase/auth';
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
  icon: string;
  requiresAdmin: boolean;
}[] = [
  { id: 'search', label: 'Search Memo (ভাড়া খুঁজুন)', desc: 'Look up rent receipt by Flat No or Name', icon: '🔍', requiresAdmin: false },
  { id: 'calculator', label: 'Billing Desk (Calculator)', desc: 'Generate & preview month memos', icon: '🧮', requiresAdmin: false },
  { id: 'history', label: 'Billing History', desc: 'View, print & delete past memos', icon: '📜', requiresAdmin: true },
  { id: 'tenants', label: 'Tenant Directory', desc: 'Private resident management (Saved in Cloud)', icon: '👥', requiresAdmin: true },
  { id: 'landlord', label: 'Building Profile', desc: 'Configure property & owner info', icon: '👤', requiresAdmin: true },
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

  return (
    <header className="no-print sticky top-0 z-50 w-full">
      <div className="absolute inset-0 bg-white/80 backdrop-blur-xl border-b border-slate-200/60" />
      <div className="relative max-w-6xl mx-auto px-3 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="bg-indigo-600 w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shadow-md shadow-indigo-200 ring-1 ring-white/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6 text-white" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
          </div>
          <div>
            <h1 className="text-base sm:text-xl font-black text-slate-900 tracking-tight leading-none">RentMaster</h1>
            <p className="text-[8px] sm:text-[10px] font-black text-indigo-500 uppercase tracking-widest mt-0.5 truncate max-w-[110px] sm:max-w-none">{landlord.houseName}</p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-slate-100/70 p-1 rounded-2xl border border-slate-200/50">
          {(['search', 'calculator', 'history', 'tenants', 'landlord'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`relative px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap shrink-0 flex items-center gap-1 ${
                activeTab === tab
                  ? 'text-indigo-600'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {activeTab === tab && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-white shadow-sm border border-slate-200/50 rounded-xl"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1">
                {tab === 'search' ? '🔍 Search' :
                 tab === 'calculator' ? 'Calculator' :
                 tab === 'history' ? `History ${!isAdmin ? '🔒' : ''}` :
                 tab === 'tenants' ? `Tenants ${!isAdmin ? '🔒' : ''}` :
                 `Profile ${!isAdmin ? '🔒' : ''}`}
              </span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isAdmin && user ? (
            <div className="flex items-center gap-2 pr-1">
              <div className="hidden md:block text-right">
                <p className="text-[10px] font-black text-slate-900 uppercase tracking-tight leading-none">{user.displayName?.split(' ')[0]}</p>
                <p className="text-[8px] font-bold text-emerald-600 uppercase tracking-widest mt-0.5">Admin</p>
              </div>
              <button onClick={onRequestLogout} className="p-1.5 sm:p-2 hover:bg-slate-100 rounded-xl transition-all group" title="Sign Out">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-slate-200 group-hover:border-indigo-300" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-200 border border-slate-200" />
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="hidden sm:block bg-slate-900 text-white px-3 sm:px-5 py-1.5 sm:py-2.5 rounded-xl font-bold text-[9px] sm:text-[10px] uppercase tracking-wider sm:tracking-widest hover:bg-black transition-all"
            >
              {isSigningIn ? 'Opening Google...' : 'Landlord Sign In'}
            </button>
          )}

          {/* 3-Bar Hamburger Menu Button (Mobile Only) */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="flex md:hidden items-center justify-center p-2 sm:p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-all text-slate-700 focus:outline-none"
            aria-label="Toggle Menu"
          >
            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {isMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* 3-Bar Hamburger Dropdown Drawer (Mobile Only) */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden relative z-40 bg-white/95 backdrop-blur-2xl border-b border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="max-w-6xl mx-auto px-4 py-4 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {MOBILE_MENU_ITEMS.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 p-3.5 rounded-2xl text-left transition-all ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-100'
                      }`}
                    >
                      <span className="text-xl shrink-0 p-2 rounded-xl bg-white/20">{item.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-xs sm:text-sm tracking-tight leading-snug flex items-center gap-1.5">
                          <span>{item.label}</span>
                          {item.requiresAdmin && !isAdmin && (
                            <span className="text-[9px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-black">
                              Admin
                            </span>
                          )}
                        </p>
                        <p className={`text-[10px] font-medium leading-tight truncate ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
                          {item.desc}
                        </p>
                      </div>
                      {isActive && (
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white text-indigo-600 shrink-0">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {isAdmin && user ? (
                <div className="pt-2 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onRequestLogout();
                    }}
                    className="w-full bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 py-3 rounded-xl font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>Sign Out ({user.displayName || user.email})</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2 sm:hidden border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      onSignIn(e);
                      setIsMenuOpen(false);
                    }}
                    disabled={isSigningIn}
                    className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2"
                  >
                    <span>{isSigningIn ? 'Opening Google...' : 'Sign In with Google'}</span>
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
