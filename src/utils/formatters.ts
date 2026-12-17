export const formatCurrency = (val: number): string => {
  return new Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT' })
    .format(val)
    .replace('BDT', '৳');
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}-${month}-${year}`;
};

export const getRecordTimestamp = (createdAt: any, fallbackDate?: string): number => {
  const dateObj =
    createdAt?.toDate?.() ||
    (createdAt instanceof Date ? createdAt : new Date(fallbackDate || 0));
  return dateObj.getTime();
};

export const cleanPhoneNumber = (mobile: string): string => {
  return (mobile || '').replace(/[^\d+]/g, '');
};

export const WHATSAPP_CONTACT_URL = 'https://wa.me/8801816648095';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export const toBengaliDigits = (val: number | string): string => {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
};

export const compareFlatAndName = (
  a: { flatNo?: string; tenantName?: string },
  b: { flatNo?: string; tenantName?: string }
): number => {
  const flatCompare = (a.flatNo || '').localeCompare(b.flatNo || '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });
  if (flatCompare !== 0) return flatCompare;
  return (a.tenantName || '').localeCompare(b.tenantName || '');
};

export const sortReceiptsByFlatAndName = <T extends { flatNo?: string; tenantName?: string }>(
  items: readonly T[]
): T[] => [...items].sort((a, b) => compareFlatAndName(a, b));
