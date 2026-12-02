import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BillData, CalculationResult, ReceiptRecord, Tab, Tenant, TenantSession } from '../types';
import { MONTHS } from '../utils/constants';
import { getRecordTimestamp } from '../utils/formatters';
import { useAuthAndData } from '../hooks/useAuthAndData';
import { useReceiptSearch } from '../hooks/useReceiptSearch';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { ProfileWarningBanner } from '../components/dashboard/ProfileWarningBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ReceiptModal } from '../components/receipts/ReceiptModal';
import { BillingCalculator } from '../components/receipts/BillingCalculator';
import { BillingHistory } from '../components/receipts/BillingHistory';
import { TenantDirectory } from '../components/tenants/TenantDirectory';
import { SearchPage } from './SearchPage';
import { LandlordProfilePage } from './LandlordProfilePage';
import { NoticesView } from '../components/public/NoticesView';
import { VacantFlatsView } from '../components/public/VacantFlatsView';
import { RulesView } from '../components/public/RulesView';
import { ContactView } from '../components/public/ContactView';
import { TenantPortalView } from '../components/tenant/TenantPortalView';
import { deleteFileFromDrive } from '../services/driveService';

const TENANT_SESSION_KEY = 'rentmaster_tenant_session';

const getStoredTenantSession = (): TenantSession | null => {
  try {
    const raw = localStorage.getItem(TENANT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TenantSession;
    if (parsed && parsed.flatNo && parsed.mobile) return parsed;
  } catch (e) {
    console.error('Failed to read tenant session:', e);
  }
  return null;
};

const createInitialFormData = (): BillData => ({
  tenantId: '',
  tenantName: '',
  flatNo: '',
  rentMonth: `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`,
  paymentDate: new Date().toISOString().split('T')[0],
  houseRent: 0,
  gasBill: 0,
  electricityBill: 0,
  waterBill: 0,
  wifiBill: 0,
  garbageBill: 0,
  previousDue: 0,
  paidAmount: 0,
});

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const MainPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('search');
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);
  const [receiptToDelete, setReceiptToDelete] = useState<ReceiptRecord | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptRecord | null>(null);
  const [tenantSession, setTenantSession] = useState<TenantSession | null>(getStoredTenantSession);

  const [formData, setFormData] = useState<BillData>(createInitialFormData);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [autoFilledFromMonth, setAutoFilledFromMonth] = useState<string | null>(null);

  const {
    user,
    isAdmin,
    isSigningIn,
    authError,
    landlord,
    setLandlord,
    isSavingLandlord,
    tenants,
    receipts,
    isLoadingReceipts,
    handleSignIn,
    logout,
    handleUpdateLandlord,
    handleSaveTenant,
    handleDeleteTenant,
    handleSaveOrUpdateReceipt,
    handleDeleteReceipt,
  } = useAuthAndData();

  const search = useReceiptSearch();

  // Auth state guard: redirect to public Home ('search') if user is null on an admin-only tab
  useEffect(() => {
    if (!user && (activeTab === 'landlord' || activeTab === 'tenants' || activeTab === 'history')) {
      setActiveTab('search');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [user, activeTab]);

  const handleAdminLogout = async () => {
    setShowLogoutConfirm(false);
    setTenantToDelete(null);
    setReceiptToDelete(null);
    setViewingReceipt(null);
    setEditingReceiptId(null);
    setResult(null);
    setFormData(createInitialFormData());
    try {
      await logout();
    } finally {
      setActiveTab('search');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReset = () => {
    setFormData(createInitialFormData());
    setResult(null);
    setEditingReceiptId(null);
    setAutoFilledFromMonth(null);
  };

  const handleInputChange = (id: keyof BillData, value: string | number) => {
    if (id === 'tenantId') {
      if (!value) {
        setFormData((prev) => ({ ...prev, tenantId: '', tenantName: '', flatNo: '' }));
        setAutoFilledFromMonth(null);
        return;
      }

      const tenant = tenants.find((t) => t.id === Number(value));
      const isGuest = !isAdmin;

      let autoPreviousDue = 0;
      let prevDueMonth: string | null = null;
      if (!isGuest && receipts.length > 0) {
        const tenantHistory = receipts
          .filter((r) => Number(r.tenantId) === Number(value) && r.id !== editingReceiptId)
          .sort(
            (a, b) =>
              getRecordTimestamp(b.createdAt, b.paymentDate) -
              getRecordTimestamp(a.createdAt, a.paymentDate)
          );

        if (tenantHistory.length > 0 && (Number(tenantHistory[0].remainingDue) || 0) > 0) {
          autoPreviousDue = Number(tenantHistory[0].remainingDue) || 0;
          prevDueMonth = tenantHistory[0].rentMonth || null;
        }
      }

      setAutoFilledFromMonth(prevDueMonth);

      setFormData((prev) => ({
        ...prev,
        tenantId: value,
        tenantName: tenant ? tenant.name : '',
        flatNo: tenant ? tenant.flatNo : '',
        houseRent: isGuest ? 0 : tenant ? tenant.fixedRent || 0 : 0,
        gasBill: isGuest
          ? 0
          : tenant && landlord.defaultGasBill !== undefined && landlord.defaultGasBill !== null
          ? Number(landlord.defaultGasBill)
          : 0,
        waterBill: isGuest
          ? 0
          : tenant && landlord.defaultWaterBill !== undefined && landlord.defaultWaterBill !== null
          ? Number(landlord.defaultWaterBill)
          : 0,
        wifiBill: isGuest ? 0 : tenant ? tenant.fixedWifi || 0 : 0,
        garbageBill: isGuest
          ? 0
          : tenant && landlord.defaultGarbageBill !== undefined && landlord.defaultGarbageBill !== null
          ? Number(landlord.defaultGarbageBill)
          : 0,
        previousDue: isGuest ? 0 : autoPreviousDue,
        electricityBill: 0,
        paidAmount: 0,
        paymentDate: new Date().toISOString().split('T')[0],
      }));
      setResult(null);
    } else {
      if (id === 'previousDue') {
        setAutoFilledFromMonth(null);
      }
      setFormData((prev) => ({ ...prev, [id]: value }));
    }
  };

  const handleCalculateSubmit = async (e: React.FormEvent, liveTotalBill: number) => {
    e.preventDefault();
    if (!formData.tenantId) {
      alert('Please select a tenant first!');
      return;
    }

    const paid = Number(formData.paidAmount) || 0;
    const total = liveTotalBill;
    const due = total - paid;
    const selectedTenantObj = tenants.find((t) => Number(t.id) === Number(formData.tenantId));

    const finalData = {
      ...formData,
      flatNo: formData.flatNo || selectedTenantObj?.flatNo || '',
      tenantPhone: selectedTenantObj?.phone || '',
      houseRent: Number(formData.houseRent) || 0,
      gasBill: Number(formData.gasBill) || 0,
      electricityBill: Number(formData.electricityBill) || 0,
      waterBill: Number(formData.waterBill) || 0,
      wifiBill: Number(formData.wifiBill) || 0,
      garbageBill: Number(formData.garbageBill) || 0,
      previousDue: Number(formData.previousDue) || 0,
      paidAmount: paid,
    };

    const calcResult: CalculationResult = {
      ...finalData,
      totalBill: total,
      remainingDue: due,
    };

    const existingReceipt = receipts.find((r) => {
      const sameTenant =
        Number(r.tenantId) === Number(formData.tenantId) ||
        (r.flatNo &&
          formData.flatNo &&
          r.flatNo.trim().toLowerCase() === formData.flatNo.trim().toLowerCase());
      const sameMonth =
        (r.rentMonth || '').trim().toLowerCase() === (formData.rentMonth || '').trim().toLowerCase();
      return sameTenant && sameMonth;
    });

    const targetReceiptId = editingReceiptId || (existingReceipt ? existingReceipt.id : null);

    setResult(calcResult);
    setEditingReceiptId(null);

    setIsCalculating(true);
    try {
      await handleSaveOrUpdateReceipt(calcResult, targetReceiptId, existingReceipt?.createdAt);
    } finally {
      setIsCalculating(false);
    }

    setTimeout(() => {
      document.getElementById('receipt-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const confirmDeleteTenant = async () => {
    if (!tenantToDelete) return;
    const id = tenantToDelete.id;
    const docUrls = [
      tenantToDelete.photoUrl,
      tenantToDelete.nidUrl,
      tenantToDelete.otherDocUrl,
    ].filter((u): u is string => Boolean(u));

    if (docUrls.length > 0) {
      await Promise.allSettled(
        docUrls.map((url) => deleteFileFromDrive(url, landlord.driveUploadScriptUrl))
      );
    }

    await handleDeleteTenant(id);
    if (Number(formData.tenantId) === id) handleReset();
    setTenantToDelete(null);
  };

  const confirmDeleteReceipt = async () => {
    if (!receiptToDelete) return;
    await handleDeleteReceipt(receiptToDelete.id);
    setReceiptToDelete(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        landlord={landlord}
        user={user}
        isAdmin={isAdmin}
        isSigningIn={isSigningIn}
        tenantSession={tenantSession}
        onSignIn={handleSignIn}
        onRequestLogout={() => setShowLogoutConfirm(true)}
      />

      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {authError && !isAdmin && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 shadow-sm">
            {authError}
          </div>
        )}

        {isAdmin && (!landlord.houseName || !landlord.name || !landlord.mobile) && activeTab !== 'landlord' && (
          <ProfileWarningBanner onSetupProfile={() => setActiveTab('landlord')} />
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'search' && (
              <SearchPage
                searchQuery={search.searchQuery}
                setSearchQuery={search.setSearchQuery}
                landlordSearchFilter={search.landlordSearchFilter}
                setLandlordSearchFilter={search.setLandlordSearchFilter}
                searchResults={search.searchResults}
                isSearching={search.isSearching}
                hasSearched={search.hasSearched}
                tenants={tenants}
                isAdmin={isAdmin}
                onSearch={search.handleSearch}
                onSignIn={handleSignIn}
                onViewReceipt={setViewingReceipt}
              />
            )}

            {activeTab === 'landlord' && (
              <LandlordProfilePage
                isAdmin={isAdmin}
                user={user}
                landlord={landlord}
                setLandlord={setLandlord}
                isSavingLandlord={isSavingLandlord}
                onSignIn={handleSignIn}
                onRequestLogout={() => setShowLogoutConfirm(true)}
                onSaveLandlord={handleUpdateLandlord}
              />
            )}

            {activeTab === 'history' && (
              <BillingHistory
                isAdmin={isAdmin}
                isLoadingReceipts={isLoadingReceipts}
                receipts={receipts}
                tenants={tenants}
                onSignIn={handleSignIn}
                onViewReceipt={setViewingReceipt}
                onEditReceipt={(rec) => {
                  setFormData(rec);
                  setResult(rec);
                  setEditingReceiptId(rec.id);
                  setActiveTab('calculator');
                  setTimeout(() => document.getElementById('receipt-section')?.scrollIntoView({ behavior: 'smooth' }), 300);
                }}
                onRequestDeleteReceipt={setReceiptToDelete}
              />
            )}

            {activeTab === 'tenants' && (
              <TenantDirectory
                isAdmin={isAdmin}
                tenants={tenants}
                driveScriptUrl={landlord.driveUploadScriptUrl}
                onSignIn={handleSignIn}
                onSaveTenant={handleSaveTenant}
                onRequestDeleteTenant={setTenantToDelete}
              />
            )}

            {activeTab === 'calculator' && (
              <BillingCalculator
                formData={formData}
                result={result}
                editingReceiptId={editingReceiptId}
                isSubmitting={isCalculating}
                isAdmin={isAdmin}
                autoFilledFromMonth={autoFilledFromMonth}
                tenants={tenants}
                landlord={landlord}
                onInputChange={handleInputChange}
                onReset={handleReset}
                onSubmit={handleCalculateSubmit}
              />
            )}

            {activeTab === 'notices' && <NoticesView />}

            {activeTab === 'vacant' && (
              <VacantFlatsView landlord={landlord} onGoToContact={() => setActiveTab('contact')} />
            )}

            {activeTab === 'rules' && <RulesView />}

            {activeTab === 'contact' && <ContactView landlord={landlord} />}

            {activeTab === 'tenant-portal' && (
              <TenantPortalView
                session={tenantSession}
                onLoginSuccess={(nextSession) => {
                  localStorage.setItem(TENANT_SESSION_KEY, JSON.stringify(nextSession));
                  setTenantSession(nextSession);
                }}
                onLogout={() => {
                  localStorage.removeItem(TENANT_SESSION_KEY);
                  setTenantSession(null);
                }}
                onViewReceipt={setViewingReceipt}
              />
            )}
          </motion.div>
        </AnimatePresence>

        <ReceiptModal
          receipt={viewingReceipt}
          landlord={landlord}
          tenants={tenants}
          onClose={() => setViewingReceipt(null)}
        />

        <ConfirmModal
          isOpen={Boolean(tenantToDelete)}
          title="Delete Tenant?"
          description={
            tenantToDelete ? (
              <>
                Are you sure you want to remove{' '}
                <span className="font-extrabold text-slate-900">
                  Flat {tenantToDelete.flatNo} ({tenantToDelete.name})
                </span>{' '}
                from your tenant directory?
              </>
            ) : null
          }
          confirmLabel="Yes, Delete"
          icon={<TrashIcon />}
          onConfirm={confirmDeleteTenant}
          onCancel={() => setTenantToDelete(null)}
        />

        <ConfirmModal
          isOpen={Boolean(receiptToDelete)}
          title="Delete Billing Record?"
          description={
            receiptToDelete ? (
              <>
                Are you sure you want to delete the record for{' '}
                <span className="font-extrabold text-slate-900">
                  {receiptToDelete.tenantName} ({receiptToDelete.rentMonth})
                </span>
                ?
              </>
            ) : null
          }
          confirmLabel="Yes, Delete"
          icon={<TrashIcon />}
          onConfirm={confirmDeleteReceipt}
          onCancel={() => setReceiptToDelete(null)}
        />

        <ConfirmModal
          isOpen={showLogoutConfirm}
          title="লগআউট নিশ্চিতকরণ"
          description={
            <>
              আপনি কি আপনার একাউন্ট{' '}
              <span className="font-extrabold text-slate-900">{user?.email || 'Admin'}</span> থেকে লগআউট করতে চান?
            </>
          }
          confirmLabel="হ্যাঁ, লগআউট"
          cancelLabel="বাতিল (Cancel)"
          variant="warning"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          }
          onConfirm={handleAdminLogout}
          onCancel={() => setShowLogoutConfirm(false)}
        />
      </main>

      <Footer landlord={landlord} onNavigate={setActiveTab} />
    </div>
  );
};

export default MainPage;
