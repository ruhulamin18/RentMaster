import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { CalculationResult, LandlordInfo } from '../../types';
import { subscribePublicBuildingProfile } from '../../services/publicService';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface ReceiptCardProps {
  data: CalculationResult;
  landlord: LandlordInfo;
  flatNo: string;
}

declare global {
  interface Window {
    html2canvas: any;
  }
}

export const ReceiptCard: React.FC<ReceiptCardProps> = ({ data, landlord, flatNo }) => {
  const [liveProfile, setLiveProfile] = useState<Partial<LandlordInfo> | null>(null);
  const memoCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((profile) => {
      setLiveProfile(profile);
    });
    return () => unsubscribe();
  }, []);

  const houseName =
    landlord?.houseName || liveProfile?.houseName || 'Hazi Vila';
  const ownerName =
    landlord?.name || liveProfile?.name || 'Hazi Md. Nazrul Islam';
  const mobile =
    landlord?.mobile || liveProfile?.mobile || '01712011254';

  const handleSaveImage = async () => {
    const element = memoCardRef.current;
    if (!element) return;

    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
      const canvas = await window.html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const link = document.createElement('a');
      link.download = `Rent_Memo_${data.tenantName.replace(/\s+/g, '_')}_${data.rentMonth}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      link.click();
    } catch (error) {
      console.error('Error generating image:', error);
      alert('Failed to generate image.');
    }
  };

  const rows = [
    { label: 'বাড়ি ভাড়া (Basic House Rent)', value: Number(data.houseRent) || 0 },
    { label: 'গ্যাস বিল (Gas Utility Bill)', value: Number(data.gasBill) || 0 },
    { label: 'বিদ্যুৎ বিল (Electricity Bill)', value: Number(data.electricityBill) || 0 },
    { label: 'পানি ও সার্ভিস (Water / Service Bill)', value: Number(data.waterBill) || 0 },
    { label: 'ওয়াইফাই (WiFi / Internet Service)', value: Number(data.wifiBill) || 0 },
    { label: 'ময়লা বিল (Waste Management)', value: Number(data.garbageBill) || 0 },
    { label: 'পূর্বের বকেয়া (Previous Arrears)', value: Number(data.previousDue) || 0 },
  ];

  const isPaidInFull = (Number(data.remainingDue) || 0) <= 0;
  const serialNo = ((data as any).id || Date.now()).toString().slice(-6);
  const formattedDate = formatDate(data.paymentDate);

  return (
    <div className="receipt-container w-full max-w-[440px] mx-auto space-y-4">
      <div
        ref={memoCardRef}
        className="w-full max-w-[440px] bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden relative p-4 sm:p-6"
      >
        {/* Paid Watermark */}
        {data.paidAmount > 0 && (
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 opacity-[0.12] -rotate-12 select-none"
            aria-hidden="true"
          >
            <div className="border-[5px] border-[#059669] rounded-2xl px-7 py-4 flex flex-col items-center">
              <span className="text-5xl sm:text-6xl font-extrabold text-[#059669] uppercase tracking-[0.15em] leading-none">
                PAID
              </span>
            </div>
          </div>
        )}

        {/* Header & Live Building Info */}
        <div className="border-b border-[#E2E8F0] pb-4 mb-4 space-y-3 relative z-20">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/image/logo.jpg"
                alt="RentMaster"
                className="h-9 w-auto object-contain rounded-lg shrink-0"
              />
              <div className="min-w-0">
                <div className="inline-block px-2.5 py-1.5 rounded-md text-xs font-semibold leading-none bg-emerald-50 text-[#059669] border border-emerald-200/70">
                  {houseName}
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl px-2.5 py-1.5 text-right shrink-0">
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                MEMO
              </span>
              <p className="text-xs font-bold text-[#0F172A] tabular-nums leading-tight">
                #{serialNo}
              </p>
              {formattedDate && (
                <p className="text-[10px] font-medium text-[#475569] tabular-nums mt-0.5">
                  {formattedDate}
                </p>
              )}
            </div>
          </div>

          <div className="text-xs text-[#475569] space-y-0.5">
            <p className="break-words">
              বাড়ির মালিক (PROPR):{' '}
              <span className="font-semibold text-[#0F172A]">{ownerName}</span>
            </p>
            <p className="tabular-nums">
              মোবাইল (CONTACT):{' '}
              <span className="font-semibold text-[#0F172A]">{mobile}</span>
            </p>
          </div>
        </div>

        {/* Tenant & Period Info Cards */}
        <div className="grid grid-cols-2 gap-3 mb-4 relative z-20">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-col justify-between gap-2 min-w-0">
            <div>
              <p className="text-[10px] font-semibold text-[#475569] uppercase tracking-wider mb-1">
                ভাড়াটিয়া / TENANT
              </p>
              <p className="text-sm font-bold text-[#0F172A] leading-snug break-words">
                {data.tenantName}
              </p>
            </div>
            <div>
              <div className="inline-block px-2.5 py-1.5 rounded-md bg-emerald-50 border border-emerald-200 text-[#047857] text-[11px] font-bold leading-none tabular-nums">
                FLAT: {flatNo}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-right flex flex-col justify-between gap-2 min-w-0">
            <div>
              <p className="text-[10px] font-semibold text-[#475569] uppercase tracking-wider mb-1">
                বিলের মাস / PERIOD
              </p>
              <p className="text-sm font-bold text-[#0F172A] leading-snug break-words">
                {data.rentMonth}
              </p>
            </div>
            {formattedDate && (
              <p className="text-[11px] font-medium text-[#475569] tabular-nums">
                {formattedDate}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Bill Table */}
        <div className="relative z-20">
          <table className="w-full mb-4">
            <thead>
              <tr className="border-b border-[#E2E8F0]">
                <th className="text-left py-2 text-[11px] font-bold text-[#0F172A]">
                  বিবরণ (DESCRIPTION)
                </th>
                <th className="text-right py-2 text-[11px] font-bold text-[#0F172A]">
                  টাকা (AMT)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2 text-[#475569] font-medium pr-2">{row.label}</td>
                  <td className="py-2 text-right font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {formatCurrency(row.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Section */}
          <div className="border-t border-[#E2E8F0] pt-3 space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm px-1">
              <span className="font-bold text-[#0F172A]">সর্বমোট (Sub Total)</span>
              <span className="font-bold text-[#0F172A] tabular-nums">
                {formatCurrency(Number(data.totalBill) || 0)}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm px-1 text-[#059669]">
              <span className="font-semibold">জমা (Paid) (-)</span>
              <span className="font-bold tabular-nums">
                {formatCurrency(Number(data.paidAmount) || 0)}
              </span>
            </div>

            <div
              className={`rounded-xl overflow-hidden text-white ${
                isPaidInFull ? 'bg-[#059669]' : 'bg-[#0F172A]'
              }`}
            >
              <table className="w-full border-collapse">
                <tbody>
                  <tr>
                    <td className="py-3.5 pl-4 pr-2 text-xs sm:text-sm font-bold align-middle">
                      {isPaidInFull ? 'পরিশোধিত (PAID IN FULL)' : 'বকেয়া (BALANCE DUE)'}
                    </td>
                    <td className="py-3.5 pr-4 pl-2 text-right text-base sm:text-lg font-bold tabular-nums whitespace-nowrap align-middle">
                      {isPaidInFull
                        ? formatCurrency(0)
                        : formatCurrency(Number(data.remainingDue) || 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Memo Footer */}
        <div className="mt-5 pt-3 border-t border-slate-100 text-center space-y-0.5 relative z-20">
          <p className="text-[11px] font-medium text-[#475569]">
            ডিজিটাল মেমো &bull; RentMaster &bull; {houseName}
          </p>
          <p className="text-[10px] font-medium text-slate-400">
            Developed by Md. Ruhul Amin
          </p>
        </div>
      </div>

      {/* Action Button (Outside Capture Area) */}
      <div className="no-print pb-4">
        <button
          type="button"
          onClick={handleSaveImage}
          className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white px-5 py-3 rounded-xl font-semibold text-xs sm:text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
        >
          <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>মেমো ডাউনলোড করুন (SAVE MEMO AS IMAGE)</span>
        </button>
      </div>
    </div>
  );
};
