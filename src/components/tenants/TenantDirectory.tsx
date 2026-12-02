import React, { useMemo, useState } from 'react';
import {
  Camera,
  ExternalLink,
  FileText,
  IdCard,
  Lock,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { Tenant } from '../../types';
import { GOOGLE_DRIVE_FOLDER_URL } from '../../services/driveService';
import { formatCurrency, toBengaliDigits } from '../../utils/formatters';
import { AdminRestrictedCard } from '../dashboard/AdminRestrictedCard';
import { TenantFormModal } from './TenantFormModal';

interface TenantDirectoryProps {
  isAdmin: boolean;
  tenants: Tenant[];
  driveScriptUrl?: string;
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSaveTenant: (tenant: Tenant) => Promise<void> | void;
  onRequestDeleteTenant: (tenant: Tenant) => void;
}

export const TenantDirectory: React.FC<TenantDirectoryProps> = ({
  isAdmin,
  tenants,
  driveScriptUrl,
  onSignIn,
  onSaveTenant,
  onRequestDeleteTenant,
}) => {
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  const sortedAndFilteredTenants = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return [...tenants]
      .sort((a, b) =>
        (a.flatNo || '').localeCompare(b.flatNo || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      )
      .filter((t) => {
        if (!q) return true;
        return (
          (t.name || '').toLowerCase().includes(q) ||
          (t.flatNo || '').toLowerCase().includes(q) ||
          (t.phone || '').toLowerCase().includes(q) ||
          (t.address || '').toLowerCase().includes(q)
        );
      });
  }, [tenants, filterQuery]);

  const totalFixedRent = useMemo(
    () => tenants.reduce((sum, t) => sum + (Number(t.fixedRent) || 0), 0),
    [tenants]
  );

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        <AdminRestrictedCard
          badge="Private Directory"
          title="Tenant Directory Restricted"
          description="Resident details are private to the property owner. Please sign in with your Google Landlord account to access or manage residents."
          buttonLabel="Sign In as Landlord"
          onSignIn={onSignIn}
          icon={<Lock className="w-7 h-7" strokeWidth={1.75} />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#059669] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
                  ভাড়াটিয়া তালিকা
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-200/70 text-[#047857] text-xs font-semibold tabular-nums">
                  {toBengaliDigits(tenants.length)} জন
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] mt-0.5 tabular-nums">
                মাসিক নির্ধারিত ভাড়া মোট:{' '}
                <span className="font-bold text-[#0F172A]">{formatCurrency(totalFixedRent)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={GOOGLE_DRIVE_FOLDER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] bg-white hover:bg-slate-50 text-[#0F172A] border border-[#E2E8F0] px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-4 h-4 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
              <span>Drive ফোল্ডার</span>
            </a>

            <button
              type="button"
              onClick={() => setIsAdding(true)}
              className="min-h-[44px] bg-[#059669] hover:bg-[#047857] text-white px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
            >
              <Plus className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
              <span>নতুন ভাড়াটিয়া</span>
            </button>
          </div>
        </div>

        {/* Search / Filter Bar */}
        {tenants.length > 0 && (
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="ফ্ল্যাট নম্বর, ভাড়াটিয়ার নাম বা মোবাইল দিয়ে খুঁজুন..."
              className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] focus:bg-white focus:border-[#059669] focus:ring-2 focus:ring-[#059669]/15 outline-none text-sm font-medium text-[#0F172A] placeholder:text-slate-400 transition-colors"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="অনুসন্ধান মুছুন"
                className="absolute right-2 p-1.5 rounded-lg text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Directory Content */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        {tenants.length === 0 ? (
          <div className="p-10 sm:p-14 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-200/70 text-[#059669] rounded-xl flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <h2 className="text-base font-bold text-[#0F172A]">কোনো ভাড়াটিয়া যুক্ত নেই</h2>
            <p className="text-xs sm:text-sm text-[#475569] max-w-xs mx-auto">
              উপরের "নতুন ভাড়াটিয়া" বাটনে ক্লিক করে আপনার প্রথম ভাড়াটিয়া যোগ করুন।
            </p>
          </div>
        ) : sortedAndFilteredTenants.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#0F172A]">কোনো ফলাফল পাওয়া যায়নি</p>
            <p className="text-xs text-[#475569]">অন্য ফ্ল্যাট নম্বর বা নাম দিয়ে চেষ্টা করুন।</p>
          </div>
        ) : (
          <>
            {/* Mobile View: Clean Stacked Cards */}
            <div className="block md:hidden divide-y divide-[#E2E8F0]">
              {sortedAndFilteredTenants.map((tenant) => (
                <div key={tenant.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="inline-flex items-center justify-center min-w-[2.75rem] h-11 px-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#047857] font-bold text-sm tabular-nums shrink-0">
                        {tenant.flatNo}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#0F172A] leading-snug break-words">
                          {tenant.name}
                        </h3>
                        <p className="text-xs text-[#475569] flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.75} />
                          <span className="truncate">{tenant.address || 'N/A'}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingTenant(tenant)}
                        aria-label={`Edit ${tenant.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl text-[#475569] hover:bg-emerald-50 hover:text-[#059669] border border-[#E2E8F0] transition-colors flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteTenant(tenant)}
                        aria-label={`Delete ${tenant.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl text-[#475569] hover:bg-rose-50 hover:text-rose-600 border border-[#E2E8F0] transition-colors flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                    {tenant.phone && tenant.phone !== 'N/A' ? (
                      <a
                        href={`tel:${tenant.phone}`}
                        className="inline-flex items-center gap-1.5 text-[#059669] font-semibold bg-emerald-50/70 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200/70 tabular-nums"
                      >
                        <Phone className="w-3 h-3 shrink-0" strokeWidth={2} />
                        <span>{tenant.phone}</span>
                      </a>
                    ) : (
                      <span className="text-[#475569] font-medium">N/A</span>
                    )}

                    <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                      {!!tenant.fixedRent && (
                        <span className="bg-slate-50 text-[#0F172A] px-2.5 py-1 rounded-lg border border-[#E2E8F0]">
                          ভাড়া: {formatCurrency(tenant.fixedRent)}
                        </span>
                      )}
                      {!!tenant.fixedWifi && (
                        <span className="bg-slate-50 text-[#475569] px-2.5 py-1 rounded-lg border border-[#E2E8F0]">
                          WiFi: {formatCurrency(tenant.fixedWifi)}
                        </span>
                      )}
                      {tenant.photoUrl && (
                        <a
                          href={tenant.photoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2.5 py-1 rounded-lg"
                        >
                          <Camera className="w-3 h-3" strokeWidth={2} />
                          <span>ছবি</span>
                        </a>
                      )}
                      {tenant.nidUrl && (
                        <a
                          href={tenant.nidUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2.5 py-1 rounded-lg"
                        >
                          <IdCard className="w-3 h-3" strokeWidth={2} />
                          <span>NID</span>
                        </a>
                      )}
                      {tenant.otherDocUrl && (
                        <a
                          href={tenant.otherDocUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 bg-emerald-50 text-[#047857] border border-emerald-200 px-2.5 py-1 rounded-lg"
                        >
                          <FileText className="w-3 h-3" strokeWidth={2} />
                          <span>অন্যান্য</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop & Tablet View: Clean SaaS Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                  <tr>
                    <th className="px-6 py-3.5">ফ্ল্যাট</th>
                    <th className="px-6 py-3.5">ভাড়াটিয়া</th>
                    <th className="px-6 py-3.5">যোগাযোগ</th>
                    <th className="px-6 py-3.5">নির্ধারিত ভাড়া ও ওয়াইফাই</th>
                    <th className="px-6 py-3.5">ডকুমেন্টস</th>
                    <th className="px-6 py-3.5 text-right">অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {sortedAndFilteredTenants.map((tenant) => (
                    <tr key={tenant.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center justify-center min-w-[2.75rem] h-10 px-3 rounded-xl bg-emerald-50 border border-emerald-200/70 text-[#047857] font-bold text-sm tabular-nums">
                          {tenant.flatNo}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-[#0F172A] font-bold">{tenant.name}</span>
                          <span className="text-xs text-[#475569] flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" strokeWidth={1.75} />
                            <span>{tenant.address || 'N/A'}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {tenant.phone && tenant.phone !== 'N/A' ? (
                          <a
                            href={`tel:${tenant.phone}`}
                            className="inline-flex items-center gap-1.5 text-[#0F172A] hover:text-[#059669] font-semibold text-xs bg-slate-50 hover:bg-emerald-50 px-3 py-1.5 rounded-lg border border-[#E2E8F0] hover:border-emerald-200 tabular-nums transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#059669]" strokeWidth={1.75} />
                            <span>{tenant.phone}</span>
                          </a>
                        ) : (
                          <span className="text-slate-400 font-medium text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-[#E2E8F0]">
                            N/A
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2 tabular-nums">
                          <span className="font-bold text-[#0F172A]">
                            {formatCurrency(tenant.fixedRent || 0)}
                          </span>
                          {!!tenant.fixedWifi && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] bg-slate-50 border border-[#E2E8F0] px-2 py-0.5 rounded-md">
                              <Wifi className="w-3 h-3 text-slate-400" strokeWidth={1.75} />
                              {formatCurrency(tenant.fixedWifi)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {tenant.photoUrl && (
                            <a
                              href={tenant.photoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold transition-colors"
                            >
                              <Camera className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>ছবি</span>
                            </a>
                          )}
                          {tenant.nidUrl && (
                            <a
                              href={tenant.nidUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold transition-colors"
                            >
                              <IdCard className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>NID</span>
                            </a>
                          )}
                          {tenant.otherDocUrl && (
                            <a
                              href={tenant.otherDocUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[#047857] text-xs font-semibold transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
                              <span>অন্যান্য</span>
                            </a>
                          )}
                          {!tenant.photoUrl && !tenant.nidUrl && !tenant.otherDocUrl && (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingTenant(tenant)}
                            title="Edit Resident"
                            aria-label={`Edit ${tenant.name}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl text-[#475569] hover:bg-emerald-50 hover:text-[#059669] border border-transparent hover:border-emerald-200 transition-colors flex items-center justify-center"
                          >
                            <Pencil className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteTenant(tenant)}
                            title="Delete Resident"
                            aria-label={`Delete ${tenant.name}`}
                            className="min-h-[40px] min-w-[40px] rounded-xl text-[#475569] hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-200 transition-colors flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <TenantFormModal
        isOpen={Boolean(editingTenant || isAdding)}
        editingTenant={editingTenant}
        driveScriptUrl={driveScriptUrl}
        onClose={() => {
          setEditingTenant(null);
          setIsAdding(false);
        }}
        onSave={onSaveTenant}
      />
    </div>
  );
};
