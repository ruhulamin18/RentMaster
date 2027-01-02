import React, { useEffect, useState } from 'react';
import { MapPin, Phone, User } from 'lucide-react';
import { LandlordInfo, Tab } from '../../types';
import { subscribePublicBuildingProfile } from '../../services/publicService';

interface FooterProps {
  landlord?: LandlordInfo;
  onNavigate?: (tab: Tab) => void;
}

const QUICK_LINKS: { label: string; tab: Tab }[] = [
  { label: 'মেমো খুঁজুন', tab: 'search' },
  { label: 'নোটিশ বোর্ড', tab: 'notices' },
  { label: 'খালি ফ্ল্যাট', tab: 'vacant' },
  { label: 'ভবনের নিয়মাবলি', tab: 'rules' },
  { label: 'যোগাযোগ', tab: 'contact' },
];

export const Footer: React.FC<FooterProps> = ({ landlord, onNavigate }) => {
  const [liveProfile, setLiveProfile] = useState<Partial<LandlordInfo> | null>(null);

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((data) => {
      setLiveProfile(data);
    });
    return () => unsubscribe();
  }, []);

  const houseName = liveProfile?.houseName || landlord?.houseName || 'Hazi Vila';
  const ownerName = liveProfile?.name || landlord?.name || 'Hazi Md. Nazrul Islam';
  const mobile = '01712011254';
  const address =
    liveProfile?.address || landlord?.address || 'Ruppur, Shahzadpur, Sirajganj';

  const handleLinkClick = (tab: Tab) => {
    if (onNavigate) {
      onNavigate(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="mt-10 sm:mt-14 bg-white border-t border-slate-200 no-print print:hidden">
      {/* Mobile Compact Pill Footer (Phone Mode Only) */}
      <div className="md:hidden px-3 py-4">
        <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl px-3 py-2.5 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => handleLinkClick('search')}
            aria-label="হোম পেজে যান"
            className="inline-flex items-center shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <img
              src="/image/logo.png"
              alt="RentMaster Logo"
              className="h-6 w-auto object-contain rounded-md"
            />
          </button>

          <span className="h-6 w-px bg-slate-200 shrink-0" aria-hidden="true" />

          <div className="text-[10.5px] leading-snug text-[#475569] min-w-0">
            <p className="whitespace-nowrap">&copy; 2026 RentMaster</p>
            <p className="font-medium whitespace-nowrap">
              Developed by{' '}
              <a
                href="https://mdruhulamin18.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#059669] hover:text-[#047857] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
              >
                Md. Ruhul Amin
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* Desktop 3-Column Footer */}
      <div className="hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Top Grid: 3 cols on desktop */}
          <div className="grid grid-cols-3 gap-8">
            {/* Column 1: Brand Identity */}
            <div className="col-span-1 space-y-3">
              <button
                type="button"
                onClick={() => handleLinkClick('search')}
                aria-label="হোম পেজে যান"
                className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                <img
                  src="/image/logo.png"
                  alt="RentMaster Logo"
                  className="h-11 sm:h-12 w-auto object-contain rounded-lg"
                />
              </button>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-sm">
                আধুনিক ও স্বচ্ছ ভাড়া ব্যবস্থাপনা এবং ডিজিটাল রশিদ সংরক্ষণের নির্ভরযোগ্য মাধ্যম।
              </p>
            </div>

            {/* Column 2: Quick Links */}
            <div className="col-span-1 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A]">দ্রুত লিংক</h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                {QUICK_LINKS.map((link) => (
                  <li key={link.tab}>
                    <button
                      type="button"
                      onClick={() => handleLinkClick(link.tab)}
                      className="font-medium text-[#475569] hover:text-[#059669] transition-colors text-left py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Live Contact Info */}
            <div className="col-span-1 space-y-3 min-w-0">
              <h3 className="text-sm font-bold text-[#0F172A]">যোগাযোগ ও ঠিকানা</h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-[#475569]">
                <p className="flex items-start gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="break-words min-w-0">{address}</span>
                </p>
                <p className="flex items-start gap-2 min-w-0">
                  <User className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                  <span className="font-semibold text-[#0F172A] break-words min-w-0">{ownerName}</span>
                </p>
                <p className="flex items-center gap-2 min-w-0">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <a
                    href="tel:01712011254"
                    className="font-semibold text-[#059669] hover:text-[#047857] tabular-nums break-all transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
                  >
                    {mobile}
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="bg-[#F8FAFC] border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-row justify-between items-center gap-2 text-xs text-[#475569]">
            <p className="text-left">
              &copy; 2026 RentMaster &bull; {houseName}.
            </p>
            <p className="font-medium">
              Developed by{' '}
              <a
                href="https://mdruhulamin18.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#059669] hover:text-[#047857] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
              >
                Md. Ruhul Amin
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};
