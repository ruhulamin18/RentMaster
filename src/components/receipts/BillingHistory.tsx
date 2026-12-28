import React, { useMemo } from 'react';
import { ReceiptRecord, Tenant } from '../../types';
import { formatCurrency, sortReceiptsByFlatAndName } from '../../utils/formatters';

interface BillingHistoryProps {
  isAdmin: boolean;
  isLoadingReceipts: boolean;
  receipts: ReceiptRecord[];
  tenants: Tenant[];
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onViewReceipt: (receipt: ReceiptRecord) => void;
  onEditReceipt: (receipt: ReceiptRecord) => void;
  onRequestDeleteReceipt: (receipt: ReceiptRecord) => void;
}

export const BillingHistory: React.FC<BillingHistoryProps> = ({
  isAdmin,
  isLoadingReceipts,
  receipts,
  tenants,
  onSignIn,
  onViewReceipt,
  onEditReceipt,
  onRequestDeleteReceipt,
}) => {
  const groupedReceipts = useMemo(() => {
    const groups: { [key: string]: ReceiptRecord[] } = {};
    receipts.forEach((rec) => {
      const monthYear = rec.rentMonth;
      if (!groups[monthYear]) groups[monthYear] = [];

      const flatNo =
        rec.flatNo ||
        tenants.find((t) => Number(t.id) === Number(rec.tenantId))?.flatNo ||
        '??';

      groups[monthYear].push({ ...rec, flatNo });
    });
    return Object.entries(groups)
      .map(
        ([monthYear, recs]) =>
          [monthYear, sortReceiptsByFlatAndName(recs)] as [string, ReceiptRecord[]]
      )
      .sort((a, b) => {
        const dateA = new Date(a[0]);
        const dateB = new Date(b[0]);
        if (isNaN(dateA.getTime())) return 1;
        if (isNaN(dateB.getTime())) return -1;
        return dateB.getTime() - dateA.getTime();
      });
  }, [receipts, tenants]);

  return (
    <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 overflow-hidden">
      <div className="p-4 sm:p-8 md:p-10 border-b border-slate-100 flex justify-between items-end bg-slate-50/30">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Billing History</h2>
          <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
            {isAdmin
              ? isLoadingReceipts
                ? 'Synchronizing Cloud Data...'
                : `${receipts.length} total digital records`
              : 'Guest Mode - Local Storage'}
          </p>
        </div>
      </div>

      {!isAdmin ? (
        <div className="p-8 sm:p-20 text-center space-y-6">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-amber-50 text-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-4 sm:mb-6 transform rotate-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 sm:h-8 sm:w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m11 4a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v14z" />
            </svg>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight uppercase text-[10px] tracking-[0.2em]">
            Cloud Sync Required
          </h3>
          <p className="text-slate-500 font-medium max-w-xs mx-auto text-xs sm:text-sm">
            Please sign in with Google to enable permanent cloud archiving and billing analytics.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="bg-indigo-600 text-white px-6 sm:px-8 py-3 sm:py-3.5 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
          >
            Enable Sync
          </button>
        </div>
      ) : isLoadingReceipts && receipts.length === 0 ? (
        <div className="p-12 sm:p-20 text-center space-y-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-slate-400 font-black uppercase tracking-widest text-[9px]">
            Gathering cloud records...
          </p>
        </div>
      ) : receipts.length === 0 ? (
        <div className="p-16 sm:p-24 text-center">
          <p className="font-black text-slate-300 uppercase tracking-[0.4em] text-xs">
            Zero records found
          </p>
        </div>
      ) : (
        <div className="p-3 sm:p-8 md:p-10 space-y-6 sm:space-y-12">
          {groupedReceipts.map(([monthYear, records]) => (
            <div key={monthYear} className="space-y-3 sm:space-y-6">
              <div className="flex items-center gap-3 sm:gap-4">
                <span className="text-[9px] sm:text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] sm:tracking-[0.3em] bg-indigo-50 px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg border border-indigo-100/50">
                  {monthYear}
                </span>
                <div className="h-px flex-1 bg-slate-100"></div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
                {records.map((rec) => {
                  const matchedTenant = tenants.find(
                    (t) => Number(t.id) === Number(rec.tenantId)
                  );
                  const isFormerTenant = matchedTenant?.status === 'moved_out';
                  return (
                  <div
                    key={rec.id}
                    className="group bg-white rounded-2xl border border-slate-100 p-3.5 sm:px-6 sm:py-5 hover:border-indigo-200 transition-all shadow-sm hover:shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-6"
                  >
                    <div className="flex items-center gap-3 sm:gap-5 w-full sm:w-auto justify-between sm:justify-start">
                      <div className="flex items-center gap-3 sm:gap-5">
                        <div className="bg-slate-50 w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all font-black text-xs sm:text-sm border border-slate-100 shrink-0">
                          {rec.flatNo}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">{rec.tenantName}</h4>
                            {isFormerTenant && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold">
                                প্রাক্তন
                              </span>
                            )}
                            {rec.isLatePaid && (Number(rec.remainingDue) || 0) <= 0 && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                                পরিশোধিত (বিলম্বে)
                              </span>
                            )}
                          </div>
                          <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {rec.paymentDate}
                            {rec.isLatePaid && rec.settledInMonth && (
                              <span className="ml-2 text-amber-700 normal-case">
                                ({rec.settledInMonth}-এ পরিশোধিত)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-2 sm:gap-6 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                      <div className="text-left sm:text-right">
                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Total</p>
                        <p className="text-[10px] sm:text-[11px] font-black text-slate-400 tracking-tighter italic">{formatCurrency(rec.totalBill)}</p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Paid</p>
                        <p className="text-[11px] sm:text-xs font-black text-slate-900 tracking-tighter italic">{formatCurrency(rec.paidAmount)}</p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-0.5">Due</p>
                        <p
                          className={`text-[11px] sm:text-xs font-black tracking-tighter italic ${
                            rec.remainingDue > 0
                              ? 'text-rose-500'
                              : rec.remainingDue < 0
                              ? 'text-emerald-500'
                              : 'text-slate-400'
                          }`}
                        >
                          {rec.remainingDue > 0 ? `+${formatCurrency(rec.remainingDue)}` : formatCurrency(rec.remainingDue)}
                        </p>
                      </div>

                      <div className="flex gap-1 shrink-0 ml-auto sm:ml-0">
                        <button
                          onClick={() => onViewReceipt(rec)}
                          className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-600 hover:text-white transition-all"
                          title="View Receipt"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onEditReceipt(rec)}
                          className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-slate-50 text-slate-400 rounded-lg hover:bg-slate-900 hover:text-white transition-all"
                          title="Edit"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onRequestDeleteReceipt(rec)}
                          className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center bg-slate-50 text-slate-400 rounded-lg hover:bg-rose-500 hover:text-white transition-all"
                          title="Delete"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
