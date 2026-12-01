import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  FileText,
  Phone,
  RotateCcw,
  User,
} from 'lucide-react';
import { BillData, CalculationResult, LandlordInfo, Tenant } from '../../types';
import { MONTHS } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { ReceiptCard } from './ReceiptCard';

interface BillingCalculatorProps {
  formData: BillData;
  result: CalculationResult | null;
  editingReceiptId: string | null;
  isSubmitting?: boolean;
  autoFilledFromMonth?: string | null;
  tenants: Tenant[];
  landlord: LandlordInfo;
  onInputChange: (id: keyof BillData, value: string | number) => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent, liveTotalBill: number) => Promise<void> | void;
}

const BILL_FIELDS: {
  id: keyof Pick<
    BillData,
    | 'houseRent'
    | 'gasBill'
    | 'electricityBill'
    | 'waterBill'
    | 'wifiBill'
    | 'garbageBill'
    | 'previousDue'
  >;
  label: string;
}[] = [
  { id: 'houseRent', label: 'ভাড়া (Rent)' },
  { id: 'gasBill', label: 'গ্যাস বিল (Gas)' },
  { id: 'electricityBill', label: 'বিদ্যুৎ বিল (Electric)' },
  { id: 'waterBill', label: 'পানি বিল (Water)' },
  { id: 'wifiBill', label: 'ওয়াইফাই (WiFi)' },
  { id: 'garbageBill', label: 'ময়লা বিল (Garbage)' },
  { id: 'previousDue', label: 'বকেয়া (Arrears)' },
];

const sanitizeNonNegative = (raw: string): number => {
  if (raw === '') return 0;
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, parsed);
};

