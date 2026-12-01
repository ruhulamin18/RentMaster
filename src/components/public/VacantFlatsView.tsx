import React, { useEffect, useState } from 'react';
import { Bath, BedDouble, Building2, Layers, Phone } from 'lucide-react';
import { LandlordInfo, VacantFlatItem } from '../../types';
import { fetchVacantFlats, subscribePublicBuildingProfile } from '../../services/publicService';
import { cleanPhoneNumber, formatCurrency } from '../../utils/formatters';

interface VacantFlatsViewProps {
  landlord?: LandlordInfo;
  onGoToContact?: () => void;
}

export const VacantFlatsView: React.FC<VacantFlatsViewProps> = ({
  landlord,
  onGoToContact,
}) => {
  const [flats, setFlats] = useState<VacantFlatItem[]>([]);
  const [liveProfile, setLiveProfile] = useState<Partial<LandlordInfo> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribePublicBuildingProfile((data) => {
      setLiveProfile(data);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      const flatsData = await fetchVacantFlats();
      if (!active) return;
      setFlats(flatsData);
      setIsLoading(false);
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const houseName = liveProfile?.houseName || landlord?.houseName || 'Hazi Vila';
  const rawPhone = cleanPhoneNumber(
    liveProfile?.mobile || landlord?.mobile || '01712011254'
  );
  const telHref = `tel:${rawPhone || '01712011254'}`;

  return (
    <section className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              খালি ফ্ল্যাট (টু-লেট)
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              {houseName}-তে বর্তমানে ভাড়ার জন্য উপলব্ধ ফ্ল্যাটসমূহ
            </p>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl py-14 px-6 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#475569]">খালি ফ্ল্যাটের তথ্য লোড হচ্ছে...</p>
        </div>
      ) : flats.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-[#E2E8F0] text-[#475569] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              বর্তমানে {houseName}-তে কোনো ফ্ল্যাট খালি নেই।
            </h2>
            <p className="text-sm text-[#475569]">
              ভবিষ্যতে ফ্ল্যাট খালি হলে জানতে বাড়ির মালিকের সাথে সরাসরি যোগাযোগ করুন।
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={telHref}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <Phone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>মালিককে কল করুন</span>
            </a>
            {onGoToContact && (
              <button
                type="button"
                onClick={onGoToContact}
                className="min-h-[44px] inline-flex items-center justify-center bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                যোগাযোগের তথ্য দেখুন
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flats.map((flat) => {
            const labelNo = flat.flatNumber || flat.flatNo || 'N/A';
            const rent = Number(flat.rentAmount ?? flat.rent) || 0;

            return (
              <article
                key={flat.id}
                className="bg-white border border-[#E2E8F0] hover:border-slate-300 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block text-xs font-semibold text-[#059669] bg-emerald-50 border border-emerald-200/70 px-2.5 py-0.5 rounded-md tabular-nums">
                        ফ্ল্যাট {labelNo}
                      </span>
                      {flat.floor && (
                        <p className="text-xs font-medium text-[#475569] mt-1.5 flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                          <span>{flat.floor}</span>
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-medium text-[#475569]">মাসিক ভাড়া</p>
                      <p className="text-lg font-bold text-[#0F172A] tabular-nums">
                        {formatCurrency(rent)}
                      </p>
                    </div>
                  </div>

                  {flat.rooms ? (
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A] bg-slate-50 border border-[#E2E8F0] px-2.5 py-1 rounded-lg">
                      <BedDouble className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                      <span>{flat.rooms}</span>
                    </p>
                  ) : (
                    (flat.bedrooms !== undefined || flat.baths !== undefined) && (
                      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#475569] pt-1">
                        {flat.bedrooms !== undefined && (
                          <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-[#E2E8F0] px-2.5 py-1 rounded-lg tabular-nums">
                            <BedDouble className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                            <span>{flat.bedrooms} বেডরুম</span>
                          </span>
                        )}
                        {flat.baths !== undefined && (
                          <span className="inline-flex items-center gap-1.5 bg-slate-50 border border-[#E2E8F0] px-2.5 py-1 rounded-lg tabular-nums">
                            <Bath className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.75} aria-hidden="true" />
                            <span>{flat.baths} বাথরুম</span>
                          </span>
                        )}
                      </div>
                    )
                  )}

                  {flat.details && (
                    <p className="text-sm text-[#475569] leading-relaxed">{flat.details}</p>
                  )}
                </div>

                <a
                  href={telHref}
                  className="min-h-[44px] w-full bg-[#059669] hover:bg-[#047857] text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
                >
                  <Phone className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>কল করুন</span>
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
