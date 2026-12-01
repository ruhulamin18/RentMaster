import React, { useState } from 'react';
import { Tenant } from '../../types';
import { AdminRestrictedCard } from '../dashboard/AdminRestrictedCard';
import { TenantFormModal } from './TenantFormModal';

interface TenantDirectoryProps {
  isAdmin: boolean;
  tenants: Tenant[];
  onSignIn: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onSaveTenant: (tenant: Tenant) => Promise<void> | void;
  onRequestDeleteTenant: (tenant: Tenant) => void;
}

export const TenantDirectory: React.FC<TenantDirectoryProps> = ({
  isAdmin,
  tenants,
  onSignIn,
  onSaveTenant,
  onRequestDeleteTenant,
}) => {
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  return (
    <div className="bg-white rounded-2xl sm:rounded-[2.5rem] border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
      {!isAdmin ? (
        <AdminRestrictedCard
          badge="Private Directory"
          title="Tenant Directory Restricted"
          description="Resident details are private to the property owner. Please sign in with your Google Landlord account to access or manage residents."
          buttonLabel="Sign In as Landlord"
          onSignIn={onSignIn}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          }
        />
      ) : (
        <>
          <div className="p-4 sm:p-8 md:p-10 border-b border-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-6 bg-slate-50/30">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Tenant Directory</h2>
              <p className="text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                Active Residents: {tenants.length}
              </p>
            </div>
            <button
              onClick={() => setIsAdding(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-[9px] sm:text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              New Resident
            </button>
          </div>

          {tenants.length === 0 ? (
            <div className="p-8 sm:p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h4 className="text-base font-bold text-slate-800">No Residents Listed</h4>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Click "New Resident" above to add tenant details to your directory.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile View: Clean Responsive Cards for Phone Mode */}
              <div className="block sm:hidden divide-y divide-slate-100">
                {tenants.map((tenant) => (
                  <div key={tenant.id} className="p-4 space-y-3 hover:bg-indigo-50/20 transition-all">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center min-w-[2.75rem] h-11 px-2.5 rounded-xl bg-indigo-50 text-indigo-600 font-black text-sm sm:text-base shadow-sm border border-indigo-100/50">
                          {tenant.flatNo}
                        </span>
                        <div>
                          <h4 className="text-slate-900 font-extrabold text-sm tracking-tight">{tenant.name}</h4>
                          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
                            {tenant.address || 'Address N/A'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setEditingTenant(tenant)}
                          className="w-8 h-8 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-200/60 transition-all flex items-center justify-center"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onRequestDeleteTenant(tenant)}
                          className="w-8 h-8 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 border border-slate-200/60 transition-all flex items-center justify-center"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-50 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider">Contact:</span>
                        {tenant.phone && tenant.phone !== 'N/A' ? (
                          <a href={`tel:${tenant.phone}`} className="inline-flex items-center gap-1 text-indigo-600 font-bold bg-indigo-50/80 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-100 text-xs">
                            <svg className="w-3 h-3 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                            </svg>
                            {tenant.phone}
                          </a>
                        ) : (
                          <span className="text-slate-400 font-medium text-xs">N/A</span>
                        )}
                      </div>

                      {(!!tenant.fixedRent || !!tenant.fixedWifi) && (
                        <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600">
                          {!!tenant.fixedRent && <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">Rent: ৳{tenant.fixedRent}</span>}
                          {!!tenant.fixedWifi && <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">WiFi: ৳{tenant.fixedWifi}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop & Tablet View: Full Table */}
              <div className="hidden sm:block overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/80 text-slate-400 uppercase text-[9px] font-black tracking-widest">
                    <tr>
                      <th className="px-6 py-5">Unit</th>
                      <th className="px-6 py-5">Resident</th>
                      <th className="px-6 py-5">Contact</th>
                      <th className="px-6 py-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tenants.map((tenant) => (
                      <tr key={tenant.id} className="hover:bg-indigo-50/20 transition-all group">
                        <td className="px-6 py-5">
                          <span className="inline-flex items-center justify-center min-w-[3rem] h-12 px-3 rounded-xl bg-indigo-50 text-indigo-600 font-black text-lg shadow-sm border border-indigo-100/50 group-hover:scale-105 transition-transform">
                            {tenant.flatNo}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-col">
                            <span className="text-slate-900 font-extrabold text-base tracking-tight">{tenant.name}</span>
                            <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest leading-none mt-1">{tenant.address}</span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          {tenant.phone && tenant.phone !== 'N/A' ? (
                            <a href={`tel:${tenant.phone}`} className="inline-flex items-center gap-1.5 text-slate-700 font-bold text-sm bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 px-3 py-1.5 rounded-lg border border-slate-200/50 transition-colors">
                              <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                              </svg>
                              {tenant.phone}
                            </a>
                          ) : (
                            <span className="text-slate-400 font-bold text-xs bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/50">N/A</span>
                          )}
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setEditingTenant(tenant)}
                              className="w-10 h-10 rounded-xl text-slate-400 hover:bg-white hover:text-indigo-600 border border-transparent hover:border-slate-200 hover:shadow-sm transition-all flex items-center justify-center"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => onRequestDeleteTenant(tenant)}
                              className="w-10 h-10 rounded-xl text-slate-400 hover:bg-white hover:text-red-600 border border-transparent hover:border-slate-200 hover:shadow-sm transition-all flex items-center justify-center"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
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

          <TenantFormModal
            isOpen={Boolean(editingTenant || isAdding)}
            editingTenant={editingTenant}
            onClose={() => {
              setEditingTenant(null);
              setIsAdding(false);
            }}
            onSave={onSaveTenant}
          />
        </>
      )}
    </div>
  );
};
