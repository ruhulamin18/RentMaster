import React from 'react';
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
  return (
    <div className="bg-white rounded-2xl sm:rounded-[2.5rem] p-4 sm:p-8 md:p-10 border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6 sm:space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-indigo-600 mb-2">
          <span>🔍 Tenant Memo Search / ভাড়ার রশিদ অনুসন্ধান</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          ফ্ল্যাট নম্বর দিয়ে ভাড়ার মেমো খুঁজুন
        </h2>
        <p className="text-slate-500 font-medium text-xs sm:text-sm mt-1">
          আপনার ফ্ল্যাট নম্বর (যেমন: 2A, 1B, 3C) অথবা আপনার নাম দিয়ে সহজেই সব মাসের পরিশোধিত ভাড়ার ক্যাশ মেমো ও রশিদ দেখুন ও প্রিন্ট করুন।
        </p>
      </div>

      {/* Search Form */}
      <form onSubmit={(e) => onSearch(e)} className="space-y-4">
        <div className="space-y-1">
          <label className="text-[11px] font-black uppercase tracking-wider text-slate-700 block ml-1">
            আপনার ফ্ল্যাট নম্বর, নাম বা ফোন নম্বর লিখুন{' '}
            <span className="text-indigo-600 font-bold">(যেমন: 2A, 1B, 017...)</span>
          </label>
          <div className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ফ্ল্যাট নম্বর বা ভাড়াটিয়ার নাম (e.g. 2A, 1B, Jamal, 01712...)"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-2xl pl-11 pr-32 py-3.5 text-sm sm:text-base font-bold text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-600 focus:bg-white transition-all shadow-inner"
            />
            <svg className="w-5 h-5 text-indigo-500 absolute left-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <button
              type="submit"
              disabled={isSearching}
              className="hidden sm:flex absolute right-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md shadow-indigo-200 items-center gap-2"
            >
              {isSearching ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span>মেমো খুঁজুন</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Optional Landlord filter */}
        <div className="pt-1">
          <details className="group">
            <summary className="text-[11px] font-bold text-slate-500 hover:text-indigo-600 cursor-pointer inline-flex items-center gap-1 select-none">
              <span>⚙️ বাড়ির মালিক বা মোবাইল ফিল্টার (ঐচ্ছিক)</span>
              <span className="text-[9px] group-open:rotate-180 transition-transform">▼</span>
            </summary>
            <div className="mt-2 pt-1">
              <input
                type="text"
                value={landlordSearchFilter}
                onChange={(e) => setLandlordSearchFilter(e.target.value)}
                placeholder="মালিকের মোবাইল বা বাসার নাম (যেমন: 01712345678, Khan Mansion)..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-600"
              />
            </div>
          </details>
        </div>

        {/* Mobile Search Button */}
        <button
          type="submit"
          disabled={isSearching}
          className="sm:hidden w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-3 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md shadow-indigo-200 flex items-center justify-center gap-2"
        >
          {isSearching ? (
            <>
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              <span>মেমো খোঁজা হচ্ছে...</span>
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>ভাড়ার মেমো খুঁজুন</span>
            </>
          )}
        </button>

        {/* Security & Instruction Banner */}
        <div className="flex items-center gap-2.5 bg-indigo-50/80 p-3.5 rounded-2xl border border-indigo-200/60 text-indigo-950">
          <span className="text-lg shrink-0">💡</span>
          <p className="text-xs font-semibold leading-relaxed">
            <strong>টিপস:</strong> আপনার ফ্ল্যাট নম্বর (যেমন <strong>2A</strong>, <strong>3B</strong>, <strong>1B</strong>) লিখে সার্চ করলে আপনার সব মাসের পরিশোধিত ভাড়ার ক্যাশ মেমো একসাথে পেয়ে যাবেন।
          </p>
        </div>

        {/* Flat Quick Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            দ্রুত খুঁজুন (Quick Flat):
          </span>
          {Array.from(new Set([...tenants.map((t) => t.flatNo).filter(Boolean), '1A', '1B', '2A', '2B', '3A', '3B', '4A']))
            .slice(0, 10)
            .map((flat) => (
              <button
                key={flat}
                type="button"
                onClick={() => {
                  setSearchQuery(flat);
                  onSearch(undefined, flat, landlordSearchFilter);
                }}
                className="px-3 py-1 bg-slate-100 hover:bg-indigo-600 hover:text-white border border-slate-200/80 rounded-lg text-xs font-extrabold text-slate-700 transition-all"
              >
                Flat {flat}
              </button>
            ))}
        </div>
      </form>

      {/* Results Display */}
      {isSearching ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">
            Searching verified receipts in Firebase...
          </p>
        </div>
      ) : hasSearched && searchResults.length === 0 ? (
        <div className="bg-slate-50 rounded-2xl p-6 sm:p-8 text-center border border-slate-200/80 space-y-3">
          <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-2xl flex items-center justify-center mx-auto text-xl">
            🔍
          </div>
          <div>
            <p className="text-base font-black text-slate-800">কোন মেমো পাওয়া যায়নি / No Receipts Found</p>
            <p className="text-xs text-slate-500 font-medium max-w-md mx-auto mt-1">
              বাড়ির মালিককে (Admin) প্রথমে Google Sign In করে Calculator থেকে ভাড়া ক্যালকুলেট ও Save করতে হবে। তবেই ভাড়াটিয়া এখানে সার্চ করে রশিদ পেয়ে যাবে।
            </p>
          </div>
          {!isAdmin && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-2.5 rounded-xl text-xs uppercase tracking-widest shadow-md shadow-indigo-100 transition-all"
            >
              Landlord Sign In (মেমো সেভ করতে লগইন করুন)
            </button>
          )}
        </div>
      ) : searchResults.length > 0 ? (
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <p className="text-xs font-black uppercase tracking-wider text-slate-500">
              Found {searchResults.length} Verified Receipt{searchResults.length > 1 ? 's' : ''}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {searchResults.map((rec) => (
              <div
                key={rec.id}
                className="bg-slate-50 hover:bg-white border border-slate-200/80 rounded-2xl p-3.5 sm:p-5 transition-all shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 sm:w-12 sm:h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center font-black text-xs sm:text-sm shrink-0 shadow-md shadow-indigo-100">
                      {rec.flatNo || 'UNIT'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-slate-200/80 text-slate-700 px-2 py-0.5 rounded-md truncate max-w-[180px] sm:max-w-none">
                          🏠 {rec.landlordInfo?.houseName || 'Building'}
                        </span>
                        {rec.landlordInfo?.mobile && (
                          <span className="text-[9px] sm:text-[10px] font-bold text-slate-500">
                            📱 {rec.landlordInfo.mobile}
                          </span>
                        )}
                      </div>
                      <h4 className="text-sm sm:text-base font-black text-slate-900 leading-snug truncate">
                        {rec.tenantName}
                      </h4>
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 mt-0.5">
                        <span>{rec.rentMonth}</span>
                        <span className="text-slate-300">&bull;</span>
                        <span className="text-[10px] text-slate-400 font-medium">{rec.paymentDate}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-200/60">
                  <div className="flex items-center justify-between sm:justify-start gap-4 bg-white sm:bg-transparent p-2 sm:p-0 rounded-xl border sm:border-0 border-slate-100">
                    <div>
                      <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Total Bill</p>
                      <p className="text-xs sm:text-sm font-black text-slate-900">{formatCurrency(rec.totalBill)}</p>
                    </div>

                    <div>
                      <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Status</p>
                      <span
                        className={`inline-block px-2 sm:px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                          rec.remainingDue <= 0
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {rec.remainingDue <= 0 ? 'Paid' : `Due: ${formatCurrency(rec.remainingDue)}`}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onViewReceipt(rec)}
                    className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <span>View Memo</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-indigo-50/50 rounded-2xl p-6 border border-indigo-100 text-center space-y-2">
          <p className="text-xs font-bold text-indigo-900">💡 Quick Guide for Building Residents</p>
          <p className="text-xs text-indigo-600/80 max-w-md mx-auto">
            Type your flat number (e.g. 2A, 3B, 5C) or tenant name in the search box above to search and print your rent memo.
          </p>
        </div>
      )}
    </div>
  );
};
