export type UserRole = 'public' | 'tenant' | 'admin';

export interface LandlordInfo {
  houseName: string;
  houseNo: string;
  name: string;
  mobile: string;
  address: string;
  postCode?: string;
  defaultGasBill?: number;
  defaultGarbageBill?: number;
  defaultWaterBill?: number;
  defaultElectricityRate?: number;
  driveUploadScriptUrl?: string;
}

export type TenantStatus = 'active' | 'moved_out';
export type TenancyStatus = 'active' | 'closed';
export type FlatStatus = 'occupied' | 'vacant' | 'maintenance';

export interface Tenant {
  id: number;
  name: string;
  address: string;
  phone: string;
  flatNo: string;
  flatId?: string;
  tenancyId?: string;
  status?: TenantStatus;
  moveInDate?: string;
  moveOutDate?: string;
  moveOutNote?: string;
  previousFlatNos?: string[];
  fixedRent?: number;
  fixedWifi?: number;
  photoUrl?: string;
  nidUrl?: string;
  otherDocUrls?: string[];
  otherDocUrl?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface TenancyHistoryItem {
  id: string;
  tenancyId: string;
  tenantId: number;
  flatId: string;
  flatNo: string;
  tenantName: string;
  tenantPhone?: string;
  monthlyRent: number;
  fixedWifi?: number;
  moveInDate: string;
  moveOutDate?: string;
  moveOutNote?: string;
  remainingDue?: number;
  status: TenancyStatus;
  ownerId: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface ActivityLogItem {
  id?: string;
  action:
    | 'TENANT_CREATED'
    | 'TENANT_UPDATED'
    | 'TENANT_MOVED_OUT'
    | 'TENANT_READMITTED'
    | 'TENANCY_CREATED'
    | 'FINAL_SETTLEMENT'
    | 'FLAT_STATUS_CHANGED';
  adminId: string;
  tenantId?: number;
  tenancyId?: string;
  flatId?: string;
  flatNo?: string;
  description: string;
  createdAt?: any;
}

export interface BillData {
  tenantId: number | string;
  tenancyId?: string;
  flatId?: string;
  tenantName: string;
  tenantPhone?: string;
  flatNo: string;
  rentMonth: string;
  paymentDate: string;
  houseRent: number;
  gasBill: number;
  electricityBill: number;
  waterBill?: number;
  wifiBill: number;
  garbageBill: number;
  previousDue: number;
  paidAmount: number;
}

export interface CalculationResult extends BillData {
  totalBill: number;
  remainingDue: number;
  isLatePaid?: boolean;
  settledInMonth?: string;
}

export interface ReceiptRecord extends CalculationResult {
  id: string;
  ownerId?: string;
  landlordInfo?: LandlordInfo;
  tenantPhone?: string;
  phone?: string;
  createdAt?: any;
  updatedAt?: any;
  flatNoNorm?: string;
  tenantNameNorm?: string;
  tenantPhoneNorm?: string;
  houseNameNorm?: string;
  houseNoNorm?: string;
  landlordNameNorm?: string;
  landlordMobileNorm?: string;
}

export interface NoticeItem {
  id: string;
  title: string;
  description: string;
  category: 'জরুরি' | 'সাধারণ' | string;
  date?: string;
  isPinned?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface VacantFlatItem {
  id: string;
  flatNumber?: string;
  flatNo?: string;
  floor?: string;
  rooms?: string;
  bedrooms?: number;
  baths?: number;
  rentAmount?: number;
  rent?: number;
  details?: string;
  isAvailable: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface BuildingRuleItem {
  id: string;
  title: string;
  description: string;
  order: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface TenantSession {
  flatNo: string;
  mobile: string;
  tenantName: string;
  tenantId?: number | string;
  tenancyId?: string;
  ownerId?: string;
  photoUrl?: string;
  status?: TenantStatus;
  moveInDate?: string;
  moveOutDate?: string;
}

export interface TenantUpdateRequest {
  id: string;
  ownerId: string;
  tenantId?: number | string;
  flatNo: string;
  currentName: string;
  currentMobile: string;
  requestedName: string;
  requestedMobile: string;
  photoUrl?: string;
  nidUrl?: string;
  otherDocUrls?: string[];
  otherDocUrl?: string;
  receiptIds?: string[];
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: any;
  updatedAt?: any;
}

export interface ComplaintItem {
  id: string;
  ownerId: string;
  tenantId?: number | string;
  tenancyId?: string;
  flatId?: string;
  flatNo: string;
  tenantName: string;
  mobile: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in_progress' | 'resolved';
  adminNote?: string;
  createdAt?: any;
  updatedAt?: any;
}

export type Tab =
  | 'search'
  | 'calculator'
  | 'notices'
  | 'vacant'
  | 'rules'
  | 'contact'
  | 'tenant-portal'
  | 'tenant-receipts'
  | 'tenant-complaints'
  | 'tenant-profile'
  | 'admin-dashboard'
  | 'admin-vacant'
  | 'admin-notices-complaints'
  | 'history'
  | 'tenants'
  | 'landlord';
