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

/**
 * Normalizes previous month's balance carried forward into next month's bill:
 * - Positive small dues (> 0 and < 5 taka) are waived to 0.
 * - Positive dues >= 5 taka are carried forward exactly.
 * - Negative advance/overpaid balances (< 0, even -1) are ALWAYS kept and deducted.
 */
export const normalizeCarryForwardBalance = (balance: number): number => {
  const num = Number(balance) || 0;
  return num > 0 && num < 5 ? 0 : num;
};

/**
 * Extracts the best available timestamp (ms) for comparing receipt recency:
 * prefers updatedAt, then createdAt, then paymentDate.
 */
const getReceiptRecencyTimestamp = (rec: {
  updatedAt?: any;
  createdAt?: any;
  paymentDate?: string;
}): number => {
  if (rec.updatedAt) {
    const updatedTs = getRecordTimestamp(rec.updatedAt);
    if (Number.isFinite(updatedTs) && updatedTs > 0) return updatedTs;
  }
  const createdTs = getRecordTimestamp(rec.createdAt, rec.paymentDate);
  return Number.isFinite(createdTs) ? createdTs : 0;
};

/**
 * Deduplicates receipts in two stages and sorts newest first:
 * 1. By unique document `id` (keeping the most recently updated copy).
 * 2. By billing period key (`flatNo` + `tenant` + `rentMonth`), keeping only
 *    the most recently updated/created record for each flat/tenant/month.
 */
export const deduplicateReceipts = <
  T extends {
    id?: string;
    flatNo?: string;
    flatNoNorm?: string;
    tenantId?: number | string;
    tenantName?: string;
    rentMonth?: string;
    paymentDate?: string;
    createdAt?: any;
    updatedAt?: any;
  }
>(
  items: readonly T[]
): T[] => {
  // Stage 1: Deduplicate by document id
  const byId = new Map<string, T>();
  const noIdItems: T[] = [];
  for (const item of items) {
    const docId = (item.id || '').toString().trim();
    if (!docId) {
      noIdItems.push(item);
      continue;
    }
    const existing = byId.get(docId);
    if (!existing || getReceiptRecencyTimestamp(item) >= getReceiptRecencyTimestamp(existing)) {
      byId.set(docId, item);
    }
  }

  // Stage 2: Deduplicate by composite billing period key (flatNo + tenant + rentMonth)
  const byPeriod = new Map<string, T>();
  for (const item of [...byId.values(), ...noIdItems]) {
    const flatKey = (item.flatNoNorm || item.flatNo || '')
      .toString()
      .trim()
      .toLowerCase()
      .replace(/[\s\-_,.]/g, '');
    const monthKey = (item.rentMonth || '')
      .toString()
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
    const tenantKey =
      item.tenantId !== undefined &&
      item.tenantId !== null &&
      String(item.tenantId).trim() !== ''
        ? `id:${String(item.tenantId).trim()}`
        : `name:${(item.tenantName || '').toString().trim().toLowerCase().replace(/\s+/g, ' ')}`;

    if (!flatKey || !monthKey) {
      // Preserve records missing flat/month under their own unique key
      const fallbackKey = `doc:${item.id || Math.random().toString(36).slice(2)}`;
      byPeriod.set(fallbackKey, item);
      continue;
    }

    const periodKey = `${flatKey}__${tenantKey}__${monthKey}`;
    const existing = byPeriod.get(periodKey);
    if (!existing || getReceiptRecencyTimestamp(item) >= getReceiptRecencyTimestamp(existing)) {
      byPeriod.set(periodKey, item);
    }
  }

  // Sort newest first
  return Array.from(byPeriod.values()).sort(
    (a, b) => getReceiptRecencyTimestamp(b) - getReceiptRecencyTimestamp(a)
  );
};
