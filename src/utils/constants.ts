import { User } from 'firebase/auth';
import { LandlordInfo, Tenant } from '../types';
import { ADMIN_EMAILS } from './adminEmails';

export { ADMIN_EMAILS } from './adminEmails';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const INITIAL_TENANTS: Tenant[] = [
  { id: 1, name: 'Md. Rasedul Islam', address: 'Ruppur, Shahzadpur', phone: '01718-876029', flatNo: '2A', fixedRent: 5500, fixedWifi: 160 },
  { id: 2, name: 'Habib', address: 'Ruppur, Shahzadpur', phone: '01700000000', flatNo: '2B', fixedRent: 4500, fixedWifi: 0 },
  { id: 3, name: 'Faruk', address: 'Ruppur, Shahzadpur', phone: '01100000000', flatNo: '2C', fixedRent: 2500, fixedWifi: 160 },
  { id: 4, name: 'Jamal', address: 'Ruppur, Shahzadpur', phone: '01714-511730', flatNo: '3A', fixedRent: 5500, fixedWifi: 160 },
  { id: 5, name: 'Abu Sayed', address: 'Ruppur, Shahzadpur', phone: '01800000000', flatNo: '3B', fixedRent: 4500, fixedWifi: 160 },
  { id: 6, name: 'Towfik', address: 'Ruppur, Shahzadpur', phone: '01800000000', flatNo: '3C', fixedRent: 2500, fixedWifi: 160 },
  { id: 7, name: 'Amina', address: 'Ruppur, Shahzadpur', phone: '01300000000', flatNo: '4A', fixedRent: 2500, fixedWifi: 130 },
  { id: 8, name: 'Liton', address: 'Ruppur, Shahzadpur', phone: '01819000000', flatNo: '1B', fixedRent: 4300, fixedWifi: 0 },
];

export const LANDLORD_DEFAULT: LandlordInfo = {
  houseName: '',
  houseNo: '',
  address: '',
  postCode: '6770',
  name: '',
  mobile: '',
  defaultGasBill: 0,
  defaultGarbageBill: 0,
  defaultWaterBill: 0,
};

export const UNAUTHORIZED_ADMIN_MESSAGE =
  'এই Gmail admin list-এ নেই। Landlord/Admin access পেতে অনুমোদিত Gmail দিয়ে sign in করুন।';

export const isAdminUser = (u: User | null): boolean => {
  return !!u?.email && ADMIN_EMAILS.includes(u.email.toLowerCase());
};

export const mergeTenants = (loaded: Tenant[]): Tenant[] => {
  return loaded.map((t) => {
    const initial = INITIAL_TENANTS.find((it) => it.id === t.id);
    if (initial) {
      return {
        ...initial,
        ...t,
        fixedRent: t.fixedRent !== undefined && t.fixedRent !== null ? t.fixedRent : initial.fixedRent,
        fixedWifi: t.fixedWifi !== undefined && t.fixedWifi !== null ? t.fixedWifi : initial.fixedWifi,
      };
    }
    return t;
  });
};

export const getStoredTenants = (): Tenant[] => {
  try {
    const stored = localStorage.getItem('rentmaster_tenants');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to read stored tenants:', e);
  }
  return INITIAL_TENANTS;
};
