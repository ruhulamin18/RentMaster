import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Eye, Phone, Search, SlidersHorizontal, X } from 'lucide-react';
import { ReceiptRecord, Tenant } from '../types';
import { formatCurrency } from '../utils/formatters';

interface SearchPageProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  landlordSearchFilter: string;
  setLandlordSearchFilter: (f: string) => void;
  searchResults: ReceiptRecord[];
  isSearching: boolean;
  hasSearched: boolean;
  tenants: Tenant[];
  isAdmin: boolean;
  onSearch: (e?: React.FormEvent, customTerm?: string, customLandlordFilter?: string) => void;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onViewReceipt: (rec: ReceiptRecord) => void;
}

export const SearchPage: React.FC<SearchPageProps> = ({
  searchQuery,
  setSearchQuery,
  landlordSearchFilter,
  setLandlordSearchFilter,
  searchResults,
  isSearching,
  hasSearched,
  tenants,
  isAdmin,
  onSearch,
  onSignIn,
  onViewReceipt,
}) => {
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const isInitialMount = useRef(true);
  const skipNextDebounce = useRef(false);

  // Debounced search (300ms) when typing in search or filter inputs
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    if (skipNextDebounce.current) {
      skipNextDebounce.current = false;
      return;
    }

    const trimmedQuery = searchQuery.trim();
    const trimmedFilter = landlordSearchFilter.trim();

    if (!trimmedQuery && !trimmedFilter && !hasSearched) {
      return;
    }

    const timer = window.setTimeout(() => {
      onSearch(undefined, searchQuery, landlordSearchFilter);
    }, 300);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, landlordSearchFilter]);

  const sortedFlats = useMemo(() => {
    const rawFlats = Array.from(
      new Set([
        ...tenants.map((t) => t.flatNo).filter(Boolean),
        '1A',
        '1B',
        '2A',
        '2B',
        '2C',
        '3A',
        '3B',
        '3C',
        '4A',
      ])
    );

    return rawFlats
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .slice(0, 12);
  }, [tenants]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    skipNextDebounce.current = true;
    onSearch(e);
  };

  const handleQuickFlatSelect = (flat: string) => {
    skipNextDebounce.current = true;
    setSearchQuery(flat);
    onSearch(undefined, flat, landlordSearchFilter);
  };

  return (
    <section className="max-w-3xl mx-auto py-12 md:py-20">
      {/* Hero Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-4xl font-bold text-[#0F172A] tracking-tight leading-tight">
          ফ্ল্যাট নম্বর দিয়ে ভাড়ার মেমো খুঁজুন
        </h1>
        <p className="text-sm sm:text-base text-[#475569] mt-2 leading-relaxed">
          ফ্ল্যাট নম্বর, নাম বা মোবাইল নম্বর দিয়ে আপনার মাসিক ভাড়ার ডিজিটাল রশিদ দেখুন ও সংরক্ষণ করুন।
        </p>
      </div>

      {/* Search Bar & Optional Filter */}
      <form onSubmit={handleFormSubmit} className="space-y-3" role="search" aria-label="ভাড়ার মেমো অনুসন্ধান">
        <label htmlFor="tenant-search-input" className="sr-only">
          ফ্ল্যাট নম্বর, নাম বা মোবাইল নম্বর লিখুন
        </label>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center bg-white border border-slate-200 rounded-xl focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/20 transition-all">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              id="tenant-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ফ্ল্যাট নম্বর, নাম বা মোবাইল নম্বর (যেমন: 2A, 017...)"
              className="w-full h-[52px] bg-transparent pl-10 pr-24 text-sm sm:text-base font-medium text-[#0F172A] placeholder:text-slate-400 outline-none rounded-xl"
            />

            <div className="absolute right-1.5 flex items-center gap-1">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#0F172A] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                  aria-label="অনুসন্ধান মুছুন"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFilterPanel((prev) => !prev)}
                aria-expanded={showFilterPanel}
                aria-controls="landlord-filter-panel"
                aria-label="বাড়ির মালিক বা মোবাইল ফিল্টার"
                title="বাড়ির মালিক বা মোবাইল ফিল্টার"
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  showFilterPanel || landlordSearchFilter
                    ? 'bg-emerald-50 border-[#059669]/30 text-[#059669]'
                    : 'border-transparent text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="min-h-[52px] px-6 bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm sm:text-base rounded-xl transition-colors flex items-center justify-center gap-2 shrink-0 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            {isSearching ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>খোঁজা হচ্ছে...</span>
              </>
            ) : (
              <span>মেমো খুঁজুন</span>
            )}
          </button>
        </div>

        {/* Expandable Optional Filter Panel */}
        {showFilterPanel && (
          <div
            id="landlord-filter-panel"
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-2"
          >
            <label
              htmlFor="landlord-filter-input"
              className="block text-xs font-semibold text-[#475569]"
            >
              বাড়ির মালিকের নাম বা মোবাইল নম্বর (ঐচ্ছিক)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="landlord-filter-input"
                type="text"
                value={landlordSearchFilter}
                onChange={(e) => setLandlordSearchFilter(e.target.value)}
                placeholder="যেমন: 01712345678 বা Khan Mansion"
                className="w-full min-h-[44px] bg-[#F8FAFC] border border-slate-200 rounded-lg px-3.5 py-2 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 outline-none focus:border-[#059669] focus:bg-white transition-colors"
              />
              {landlordSearchFilter && (
                <button
                  type="button"
                  onClick={() => setLandlordSearchFilter('')}
                  className="min-h-[44px] px-3 text-xs font-semibold text-[#475569] hover:text-[#0F172A] border border-slate-200 rounded-lg bg-white hover:bg-slate-50 transition-colors shrink-0"
                >
                  রিসেট
                </button>
              )}
            </div>
          </div>
        )}
      </form>

      {/* Sorted Quick Flat Selector */}
      <div className="mt-6">
        <p className="text-xs font-semibold text-[#475569] mb-2.5">দ্রুত ফ্ল্যাট নির্বাচন করুন</p>
        <div className="flex flex-wrap gap-2">
          {sortedFlats.map((flat) => {
            const isSelected = searchQuery.trim().toLowerCase() === flat.toLowerCase();
            return (
              <button
                key={flat}
                type="button"
                onClick={() => handleQuickFlatSelect(flat)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-1 ${
                  isSelected
                    ? 'bg-[#059669] text-white border-[#059669]'
                    : 'bg-white text-[#0F172A] border-slate-200 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {flat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Display */}
      <div className="mt-10">
        {isSearching ? (
          <div className="bg-white border border-slate-200 rounded-xl py-14 px-6 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#059669] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-[#475569]">রশিদ খোঁজা হচ্ছে...</p>
          </div>
        ) : hasSearched && searchResults.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-11 h-11 bg-slate-100 text-[#475569] rounded-xl flex items-center justify-center mx-auto">
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-[#0F172A]">কোন মেমো পাওয়া যায়নি</p>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                সঠিক ফ্ল্যাট নম্বর, নাম বা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন। বাড়ির মালিক মেমো সেভ করলে এখানে দেখা যাবে।
              </p>
            </div>
            {!isAdmin && (
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[44px] inline-flex items-center justify-center bg-[#059669] hover:bg-[#047857] text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
              >
                অ্যাডমিন লগইন করুন
              </button>
            )}
          </div>
        ) : searchResults.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-semibold text-[#475569] tabular-nums">
                পাওয়া গেছে {searchResults.length} টি মেমো
              </p>
            </div>

            <div className="space-y-3">
              {searchResults.map((rec) => (
                <article
                  key={rec.id}
                  className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 sm:p-5 transition-colors space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 bg-slate-100 border border-slate-200 text-[#0F172A] rounded-lg flex items-center justify-center font-bold text-sm tabular-nums shrink-0">
                        {rec.flatNo || 'UNIT'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569] mb-1">
                          <span className="inline-flex items-center gap-1 font-medium truncate max-w-[200px] sm:max-w-none">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                            {rec.landlordInfo?.houseName || 'Building'}
                          </span>
                          {rec.landlordInfo?.mobile && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                              {rec.landlordInfo.mobile}
                            </span>
                          )}
                        </div>
                        <h2 className="text-base font-bold text-[#0F172A] leading-snug truncate">
                          {rec.tenantName}
                        </h2>
                        <div className="flex items-center gap-2 text-xs font-medium text-[#475569] mt-0.5 tabular-nums">
                          <span className="text-[#059669] font-semibold">{rec.rentMonth}</span>
                          <span className="text-slate-300">&bull;</span>
                          <span>{rec.paymentDate}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
                    <div className="flex items-center justify-between sm:justify-start gap-6">
                      <div>
                        <p className="text-[11px] font-medium text-[#475569]">মোট বিল</p>
                        <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                          {formatCurrency(rec.totalBill)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-medium text-[#475569]">অবস্থা</p>
                        <span
                          className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                            rec.remainingDue <= 0
                              ? 'bg-emerald-50 text-[#047857] border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {rec.remainingDue <= 0
                            ? 'পরিশোধিত'
                            : `বাকি: ${formatCurrency(rec.remainingDue)}`}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewReceipt(rec)}
                      className="min-h-[44px] w-full sm:w-auto bg-[#059669] hover:bg-[#047857] text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors flex items-center justify-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.75} />
                      <span>মেমো দেখুন</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
