import React, { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Bell } from 'lucide-react';
import {
  BillData,
  CalculationResult,
  ComplaintItem,
  ReceiptRecord,
  Tab,
  Tenant,
  TenantSession,
  TenantUpdateRequest,
  UserRole,
  VacantFlatItem,
} from '../types';
import {
  approveTenantUpdateRequest,
  createVacantFlat,
  fetchAllVacantFlats,
  rejectTenantUpdateRequest,
  saveTenantDocsToCloud,
  subscribeOwnerTenantDocs,
  subscribeAllComplaints,
  subscribeTenantUpdateRequests,
  TenantDocsRecord,
  updateVacantFlat,
  validateTenantPortalSession,
} from '../services/publicService';
import { MONTHS } from '../utils/constants';
import {
  getRecordTimestamp,
  normalizeCarryForwardBalance,
  toBengaliDigits,
} from '../utils/formatters';
import { normalizeStr } from '../utils/searchHelpers';
import { useAuthAndData } from '../hooks/useAuthAndData';
import { useReceiptSearch } from '../hooks/useReceiptSearch';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { ProfileWarningBanner } from '../components/dashboard/ProfileWarningBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { ReceiptModal } from '../components/receipts/ReceiptModal';
import type { ProfileSubTab } from './LandlordProfilePage';
import type { TenantPortalSection } from '../components/tenant/TenantPortalView';
import { deleteFileFromDrive, normalizeDriveFileUrls } from '../services/driveService';

const BillingCalculator = lazy(() =>
  import('../components/receipts/BillingCalculator').then((m) => ({ default: m.BillingCalculator }))
);
const BillingHistory = lazy(() =>
  import('../components/receipts/BillingHistory').then((m) => ({ default: m.BillingHistory }))
);
const TenantDirectory = lazy(() =>
  import('../components/tenants/TenantDirectory').then((m) => ({ default: m.TenantDirectory }))
);
const SearchPage = lazy(() =>
  import('./SearchPage').then((m) => ({ default: m.SearchPage }))
);
const LandlordProfilePage = lazy(() =>
  import('./LandlordProfilePage').then((m) => ({ default: m.LandlordProfilePage }))
);
const NoticesView = lazy(() =>
  import('../components/public/NoticesView').then((m) => ({ default: m.NoticesView }))
);
const VacantFlatsView = lazy(() =>
  import('../components/public/VacantFlatsView').then((m) => ({ default: m.VacantFlatsView }))
);
const RulesView = lazy(() =>
  import('../components/public/RulesView').then((m) => ({ default: m.RulesView }))
);
const ContactView = lazy(() =>
  import('../components/public/ContactView').then((m) => ({ default: m.ContactView }))
);
const TenantPortalView = lazy(() =>
  import('../components/tenant/TenantPortalView').then((m) => ({ default: m.TenantPortalView }))
);
const AdminDashboard = lazy(() =>
  import('../components/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminComplaintsManager = lazy(() =>
  import('../components/admin/AdminComplaintsManager').then((m) => ({ default: m.AdminComplaintsManager }))
);
const VacantFlatsManager = lazy(() =>
  import('../components/admin/VacantFlatsManager').then((m) => ({ default: m.VacantFlatsManager }))
);
const NoticesManager = lazy(() =>
  import('../components/admin/NoticesManager').then((m) => ({ default: m.NoticesManager }))
);

const TabLoadingFallback: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[320px] py-16 gap-3">
    <div
      className="w-8 h-8 rounded-full border-2 border-emerald-200 border-t-[#059669] animate-spin"
      role="status"
      aria-label="লোড হচ্ছে"
    />
    <p className="text-xs font-medium text-[#475569]">লোড হচ্ছে...</p>
  </div>
);

const TENANT_SESSION_KEY = 'rentmaster_tenant_session';
const THEME_STORAGE_KEY = 'rentmaster_theme';
type ThemeMode = 'light' | 'dark';

type ThemeViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => { ready: Promise<void> };
};

const getStoredTheme = (): ThemeMode => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch (error) {
    console.warn('Could not read saved theme:', error);
    return 'light';
  }
};

const SETTINGS_TAB_TO_PATH: Record<ProfileSubTab, string> = {
  building: '/admin/settings/building',
  notices: '/admin/settings/notices',
  vacant: '/admin/settings/vacant-flats',
  rules: '/admin/settings/rules',
  complaints: '/admin/settings/complaints',
};

const TAB_TO_PATH: Record<Tab, string> = {
  search: '/',
  calculator: '/calculator',
  notices: '/notice',
  vacant: '/vacant',
  rules: '/rules',
  contact: '/contact',
  'tenant-portal': '/tenant/bills',
  'tenant-receipts': '/tenant/receipts',
  'tenant-complaints': '/tenant/complaints',
  'tenant-profile': '/tenant/profile',
  'admin-dashboard': '/admin/dashboard',
  'admin-vacant': '/admin/vacant-flats',
  'admin-notices-complaints': '/admin/notices-complaints',
  history: '/admin/receipts',
  tenants: '/admin/tenants',
  landlord: SETTINGS_TAB_TO_PATH.building,
};

