import React, { useEffect, useState } from 'react';
import { MapPin, Phone, User } from 'lucide-react';
import { LandlordInfo, Tab } from '../../types';
import { subscribePublicBuildingProfile } from '../../services/publicService';
import { cleanPhoneNumber } from '../../utils/formatters';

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
  const mobile = liveProfile?.mobile || landlord?.mobile || '01712011254';
  const address =
    liveProfile?.address || landlord?.address || 'Ruppur, Shahzadpur, Sirajganj';
  const cleanMobile = cleanPhoneNumber(mobile) || '01712011254';

  const handleLinkClick = (tab: Tab) => {
    if (onNavigate) {
      onNavigate(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="mt-10 sm:mt-14 bg-white border-t border-slate-200 no-print print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Top 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {/* Column 1: Brand Identity */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => handleLinkClick('search')}
              aria-label="হোম পেজে যান"
              className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <img
                src="/image/logo.jpg"
                alt="RentMaster Logo"
                className="h-11 sm:h-12 w-auto object-contain rounded-lg"
              />
            </button>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed max-w-sm">
              আধুনিক ও স্বচ্ছ ভাড়া ব্যবস্থাপনা এবং ডিজিটাল রশিদ সংরক্ষণের নির্ভরযোগ্য মাধ্যম।
            </p>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-3.5">
            <h3 className="text-sm font-bold text-[#0F172A]">দ্রুত লিংক</h3>
            <ul className="space-y-2">
              {QUICK_LINKS.map((link) => (
                <li key={link.tab}>
                  <button
                    type="button"
                    onClick={() => handleLinkClick(link.tab)}
                    className="text-xs sm:text-sm font-medium text-[#475569] hover:text-[#059669] transition-colors text-left py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Live Contact Info */}
          <div className="space-y-3.5">
            <h3 className="text-sm font-bold text-[#0F172A]">যোগাযোগ ও ঠিকানা</h3>
            <div className="space-y-2.5 text-xs sm:text-sm text-[#475569]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-semibold text-[#0F172A]">{ownerName}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <a
                  href={`tel:${cleanMobile}`}
                  className="font-semibold text-[#059669] hover:text-[#047857] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded"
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-[#475569]">
          <p className="text-center sm:text-left">
            &copy; 2026 RentMaster &bull; {houseName}. সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p className="font-medium">
            Developed by{' '}
            <span className="font-bold text-[#059669]">Md. Ruhul Amin</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
