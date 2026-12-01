import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BillData, CalculationResult, LandlordInfo, Tenant } from '../../types';
import { MONTHS } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import { InputGroup } from '../common/InputGroup';
import { ReceiptCard } from './ReceiptCard';

interface BillingCalculatorProps {
  formData: BillData;
  result: CalculationResult | null;
  editingReceiptId: string | null;
  tenants: Tenant[];
  landlord: LandlordInfo;
  onInputChange: (id: keyof BillData, value: string | number) => void;
  onReset: () => void;
  onSubmit: (e: React.FormEvent, liveTotalBill: number) => void;
}

export const BillingCalculator: React.FC<BillingCalculatorProps> = ({
  formData,
  result,
  editingReceiptId,
  tenants,
  landlord,
  onInputChange,
  onReset,
  onSubmit,
}) => {
  const liveTotalBill = useMemo(() => {
    const rent = Number(formData.houseRent) || 0;
    const gas = Number(formData.gasBill) || 0;
    const electricity = Number(formData.electricityBill) || 0;
    const water = Number(formData.waterBill) || 0;
    const wifi = Number(formData.wifiBill) || 0;
    const garbage = Number(formData.garbageBill) || 0;
    const prevDue = Number(formData.previousDue) || 0;
    return rent + gas + electricity + water + wifi + garbage + prevDue;
  }, [formData]);

  const selectedTenant = tenants.find((t) => t.id === Number(formData.tenantId));

  return (
    <div className="space-y-6 sm:space-y-12">
      <div className="bg-white rounded-2xl sm:rounded-[2.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 overflow-hidden no-print">
        <form onSubmit={(e) => onSubmit(e, liveTotalBill)} className="p-4 sm:p-8 md:p-12">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-12 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Billing Desk</h2>
              <p className="text-[9px] sm:text-[10px] font-black text-indigo-500 uppercase tracking-[0.2em] mt-0.5">
                Generate Verified Paper Memo
              </p>
            </div>
            <button
              type="button"
              onClick={onReset}
              className="group bg-slate-50 text-slate-400 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl font-black text-[8px] sm:text-[9px] uppercase tracking-widest transition-all hover:bg-rose-50 hover:text-rose-500 flex items-center gap-2"
            >
              Clear Desk
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12">
            {/* General Info */}
            <div className="space-y-6 sm:space-y-8">
              <div className="bg-slate-50/50 p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] border border-slate-100 space-y-4 sm:space-y-6">
                <h3 className="text-xs sm:text-sm font-black text-slate-400 uppercase tracking-widest ml-1">
                  Resident Profile
                </h3>

                <div className="space-y-1.5">
                  <label className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                    Select Occupant
                  </label>
                  <div className="relative">
                    <select
                      className="w-full px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl border-2 border-white focus:border-indigo-600 outline-none transition-all appearance-none bg-white font-bold text-slate-900 tracking-tight cursor-pointer shadow-sm text-sm"
                      value={formData.tenantId}
                      onChange={(e) => onInputChange('tenantId', e.target.value)}
                      required
                    >
                      <option value="">Choose resident...</option>
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          [{t.flatNo}] {t.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-4 sm:right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300 group-focus-within:text-indigo-600 transition-colors">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5 pt-1">
                  <InputGroup
                    label="Billing Month"
                    id="rentMonth"
                    type="select"
                    value={formData.rentMonth}
                    options={MONTHS.map((m) => `${m} ${new Date().getFullYear()}`)}
                    onChange={(e) => onInputChange('rentMonth', e.target.value)}
                  />
                  <InputGroup
                    label="Payment Date"
                    id="paymentDate"
                    type="date"
                    value={formData.paymentDate}
                    onChange={(e) => onInputChange('paymentDate', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Financial Info */}
            <div className="space-y-6 sm:space-y-8">
              <div className="bg-slate-900 p-4 sm:p-8 rounded-2xl sm:rounded-[2rem] shadow-2xl space-y-4 sm:space-y-6">
                <h3 className="text-xs sm:text-sm font-black text-slate-500 uppercase tracking-widest ml-1">
                  Financial Settlement
                </h3>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                  <InputGroup label="Rent" id="houseRent" value={formData.houseRent} onChange={(e) => onInputChange('houseRent', e.target.value)} />
                  <InputGroup label="Gas" id="gasBill" value={formData.gasBill} onChange={(e) => onInputChange('gasBill', e.target.value)} />
                  <InputGroup label="Electric" id="electricityBill" value={formData.electricityBill} onChange={(e) => onInputChange('electricityBill', e.target.value)} />
                  <InputGroup label="Water" id="waterBill" value={formData.waterBill || 0} onChange={(e) => onInputChange('waterBill', e.target.value)} />
                  <InputGroup label="WiFi" id="wifiBill" value={formData.wifiBill} onChange={(e) => onInputChange('wifiBill', e.target.value)} />
                  <InputGroup label="Garbage" id="garbageBill" value={formData.garbageBill} onChange={(e) => onInputChange('garbageBill', e.target.value)} />
                  <InputGroup label="Arrears" id="previousDue" value={formData.previousDue} onChange={(e) => onInputChange('previousDue', e.target.value)} />
                </div>

                <div className="pt-4 sm:pt-6 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-widest">
                    Gross Inventory Total
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-tighter italic">
                    {formatCurrency(liveTotalBill)}
                  </span>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-[9px] sm:text-[10px] font-black text-emerald-500 uppercase tracking-widest ml-1">
                    Received Payment (BDT)
                  </label>
                  <input
                    type="number"
                    value={formData.paidAmount}
                    onChange={(e) => onInputChange('paidAmount', e.target.value)}
                    placeholder="0"
                    className="w-full bg-slate-800/50 border-2 border-slate-800 rounded-xl px-4 sm:px-6 py-3 sm:py-4 text-emerald-400 font-black placeholder:text-slate-700 outline-none focus:border-emerald-600 transition-all text-lg sm:text-xl tracking-tighter"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-6 sm:mt-12 bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 sm:py-5 rounded-xl sm:rounded-2xl shadow-xl shadow-indigo-100 transition-all transform hover:scale-[1.01] active:scale-[0.98] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] sm:tracking-[0.3em]"
          >
            {editingReceiptId ? 'Update Record' : 'Generate Memo'}
          </button>
        </form>
      </div>

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="pb-12 sm:pb-20"
          id="receipt-section"
        >
          <div className="text-center mb-6 sm:mb-10 no-print flex flex-col items-center gap-2">
            <div className="h-1 w-12 bg-indigo-200 rounded-full"></div>
            <h3 className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">
              Verified Preview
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