const getTabFromPath = (pathname: string): Tab => {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  if (clean === '/notice' || clean === '/notices') return 'notices';
  if (clean === '/tenant-portal' || clean === '/login') return 'tenant-portal';
  const tenantRoute: Partial<Record<string, Tab>> = {
    '/tenant/bills': 'tenant-portal',
    '/tenant/receipts': 'tenant-receipts',
    '/tenant/complaints': 'tenant-complaints',
    '/tenant/profile': 'tenant-profile',
    '/my-bills': 'tenant-portal',
    '/my-receipts': 'tenant-receipts',
    '/complaints': 'tenant-complaints',
    '/profile': 'tenant-profile',
  };
  if (tenantRoute[clean]) return tenantRoute[clean]!;
  if (clean === '/tenant' || clean.startsWith('/tenant/')) return 'tenant-portal';
  if (clean === '/landlord') return 'landlord';
  if (
    clean === '/admin/settings' ||
    clean.startsWith('/admin/settings/') ||
    clean === '/settings' ||
    clean.startsWith('/settings/')
  ) {
    return 'landlord';
  }
  const adminRoute: Partial<Record<string, Tab>> = {
    '/admin/bills': 'calculator',
    '/admin/dashboard': 'admin-dashboard',
    '/admin/receipts': 'history',
    '/admin/tenants': 'tenants',
    '/admin/vacant-flats': 'admin-vacant',
    '/admin/notices-complaints': 'admin-notices-complaints',
    '/dashboard': 'admin-dashboard',
    '/bills': 'calculator',
    '/receipts': 'history',
    '/history': 'history',
    '/tenants': 'tenants',
    '/manage-flats': 'admin-vacant',
    '/notices-complaints': 'admin-notices-complaints',
  };
  if (adminRoute[clean]) return adminRoute[clean]!;
  const entry = (Object.entries(TAB_TO_PATH) as [Tab, string][]).find(
    ([, path]) => path === clean
  );
  return entry ? entry[0] : 'search';
};

const getSettingsTabFromPath = (pathname: string): ProfileSubTab => {
  const segment = pathname.replace(/\/+$/, '').split('/').pop()?.toLowerCase();
  switch (segment) {
    case 'notices':
      return 'notices';
    case 'vacant-flats':
    case 'vacant':
      return 'vacant';
    case 'rules':
      return 'rules';
    case 'complaints':
      return 'complaints';
    default:
      return 'building';
  }
};

const ADMIN_ONLY_TABS: Tab[] = [
  'admin-dashboard',
  'history',
  'tenants',
  'admin-vacant',
  'admin-notices-complaints',
  'landlord',
];

const TENANT_ONLY_TABS: Tab[] = [
  'tenant-receipts',
  'tenant-complaints',
  'tenant-profile',
];

