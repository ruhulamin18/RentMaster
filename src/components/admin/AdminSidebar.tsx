import React, { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Bell,
  Building2,
  Calculator,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { LandlordInfo, Tab } from '../../types';
import { toBengaliDigits } from '../../utils/formatters';

interface AdminSidebarProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  landlord: LandlordInfo;
  user: FirebaseUser;
  pendingRequestCount: number;
  pendingComplaintCount: number;
  onRequestLogout: () => void;
}

const ADMIN_NAV_ITEMS: {
  id: Tab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { id: 'admin-dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { id: 'calculator', label: 'বিল তৈরি ও আপডেট', icon: Calculator },
  { id: 'history', label: 'রশিদসমূহ', icon: History },
  { id: 'tenants', label: 'ভাড়াটিয়া', icon: Users },
  { id: 'admin-vacant', label: 'খালি ফ্ল্যাট ম্যানেজমেন্ট', icon: Building2 },
  { id: 'admin-notices-complaints', label: 'নোটিশ ও অভিযোগ', icon: Bell },
  { id: 'landlord', label: 'সেটিংস', icon: Settings },
];

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  setActiveTab,
  landlord,
  user,
  pendingRequestCount,
  pendingComplaintCount,
  onRequestLogout,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const displayName = user.displayName || 'Admin';

  const handleSelect = (tab: Tab) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const renderNavLinks = () => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin navigation">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        const badgeCount =
          item.id === 'tenants'
            ? pendingRequestCount
            : item.id === 'admin-notices-complaints'
            ? pendingComplaintCount
            : 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`navigation-link w-full min-h-[42px] px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
              isActive
                ? 'navigation-active bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.85} />
              <span className="truncate">{item.label}</span>
            </span>
            {badgeCount > 0 && (
              <span className="px-1.5 min-w-[20px] h-[20px] rounded-full bg-rose-500 text-white text-[11px] font-bold inline-flex items-center justify-center tabular-nums shrink-0">
                {toBengaliDigits(badgeCount)}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleSelect('admin-dashboard')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <img
              src="/image/logo.png"
              alt="RentMaster"
              className="h-8 w-auto object-contain rounded-lg shrink-0"
            />
            <div className="text-left min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {landlord.houseName || 'RentMaster'}
              </p>
              <p className="text-[11px] font-semibold text-emerald-600">অ্যাডমিন প্যানেল</p>
            </div>
          </button>
        </div>

        {renderNavLinks()}

        <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold shrink-0">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900 truncate">{displayName}</p>
              <p className="text-[11px] text-emerald-600 font-medium">Admin</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestLogout}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            <span>লগআউট</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar + Drawer */}
      <header className="no-print lg:hidden sticky top-0 z-40 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect('admin-dashboard')}
          className="flex items-center gap-2.5 min-w-0"
        >
          <img
            src="/image/logo.png"
            alt="RentMaster"
            className="h-8 w-auto object-contain rounded-lg shrink-0"
          />
          <div className="text-left min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              {landlord.houseName || 'RentMaster'}
            </p>
            <p className="text-[11px] font-semibold text-emerald-600">অ্যাডমিন</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRequestLogout}
            aria-label="লগআউট"
            className="min-h-[40px] px-2.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="মেনু"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 bg-white text-slate-700 flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] flex">
          <div
            className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-[1000] w-72 max-w-[82vw] bg-white h-full shadow-xl flex flex-col">
            <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">অ্যাডমিন মেনু</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks()}
          </div>
        </div>
      )}
    </>
  );
};