export const BillingCalculator: React.FC<BillingCalculatorProps> = ({
  formData,
  result,
  editingReceiptId,
  isSubmitting = false,
  autoFilledFromMonth = null,
  tenants,
  landlord,
  onInputChange,
  onReset,
  onSubmit,
}) => {
  const [validationError, setValidationError] = useState<string | null>(null);

  const liveTotalBill = useMemo(() => {
    const rent = Math.max(0, Number(formData.houseRent) || 0);
    const gas = Math.max(0, Number(formData.gasBill) || 0);
    const electricity = Math.max(0, Number(formData.electricityBill) || 0);
    const water = Math.max(0, Number(formData.waterBill) || 0);
    const wifi = Math.max(0, Number(formData.wifiBill) || 0);
    const garbage = Math.max(0, Number(formData.garbageBill) || 0);
    const prevDue = Math.max(0, Number(formData.previousDue) || 0);
    return rent + gas + electricity + water + wifi + garbage + prevDue;
  }, [formData]);

  const paidAmount = Math.max(0, Number(formData.paidAmount) || 0);
  const remainingDue = liveTotalBill - paidAmount;
  const selectedTenant = tenants.find((t) => t.id === Number(formData.tenantId));

  const handleNumberChange = (field: keyof BillData, rawValue: string) => {
    setValidationError(null);
    onInputChange(field, sanitizeNonNegative(rawValue));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tenantId) {
      setValidationError('অনুগ্রহ করে প্রথমে একজন ভাড়াটিয়া নির্বাচন করুন।');
      return;
    }
    if (liveTotalBill <= 0) {
      setValidationError('মোট বিল ০ টাকার বেশি হতে হবে। অনুগ্রহ করে বিলের পরিমাণ লিখুন।');
      return;
    }
    setValidationError(null);
    onSubmit(e, liveTotalBill);
  };

  return (
    <div className="space-y-8">
      <div className="no-print space-y-6">
        {/* Top Header */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              বিলিং ডেস্ক (Billing Desk)
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              ভেরিফায়েড ডিজিটাল ভাড়ার মেমো তৈরি করুন
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setValidationError(null);
              onReset();
            }}
            className="min-h-[44px] self-start sm:self-auto px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 hover:border-slate-300 text-[#0F172A] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <RotateCcw className="w-4 h-4 text-[#475569]" strokeWidth={1.75} aria-hidden="true" />
            <span>রিসেট করুন (Clear)</span>
          </button>
        </div>

        {/* 2-Column SaaS Layout */}
        <form onSubmit={handleFormSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Resident & Charges Card */}
          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-6">
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <User className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
                <span>ভাড়াটিয়া ও বিলের তথ্য</span>
              </h2>

              <div className="space-y-1.5">
                <label htmlFor="calc-tenant" className="text-xs font-semibold text-[#475569] block">
                  ভাড়াটিয়া নির্বাচন করুন *
                </label>
                <select
                  id="calc-tenant"
                  value={formData.tenantId}
                  onChange={(e) => {
                    setValidationError(null);
                    onInputChange('tenantId', e.target.value);
                  }}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 outline-none font-semibold text-sm text-[#0F172A] cursor-pointer transition-colors"
                >
                  <option value="">ভাড়াটিয়া বেছে নিন...</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      [{t.flatNo}] {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Compact Resident Info Strip */}
              {selectedTenant && (
                <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#475569]">ফ্ল্যাট:</span>
                    <span className="font-bold text-[#0F172A] bg-white border border-[#E2E8F0] px-2 py-0.5 rounded-md tabular-nums">
                      {selectedTenant.flatNo}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[#475569] tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                    <span className="font-medium">{selectedTenant.phone || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <span className="font-semibold text-[#475569]">নির্ধারিত ভাড়া:</span>
                    <span className="font-bold text-[#059669]">
                      {formatCurrency(selectedTenant.fixedRent || 0)}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="rentMonth" className="text-xs font-semibold text-[#475569] block">
                    বিলের মাস
                  </label>
                  <select
                    id="rentMonth"
                    value={formData.rentMonth}
                    onChange={(e) => onInputChange('rentMonth', e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 outline-none font-semibold text-sm text-[#0F172A] cursor-pointer transition-colors"
                  >
                    {MONTHS.map((m) => {
                      const opt = `${m} ${new Date().getFullYear()}`;
                      return (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="paymentDate" className="text-xs font-semibold text-[#475569] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} aria-hidden="true" />
                    <span>পরিশোধের তারিখ</span>
                  </label>
                  <input
                    id="paymentDate"
                    type="date"
                    value={formData.paymentDate}
                    onChange={(e) => onInputChange('paymentDate', e.target.value)}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 outline-none font-semibold text-sm text-[#0F172A] tabular-nums transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-[#E2E8F0] pt-5 space-y-4">
              <h3 className="text-sm font-bold text-[#0F172A]">বিলের বিবরণ (Bill Breakdown)</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {BILL_FIELDS.map((field) => {
                  const rawVal = Number(formData[field.id]) || 0;
                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label htmlFor={field.id} className="text-xs font-semibold text-[#475569] block">
                        {field.label}
                      </label>
                      <div className="relative flex items-center">
                        <span
                          className="absolute left-3.5 text-sm font-bold text-[#475569] pointer-events-none select-none"
                          aria-hidden="true"
                        >
                          ৳
                        </span>
                        <input
                          id={field.id}
                          type="number"
                          min={0}
                          step="any"
                          value={rawVal === 0 ? '' : rawVal}
                          placeholder="0"
                          onChange={(e) => handleNumberChange(field.id, e.target.value)}
                          onWheel={(e) => e.currentTarget.blur()}
                          onKeyDown={(e) => {
                            if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                              e.preventDefault();
                            }
                          }}
                          className="w-full min-h-[44px] pl-8 pr-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 outline-none font-bold text-sm text-[#0F172A] tabular-nums placeholder:text-slate-400 transition-colors"
                        />
                      </div>
                      {field.id === 'previousDue' && autoFilledFromMonth && rawVal > 0 && (
                        <p className="text-[11px] font-medium text-amber-700 mt-1">
                          আগের মাস ({autoFilledFromMonth}) থেকে বকেয়া যুক্ত হয়েছে
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Live Settlement Summary Card (Sticky) */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E2E8F0] border-t-4 border-t-[#059669] rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F172A]">হিসাবের সারাংশ</h2>
              <span className="text-xs font-medium text-[#475569]">{formData.rentMonth}</span>
            </div>

            {/* Itemized Summary */}
            <div className="space-y-2 text-xs sm:text-sm border-b border-[#E2E8F0] pb-4">
              {BILL_FIELDS.map((field) => {
                const amount = Math.max(0, Number(formData[field.id]) || 0);
                return (
                  <div key={field.id} className="flex items-center justify-between text-[#475569]">
                    <span>{field.label}</span>
                    <span className="font-semibold text-[#0F172A] tabular-nums">
                      {formatCurrency(amount)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Total Bill */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0F172A]">মোট বিল (Total Bill)</span>
              <span className="text-2xl font-bold text-[#0F172A] tabular-nums">
                {formatCurrency(liveTotalBill)}
              </span>
            </div>

            {/* Received Payment Input + Full Paid Pill */}
            <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="paidAmount" className="text-xs font-semibold text-[#0F172A]">
                  জমা / পরিশোধিত টাকা
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setValidationError(null);
                    onInputChange('paidAmount', liveTotalBill);
                  }}
                  disabled={liveTotalBill <= 0}
                  className="min-h-[32px] px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-[11px] font-semibold transition-colors disabled:opacity-50"
                >
                  সম্পূর্ণ পরিশোধ (Full Paid)
                </button>
              </div>
              <div className="relative flex items-center">
                <span
                  className="absolute left-3.5 text-sm font-bold text-[#059669] pointer-events-none select-none"
                  aria-hidden="true"
                >
                  ৳
                </span>
                <input
                  id="paidAmount"
                  type="number"
                  min={0}
                  step="any"
                  value={paidAmount === 0 ? '' : paidAmount}
                  placeholder="0"
                  onChange={(e) => handleNumberChange('paidAmount', e.target.value)}
                  onWheel={(e) => e.currentTarget.blur()}
                  onKeyDown={(e) => {
                    if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                      e.preventDefault();
                    }
                  }}
                  className="w-full min-h-[46px] pl-8 pr-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/20 outline-none font-bold text-base text-[#0F172A] tabular-nums placeholder:text-slate-400 transition-colors"
                />
              </div>
            </div>

            {/* Live Due Balance Badge */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-[#475569]">বকেয়া (Due Balance)</span>
              {remainingDue > 0 ? (
                <span className="inline-flex items-center px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-bold tabular-nums">
                  বকেয়া: {formatCurrency(remainingDue)}
                </span>
              ) : remainingDue < 0 ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#047857] text-xs sm:text-sm font-bold tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  অগ্রিম: {formatCurrency(Math.abs(remainingDue))}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[#047857] text-xs sm:text-sm font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                  পরিশোধিত / Paid
                </span>
              )}
            </div>

            {/* Inline Validation Warning */}
            {validationError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={2} />
                <span>{validationError}</span>
              </div>
            )}

            {/* Primary Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[48px] w-full bg-[#059669] hover:bg-[#047857] text-white font-semibold py-3 px-5 rounded-xl transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              {isSubmitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>মেমো তৈরি হচ্ছে...</span>
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {editingReceiptId
                      ? 'মেমো আপডেট করুন (Update Record)'
                      : 'মেমো তৈরি করুন (Generate Memo)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results Preview */}
      {result && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="pb-12 sm:pb-16"
          id="receipt-section"
        >
          <div className="text-center mb-6 no-print flex flex-col items-center gap-2">
            <div className="h-1 w-12 bg-emerald-200 rounded-full" />
            <h3 className="text-xs font-semibold text-[#475569] uppercase tracking-widest">
              Verified Memo Preview
            </h3>
          </div>
          <ReceiptCard
            data={result}
            landlord={landlord}
            flatNo={result.flatNo || selectedTenant?.flatNo || 'UNIT'}
          />
        </motion.div>
      )}
    </div>
  );
};
