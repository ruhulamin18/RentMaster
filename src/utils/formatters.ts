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

export const formatWhatsAppUrl = (mobile: string): string => {
  const digits = (mobile || '').replace(/\D/g, '');
  if (!digits) return 'https://wa.me/8801712011254';
  if (digits.startsWith('88')) return `https://wa.me/${digits}`;
  return `https://wa.me/88${digits}`;
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export const toBengaliDigits = (val: number | string): string => {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
};