const getStoredTenantSession = (): TenantSession | null => {
  try {
    const raw = localStorage.getItem(TENANT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TenantSession;
    if (parsed && parsed.flatNo && parsed.mobile) return parsed;
    localStorage.removeItem(TENANT_SESSION_KEY);
  } catch (e) {
    console.error('Failed to read tenant session:', e);
  }
  return null;
};

const storeTenantSession = (session: TenantSession): void => {
  try {
    localStorage.setItem(TENANT_SESSION_KEY, JSON.stringify(session));
  } catch (error) {
    console.warn('Could not persist tenant session:', error);
  }
};

const clearStoredTenantSession = (): void => {
  try {
    localStorage.removeItem(TENANT_SESSION_KEY);
  } catch (error) {
    console.warn('Could not clear tenant session:', error);
  }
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
  const [theme, setTheme] = useState<ThemeMode>(getStoredTheme);
  const [activeTab, setActiveTabState] = useState<Tab>(() =>
    getTabFromPath(window.location.pathname)
  );
  const [settingsSubTab, setSettingsSubTab] = useState<ProfileSubTab>(() =>
    getSettingsTabFromPath(window.location.pathname)
  );
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);
  const [receiptToDelete, setReceiptToDelete] = useState<ReceiptRecord | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [logoutForTenant, setLogoutForTenant] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState<ReceiptRecord | null>(null);
  const [tenantSession, setTenantSession] = useState<TenantSession | null>(getStoredTenantSession);
  const [isTenantSessionVerified, setIsTenantSessionVerified] = useState(false);
  const [tenantPreviewSession, setTenantPreviewSession] = useState<TenantSession | null>(null);
  const [previewReturnTab, setPreviewReturnTab] = useState<Tab>('tenants');
  const [tenantDocs, setTenantDocs] = useState<TenantDocsRecord[]>([]);
  const [updateRequests, setUpdateRequests] = useState<TenantUpdateRequest[]>([]);
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [vacantFlats, setVacantFlats] = useState<VacantFlatItem[]>([]);
  const [showPendingRequestsPopup, setShowPendingRequestsPopup] = useState(false);

  useEffect(() => {
    if (!showPendingRequestsPopup) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPendingRequestsPopup(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showPendingRequestsPopup]);
  const hasShownRequestsPopupRef = useRef(false);

  const pendingUpdateRequests = useMemo(
    () => updateRequests.filter((r) => r.status === 'pending'),
    [updateRequests]
  );

  const pendingComplaintsCount = useMemo(
    () => complaints.filter((c) => c.status !== 'resolved').length,
    [complaints]
  );

  const [formData, setFormData] = useState<BillData>(createInitialFormData);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [autoFilledFromMonth, setAutoFilledFromMonth] = useState<string | null>(null);

  const {
    user,
    isAdmin,
    isAuthReady,
    isSigningIn,
    authError,
    landlord,
    setLandlord,
    isSavingLandlord,
    tenants,
    tenancyHistory,
    receipts,
    isLoadingReceipts,
    handleSignIn,
    logout,
    handleUpdateLandlord,
    handleSaveTenant,
    handleMoveOutTenant,
    handleReadmitTenant,
    handleDeleteTenant,
    handleSaveOrUpdateReceipt,
    handleDeleteReceipt,
  } = useAuthAndData();

  const search = useReceiptSearch();

  const userRole: UserRole =
    isAdmin && user
      ? 'admin'
      : tenantSession && isTenantSessionVerified
      ? 'tenant'
      : 'public';
  const isTenantPreviewMode = Boolean(isAdmin && user && tenantPreviewSession);
  const activeTenantSession = isTenantPreviewMode
    ? tenantPreviewSession
    : isTenantSessionVerified
    ? tenantSession
    : null;
  const previousRole = useRef<UserRole>(userRole);

  const applyTheme = (nextTheme: ThemeMode) => {
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
    setTheme(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.warn('Could not save theme preference:', error);
    }
  };

  const handleToggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const buttonBounds = event.currentTarget.getBoundingClientRect();
    const clickX = event.detail === 0 ? buttonBounds.left + buttonBounds.width / 2 : event.clientX;
    const clickY = event.detail === 0 ? buttonBounds.top + buttonBounds.height / 2 : event.clientY;
    const transitionDocument = document as ThemeViewTransitionDocument;
    const startViewTransition = transitionDocument.startViewTransition;
    const radius = Math.ceil(
      Math.hypot(
        Math.max(clickX, window.innerWidth - clickX),
        Math.max(clickY, window.innerHeight - clickY)
      )
    );

    if (!reducedMotion) {
      root.classList.add('theme-transitioning');
      window.setTimeout(() => root.classList.remove('theme-transitioning'), 450);
    }

    if (reducedMotion || typeof startViewTransition !== 'function') {
      applyTheme(nextTheme);
      return;
    }

    try {
      const transition = startViewTransition.call(document, () => applyTheme(nextTheme));
      void transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${clickX}px ${clickY}px)`,
                `circle(${radius}px at ${clickX}px ${clickY}px)`,
              ],
            },
            {
              duration: 450,
              easing: 'ease-in-out',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch((error) => {
          console.warn('Theme view transition could not start:', error);
        });
    } catch (error) {
      console.warn('Theme view transition failed:', error);
      applyTheme(nextTheme);
    }
  };

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    let active = true;
    if (!tenantSession) {
      setIsTenantSessionVerified(true);
      return () => {
        active = false;
      };
    }

    validateTenantPortalSession(tenantSession)
      .then((validatedSession) => {
        if (!active) return;
        storeTenantSession(validatedSession);
        setTenantSession(validatedSession);
        setIsTenantSessionVerified(true);
      })
      .catch((error: unknown) => {
        console.warn('Stored tenant session could not be verified:', error);
        if (!active) return;
        clearStoredTenantSession();
        setTenantSession(null);
        setIsTenantSessionVerified(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const getPathForTab = (tab: Tab, subTab = settingsSubTab): string => {
    if (tab === 'calculator' && isAdmin) return '/admin/bills';
    if (tab === 'tenant-portal' && !tenantSession && !isTenantPreviewMode) return '/login';
    if (tab === 'landlord') return SETTINGS_TAB_TO_PATH[subTab];
    return TAB_TO_PATH[tab] || '/';
  };

  const setActiveTab = (nextTab: Tab) => {
    setActiveTabState(nextTab);
    const nextSubTab = nextTab === 'landlord' ? 'building' : settingsSubTab;
    if (nextTab === 'landlord') setSettingsSubTab(nextSubTab);
    const targetPath = getPathForTab(nextTab, nextSubTab);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ tab: nextTab }, '', targetPath);
    }
  };

  const setSettingsSubTabAndPath = (nextSubTab: ProfileSubTab) => {
    setSettingsSubTab(nextSubTab);
    const targetPath = SETTINGS_TAB_TO_PATH[nextSubTab];
    if (window.location.pathname !== targetPath) {
      window.history.pushState(
        { tab: 'landlord', settingsSubTab: nextSubTab },
        '',
        targetPath
      );
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const pathname = window.location.pathname;
      if (isTenantPreviewMode && !pathname.startsWith('/tenant/')) {
        setTenantPreviewSession(null);
      }
      setActiveTabState(getTabFromPath(pathname));
      setSettingsSubTab(getSettingsTabFromPath(pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isTenantPreviewMode]);

  useEffect(() => {
    if (!isAuthReady || !isTenantSessionVerified) return;
    const isTenantTab =
      activeTab === 'tenant-portal' || TENANT_ONLY_TABS.includes(activeTab);
    if (userRole !== 'admin' && !(userRole === 'tenant' && isTenantTab)) return;
    const canonicalPath =
      userRole === 'admin'
        ? getPathForTab(activeTab, settingsSubTab)
        : getPathForTab(activeTab);
    if (window.location.pathname !== canonicalPath) {
      window.history.replaceState(
        { tab: activeTab, settingsSubTab },
        '',
        canonicalPath
      );
    }
  }, [isAuthReady, isTenantSessionVerified, userRole, activeTab, settingsSubTab, tenantSession]);
  const tenantsWithDocuments = useMemo(() => {
    const docsByTenantId = new Map<string, TenantDocsRecord>();
    const legacyDocsByFlat = new Map<string, TenantDocsRecord>();
    tenantDocs.forEach((tenantDoc) => {
      if (tenantDoc.tenantId !== undefined && tenantDoc.tenantId !== null && String(tenantDoc.tenantId).trim() !== '') {
        docsByTenantId.set(String(tenantDoc.tenantId), tenantDoc);
      } else {
        legacyDocsByFlat.set(normalizeStr(tenantDoc.flatNo), tenantDoc);
      }
    });
    return tenants.map((tenant) => {
      const docs =
        docsByTenantId.get(String(tenant.id)) ||
        legacyDocsByFlat.get(normalizeStr(tenant.flatNo));
      if (!docs) return tenant;
      return {
        ...tenant,
        ...(docs.photoUrl ? { photoUrl: docs.photoUrl } : {}),
        ...(docs.nidUrl ? { nidUrl: docs.nidUrl } : {}),
        ...(docs.otherDocUrls && docs.otherDocUrls.length > 0
          ? { otherDocUrls: docs.otherDocUrls }
          : {}),
        ...(docs.otherDocUrl ? { otherDocUrl: docs.otherDocUrl } : {}),
      };
    });
  }, [tenantDocs, tenants]);

  // Route protection: redirect unauthorized visitors to Login ('tenant-portal')
  useEffect(() => {
    if (!isAuthReady || !isTenantSessionVerified) return;
    if (
      window.location.pathname.startsWith('/tenant/') &&
      !tenantSession &&
      !isTenantPreviewMode
    ) {
      setActiveTab('tenant-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (userRole !== 'admin' && ADMIN_ONLY_TABS.includes(activeTab)) {
      setActiveTab('tenant-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (userRole === 'public' && TENANT_ONLY_TABS.includes(activeTab)) {
      setActiveTab('tenant-portal');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isAuthReady, isTenantSessionVerified, userRole, activeTab, tenantSession, isTenantPreviewMode]);

  // Send newly authenticated users to the dashboard for their role.
  useEffect(() => {
    if (!isAuthReady) return;
    if (previousRole.current !== userRole) {
      if (userRole === 'admin') setActiveTab('admin-dashboard');
      if (userRole === 'tenant') setActiveTab('tenant-portal');
    }
    previousRole.current = userRole;
  }, [isAuthReady, userRole]);

  useEffect(() => {
    if (userRole !== 'admin' || !user?.uid) {
      setUpdateRequests([]);
      setComplaints([]);
      setVacantFlats([]);
      setTenantDocs([]);
      setShowPendingRequestsPopup(false);
      hasShownRequestsPopupRef.current = false;
      return;
    }
    const unsubTenantDocs = subscribeOwnerTenantDocs(user.uid, setTenantDocs);
    const unsubReqs = subscribeTenantUpdateRequests(user.uid, setUpdateRequests);
    const unsubComplaints = subscribeAllComplaints(setComplaints);
    fetchAllVacantFlats().then(setVacantFlats).catch(() => setVacantFlats([]));
    return () => {
      unsubTenantDocs();
      unsubReqs();
      unsubComplaints();
    };
  }, [userRole, user?.uid]);

  // Auto-sync tenantName & phone to tenant_docs so new tenants without receipts can log in immediately
  const syncedTenantMetaRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!isAdmin || !user?.uid || tenants.length === 0) return;
    tenants.forEach((t) => {
      const phoneClean = t.phone && t.phone !== 'N/A' ? t.phone.trim() : '';
      if (!t.flatNo || !phoneClean) return;
      const syncKey = `${t.id}:${t.flatNo}:${phoneClean}:${t.status || 'active'}`;
      if (syncedTenantMetaRef.current.has(syncKey)) return;

      const existingDoc = tenantDocs.find(
        (d) => d.tenantId !== undefined && String(d.tenantId) === String(t.id)
      );
      if (
        existingDoc &&
        existingDoc.phone === phoneClean &&
        existingDoc.tenantName === t.name &&
        existingDoc.tenancyStatus === (t.status || 'active')
      ) {
        syncedTenantMetaRef.current.add(syncKey);
        return;
      }

      syncedTenantMetaRef.current.add(syncKey);
      saveTenantDocsToCloud(
        user.uid,
        t.flatNo,
        {
          tenantId: t.id,
          tenantName: t.name,
          phone: phoneClean,
          ...(t.tenancyId ? { tenancyId: t.tenancyId } : {}),
          tenancyStatus: t.status || 'active',
          moveInDate: t.moveInDate || '',
          moveOutDate: t.moveOutDate || '',
        },
        t.id
      ).catch((err) => {
        console.warn('Auto-sync tenant login metadata failed:', err);
        syncedTenantMetaRef.current.delete(syncKey);
      });
    });
  }, [isAdmin, user?.uid, tenants, tenantDocs]);

  useEffect(() => {
    if (
      isAdmin &&
      user?.uid &&
      pendingUpdateRequests.length > 0 &&
      !hasShownRequestsPopupRef.current
    ) {
      hasShownRequestsPopupRef.current = true;
      if (activeTab !== 'tenants') {
        setShowPendingRequestsPopup(true);
      }
    }
  }, [isAdmin, user?.uid, pendingUpdateRequests.length, activeTab]);

  const navigateToPublicHome = () => {
    setActiveTabState('search');
    window.history.replaceState({ tab: 'search' }, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewTenantPortal = (tenant: Tenant) => {
    if (!user?.uid) return;
    setPreviewReturnTab(activeTab);
    setTenantPreviewSession({
      flatNo: tenant.flatNo,
      mobile: tenant.phone,
      tenantName: tenant.name,
      tenantId: tenant.id,
      tenancyId: tenant.tenancyId,
      ownerId: user.uid,
      photoUrl: tenant.photoUrl,
      status: tenant.status || 'active',
      moveInDate: tenant.moveInDate,
      moveOutDate: tenant.moveOutDate,
    });
    setActiveTabState('tenant-portal');
    window.history.pushState({ tab: 'tenant-portal' }, '', TAB_TO_PATH['tenant-portal']);
  };

  const handleReturnFromTenantPreview = () => {
    setTenantPreviewSession(null);
    setActiveTab(isAdmin ? previewReturnTab : 'search');
  };

  const handleAdminLogout = async () => {
    setShowLogoutConfirm(false);
    setLogoutForTenant(false);
    setTenantToDelete(null);
    setReceiptToDelete(null);
    setViewingReceipt(null);
    setEditingReceiptId(null);
    setResult(null);
    setFormData(createInitialFormData());
    setTenantPreviewSession(null);
    clearStoredTenantSession();
    setTenantSession(null);
    setIsTenantSessionVerified(true);
    navigateToPublicHome();
    await logout();
  };

  const handleTenantLogout = async () => {
    setShowLogoutConfirm(false);
    setLogoutForTenant(false);
    clearStoredTenantSession();
    setTenantSession(null);
    setIsTenantSessionVerified(true);
    navigateToPublicHome();
  };

  const handleConfirmLogout = async () => {
    if (logoutForTenant) {
      await handleTenantLogout();
      return;
    }
    await handleAdminLogout();
  };

  const handleReset = () => {
    setFormData(createInitialFormData());
    setResult(null);
    setEditingReceiptId(null);
    setAutoFilledFromMonth(null);
  };

  const findExistingReceipt = (
    tenantId: number | string,
    _flatNo: string,
    rentMonth: string
  ): ReceiptRecord | undefined => {
    if (!isAdmin || !tenantId || !rentMonth) return undefined;
    const monthNorm = rentMonth.trim().toLowerCase();
    return receipts.find((r) => {
      const sameTenant =
        r.tenantId !== undefined &&
        r.tenantId !== null &&
        String(r.tenantId).trim() !== '' &&
        String(r.tenantId) === String(tenantId);
      const sameMonth = (r.rentMonth || '').trim().toLowerCase() === monthNorm;
      return sameTenant && sameMonth;
    });
  };

  const applyTenantAndMonthSelection = (
    tenantIdValue: string | number,
    targetMonth: string
  ) => {
    const tenant = tenants.find((t) => Number(t.id) === Number(tenantIdValue));
    const existingReceipt = findExistingReceipt(
      tenantIdValue,
      tenant?.flatNo || '',
      targetMonth
    );

    if (isAdmin && existingReceipt) {
      setEditingReceiptId(existingReceipt.id);
      setAutoFilledFromMonth(null);
      setFormData({
        tenantId: tenantIdValue,
        tenantName: existingReceipt.tenantName || tenant?.name || '',
        flatNo: existingReceipt.flatNo || tenant?.flatNo || '',
        rentMonth: targetMonth,
        paymentDate:
          existingReceipt.paymentDate || new Date().toISOString().split('T')[0],
        houseRent: Number(existingReceipt.houseRent) || 0,
        gasBill: Number(existingReceipt.gasBill) || 0,
        electricityBill: Number(existingReceipt.electricityBill) || 0,
        waterBill: Number(existingReceipt.waterBill) || 0,
        wifiBill: Number(existingReceipt.wifiBill) || 0,
        garbageBill: Number(existingReceipt.garbageBill) || 0,
        previousDue: Number(existingReceipt.previousDue) || 0,
        paidAmount: Number(existingReceipt.paidAmount) || 0,
      });
      setResult(null);
      return;
    }

    setEditingReceiptId(null);
    const isGuest = !isAdmin;

    let autoPreviousDue = 0;
    let prevDueMonth: string | null = null;
    if (!isGuest && receipts.length > 0) {
      const tenantHistory = receipts
        .filter((r) => {
          const sameTenant =
            r.tenantId !== undefined &&
            r.tenantId !== null &&
            String(r.tenantId).trim() !== '' &&
            String(r.tenantId) === String(tenantIdValue);
          const notCurrentMonth =
            (r.rentMonth || '').trim().toLowerCase() !==
            targetMonth.trim().toLowerCase();
          return sameTenant && notCurrentMonth;
        })
        .sort(
          (a, b) =>
            getRecordTimestamp(b.createdAt, b.paymentDate) -
            getRecordTimestamp(a.createdAt, a.paymentDate)
        );

      if (tenantHistory.length > 0) {
        const rawPrevBalance = Number(tenantHistory[0].remainingDue) || 0;
        const normalizedPrevBalance = normalizeCarryForwardBalance(rawPrevBalance);
        if (normalizedPrevBalance !== 0) {
          autoPreviousDue = normalizedPrevBalance;
          prevDueMonth = tenantHistory[0].rentMonth || null;
        }
      }
    }

    setAutoFilledFromMonth(prevDueMonth);

    setFormData((prev) => ({
      ...prev,
      tenantId: tenantIdValue,
      tenantName: tenant ? tenant.name : '',
      flatNo: tenant ? tenant.flatNo : '',
      rentMonth: targetMonth,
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
        : tenant &&
          landlord.defaultGarbageBill !== undefined &&
          landlord.defaultGarbageBill !== null
        ? Number(landlord.defaultGarbageBill)
        : 0,
      previousDue: isGuest ? 0 : autoPreviousDue,
      electricityBill: 0,
      paidAmount: 0,
      paymentDate: new Date().toISOString().split('T')[0],
    }));
    setResult(null);
  };

  const handleInputChange = (id: keyof BillData, value: string | number) => {
    if (id === 'tenantId') {
      if (!value) {
        setEditingReceiptId(null);
        setFormData((prev) => ({ ...prev, tenantId: '', tenantName: '', flatNo: '' }));
        setAutoFilledFromMonth(null);
        return;
      }
      applyTenantAndMonthSelection(value, formData.rentMonth);
      return;
    }

    if (id === 'rentMonth') {
      const nextMonth = String(value);
      if (isAdmin && formData.tenantId) {
        applyTenantAndMonthSelection(formData.tenantId, nextMonth);
      } else {
        setFormData((prev) => ({ ...prev, rentMonth: nextMonth }));
      }
      return;
    }

    if (id === 'previousDue') {
      setAutoFilledFromMonth(null);
    }
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleCalculateSubmit = async (e: React.FormEvent, liveTotalBill: number) => {
    e.preventDefault();
    if (isAdmin && !formData.tenantId) {
      toast.error('Please select a tenant first!');
      return;
    }

    const paid = Number(formData.paidAmount) || 0;
    const total = liveTotalBill;
    const due = total - paid;
    const selectedTenantObj = isAdmin
      ? tenants.find((t) => Number(t.id) === Number(formData.tenantId))
      : undefined;

    const normalizedTenantId =
      isAdmin && formData.tenantId !== '' && !isNaN(Number(formData.tenantId))
        ? Number(formData.tenantId)
        : formData.tenantId;

    const finalData = {
      ...formData,
      tenantId: normalizedTenantId,
      tenantName: isAdmin ? formData.tenantName : 'আনুমানিক হিসাব (Estimate)',
      flatNo: isAdmin ? formData.flatNo || selectedTenantObj?.flatNo || '' : 'ESTIMATE',
      tenantPhone: isAdmin ? selectedTenantObj?.phone || '' : '',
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
        r.tenantId !== undefined &&
        r.tenantId !== null &&
        String(r.tenantId).trim() !== '' &&
        String(r.tenantId) === String(formData.tenantId);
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
    } catch (err) {
      console.error('Failed to save receipt:', err);
      toast.error(
        err instanceof Error
          ? `বিল সেভ করতে সমস্যা হয়েছে: ${err.message}`
          : 'বিল সেভ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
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
      ...normalizeDriveFileUrls(
        tenantToDelete.otherDocUrls,
        tenantToDelete.otherDocUrl
      ),
    ].filter((u): u is string => Boolean(u));

    if (docUrls.length > 0) {
      await Promise.allSettled(
        docUrls.map((url) =>
          deleteFileFromDrive(url, landlord.driveUploadScriptUrl, {
            confirmed: true,
            requireAdmin: true,
          })
        )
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

  const tenantActiveSection: TenantPortalSection =
    activeTab === 'tenant-receipts'
      ? 'receipts'
      : activeTab === 'tenant-complaints'
      ? 'complaints'
      : activeTab === 'tenant-profile'
      ? 'profile'
      : 'bills';

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        landlord={landlord}
        user={user}
        isAdmin={isAdmin && !isTenantPreviewMode}
        isSigningIn={isSigningIn}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        tenantSession={activeTenantSession}
        tenantPreviewMode={isTenantPreviewMode}
        pendingRequestCount={isAdmin ? pendingUpdateRequests.length : 0}
        pendingComplaintCount={isAdmin ? pendingComplaintsCount : 0}
        onSignIn={handleSignIn}
        onRequestLogout={() => {
          setLogoutForTenant(false);
          setShowLogoutConfirm(true);
        }}
        onTenantLogout={() => {
          if (isTenantPreviewMode) {
            handleReturnFromTenantPreview();
            return;
          }
          setLogoutForTenant(true);
          setShowLogoutConfirm(true);
        }}
      />

      {isTenantPreviewMode && activeTenantSession && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-950">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <p className="text-xs sm:text-sm font-medium text-emerald-950">
              আপনি অ্যাডমিন হিসেবে{' '}
              <span className="font-bold text-emerald-800">
                {activeTenantSession.tenantName} (ফ্ল্যাট {activeTenantSession.flatNo})
              </span>
              -এর পোর্টাল দেখছেন।
            </p>
            <button
              type="button"
              onClick={handleReturnFromTenantPreview}
              className="shrink-0 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 cursor-pointer"
            >
              অ্যাডমিন পোর্টালে ফিরে যান
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
        {authError && !isAdmin && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800 shadow-sm">
            {authError}
          </div>
        )}

        {isAdmin && !isTenantPreviewMode && (!landlord.houseName || !landlord.name || !landlord.mobile) && activeTab !== 'landlord' && (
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
            <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'admin-dashboard' && isAdmin && (
              <AdminDashboard
                landlord={landlord}
                tenants={tenants}
                receipts={receipts}
                vacantFlats={vacantFlats}
                complaints={complaints}
                pendingRequests={pendingUpdateRequests}
                onNavigate={setActiveTab}
                onViewReceipt={setViewingReceipt}
              />
            )}

            {activeTab === 'admin-vacant' && isAdmin && <VacantFlatsManager />}

            {activeTab === 'admin-notices-complaints' && isAdmin && (
              <div className="space-y-6">
                <NoticesManager />
                <AdminComplaintsManager complaints={complaints} />
              </div>
            )}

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
                complaints={complaints}
                activeSubTab={settingsSubTab}
                onSubTabChange={setSettingsSubTabAndPath}
                onSignIn={handleSignIn}
                onRequestLogout={() => {
                  setLogoutForTenant(false);
                  setShowLogoutConfirm(true);
                }}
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
                ownerId={user?.uid || ''}
                tenants={tenantsWithDocuments}
                tenancyHistory={tenancyHistory}
                receipts={receipts}
                driveScriptUrl={landlord.driveUploadScriptUrl}
                updateRequests={updateRequests}
                onApproveUpdateRequest={async (req) => {
                  if (!user?.uid) return;
                  await approveTenantUpdateRequest(user.uid, req);
                  const hasReqTenantId =
                    req.tenantId !== undefined &&
                    req.tenantId !== null &&
                    String(req.tenantId).trim() !== '';
                  const matchedTenant = tenants.find((t) =>
                    hasReqTenantId
                      ? String(t.id) === String(req.tenantId)
                      : (t.flatNo || '').trim().toUpperCase() ===
                        (req.flatNo || '').trim().toUpperCase()
                  );
                  if (matchedTenant) {
                    await handleSaveTenant({
                      ...matchedTenant,
                      name: req.requestedName.trim(),
                      phone: req.requestedMobile.trim(),
                      ...(req.photoUrl ? { photoUrl: req.photoUrl } : {}),
                      ...(req.nidUrl ? { nidUrl: req.nidUrl } : {}),
                      ...(req.otherDocUrls !== undefined
                        ? { otherDocUrls: req.otherDocUrls }
                        : {}),
                      ...(req.otherDocUrl ? { otherDocUrl: req.otherDocUrl } : {}),
                    });
                  }
                }}
                onRejectUpdateRequest={async (requestId) => {
                  await rejectTenantUpdateRequest(requestId);
                }}
                onSignIn={handleSignIn}
                onSaveTenant={async (updatedTenant) => {
                  await handleSaveTenant(updatedTenant);
                  if (user?.uid && updatedTenant.flatNo) {
                    const isExistingTenant = tenants.some(
                      (tenant) => String(tenant.id) === String(updatedTenant.id)
                    );
                    const docUrlsToSave = normalizeDriveFileUrls(
                      updatedTenant.otherDocUrls,
                      updatedTenant.otherDocUrl
                    );
                    await saveTenantDocsToCloud(
                      user.uid,
                      updatedTenant.flatNo,
                      {
                        tenantId: updatedTenant.id,
                        tenantName: updatedTenant.name,
                        phone: updatedTenant.phone && updatedTenant.phone !== 'N/A' ? updatedTenant.phone : '',
                        ...(updatedTenant.tenancyId ? { tenancyId: updatedTenant.tenancyId } : {}),
                        tenancyStatus: updatedTenant.status || 'active',
                        moveInDate: updatedTenant.moveInDate || '',
                        ...(updatedTenant.photoUrl ? { photoUrl: updatedTenant.photoUrl } : {}),
                        ...(updatedTenant.nidUrl ? { nidUrl: updatedTenant.nidUrl } : {}),
                        ...(!isExistingTenant && docUrlsToSave.length > 0
                          ? { otherDocUrls: docUrlsToSave }
                          : {}),
                      },
                      updatedTenant.id
                    );

                    // If this flat was listed as To-Let, mark it unavailable automatically
                    if (!isExistingTenant && (updatedTenant.status || 'active') === 'active') {
                      try {
                        const targetKey = updatedTenant.flatNo.trim().toUpperCase().replace(/\s+/g, '');
                        const allVacant = await fetchAllVacantFlats();
                        const matchingVacant = allVacant.filter(
                          (v) =>
                            v.isAvailable &&
                            (v.flatNumber || v.flatNo || '').trim().toUpperCase().replace(/\s+/g, '') === targetKey
                        );
                        if (matchingVacant.length > 0) {
                          await Promise.all(
                            matchingVacant.map((v) => updateVacantFlat(v.id, { isAvailable: false }))
                          );
                          const nextVacant = await fetchAllVacantFlats();
                          setVacantFlats(nextVacant);
                        }
                      } catch (err) {
                        console.warn('Could not auto-clear vacant flat:', err);
                      }
                    }
                  }
                }}
                onMoveOutTenant={async ({
                  tenant,
                  moveOutDate,
                  moveOutNote,
                  remainingDue,
                  settleDue,
                  addToVacant,
                }) => {
                  await handleMoveOutTenant({
                    tenant,
                    moveOutDate,
                    moveOutNote,
                    remainingDue,
                    settleDue,
                  });
                  if (addToVacant) {
                    try {
                      const targetKey = (tenant.flatNo || '').trim().toUpperCase().replace(/\s+/g, '');
                      const allVacant = await fetchAllVacantFlats();
                      const existing = allVacant.find(
                        (v) =>
                          (v.flatNumber || v.flatNo || '').trim().toUpperCase().replace(/\s+/g, '') === targetKey
                      );
                      const payload = {
                        flatNo: tenant.flatNo,
                        flatNumber: tenant.flatNo,
                        rent: Number(tenant.fixedRent) || 0,
                        rentAmount: Number(tenant.fixedRent) || 0,
                        details: `ভাড়াটিয়া বিদায় (${moveOutDate}) — খালি হয়েছে।`,
                        isAvailable: true,
                      };
                      if (existing) {
                        await updateVacantFlat(existing.id, payload);
                      } else {
                        await createVacantFlat(payload);
                      }
                      const nextVacant = await fetchAllVacantFlats();
                      setVacantFlats(nextVacant);
                    } catch (err) {
                      console.warn('Could not auto-add vacant flat:', err);
                    }
                  }
                }}
                onReadmitTenant={handleReadmitTenant}
                onRequestDeleteTenant={setTenantToDelete}
                onViewTenantPortal={handleViewTenantPortal}
                onViewReceipt={setViewingReceipt}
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

            {(activeTab === 'tenant-portal' ||
              activeTab === 'tenant-receipts' ||
              activeTab === 'tenant-complaints' ||
              activeTab === 'tenant-profile') && (
              <TenantPortalView
                session={activeTenantSession}
                activeSection={tenantActiveSection}
                onLoginSuccess={(nextSession) => {
                  if (isTenantPreviewMode) {
                    setTenantPreviewSession(nextSession);
                    return;
                  }
                  storeTenantSession(nextSession);
                  setTenantSession(nextSession);
                  setIsTenantSessionVerified(true);
                }}
                onUpdateSession={(nextSession) => {
                  if (isTenantPreviewMode) {
                    setTenantPreviewSession(nextSession);
                    return;
                  }
                  storeTenantSession(nextSession);
                  setTenantSession(nextSession);
                  setIsTenantSessionVerified(true);
                }}
                onViewReceipt={setViewingReceipt}
              />
            )}
            </Suspense>
          </motion.div>
        </AnimatePresence>

        <ReceiptModal
          receipt={viewingReceipt}
          landlord={landlord}
          tenants={tenants}
          onClose={() => setViewingReceipt(null)}
        />

        {showPendingRequestsPopup &&
          pendingUpdateRequests.length > 0 &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              className="fixed inset-0 top-0 left-0 right-0 bottom-0 !m-0 w-screen h-dvh z-[999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              onClick={(e) => {
                if (e.target === e.currentTarget) setShowPendingRequestsPopup(false);
              }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="relative z-[1000] bg-white w-full max-w-md max-h-[90dvh] rounded-2xl border border-[#E2E8F0] shadow-xl overflow-y-auto"
              >
                <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-emerald-500 to-teal-500" />
                <div className="p-6 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                      <Bell className="w-5 h-5" strokeWidth={2} />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-slate-900">
                        নতুন তথ্য পরিবর্তনের রিকোয়েস্ট!
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        <span className="font-bold text-emerald-700">
                          {toBengaliDigits(pendingUpdateRequests.length)} জন
                        </span>{' '}
                        ভাড়াটিয়া নাম বা মোবাইল নম্বর পরিবর্তনের জন্য অনুমোদনের অপেক্ষায় আছেন।
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                    {pendingUpdateRequests.slice(0, 5).map((req) => (
                      <span
                        key={req.id}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        ফ্ল্যাট {req.flatNo} ({req.currentName})
                      </span>
                    ))}
                    {pendingUpdateRequests.length > 5 && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500">
                        +{toBengaliDigits(pendingUpdateRequests.length - 5)} আরও
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPendingRequestsPopup(false)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                    >
                      পরে দেখব
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPendingRequestsPopup(false);
                        setActiveTab('tenants');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>ভাড়াটিয়া পেজে যান</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>,
            document.body
          )}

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
            logoutForTenant ? (
              <>
                আপনি কি{' '}
                <span className="font-extrabold text-slate-900">
                  {tenantSession?.tenantName || 'ভাড়াটিয়া'} (ফ্ল্যাট {tenantSession?.flatNo || '—'})
                </span>{' '}
                থেকে লগআউট করতে চান?
              </>
            ) : (
              <>
                আপনি কি আপনার একাউন্ট{' '}
                <span className="font-extrabold text-slate-900">{user?.email || 'Admin'}</span> থেকে লগআউট করতে চান?
              </>
            )
          }
          confirmLabel="হ্যাঁ, লগআউট"
          cancelLabel="বাতিল (Cancel)"
          variant="warning"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          }
          onConfirm={handleConfirmLogout}
          onCancel={() => {
            setShowLogoutConfirm(false);
            setLogoutForTenant(false);
          }}
        />
        </main>

        <Footer landlord={landlord} onNavigate={setActiveTab} />
      </div>
    </div>
  );
};

export default MainPage;
