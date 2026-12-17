export type Role =
  | 'SUPER_ADMIN'
  | 'FINANCE_ADMIN'
  | 'SUPPORT_AGENT'
  | 'DOCTOR'
  | 'RECEPTIONIST'
  | 'BLOGGER';

export type UserStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  whatsappPhone?: string;
  role: Role;
  permissions: string[];
  status: UserStatus;
  mustChangePassword: boolean;
  clinicId?: number | null;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: UserProfile;
}

export interface LandingLead {
  id: number;
  leadType: 'DOCTOR' | 'BLOGGER';
  fullName: string;
  entityName?: string;
  specialtyOrNiche?: string;
  city?: string;
  whatsappPhone: string;
  createdAt: string;
  converted: boolean;
  socialAccounts: { platform: string; profileUrl: string; followersCount: number }[];
}

export interface Clinic {
  id: number;
  ownerUserId: number;
  name: string;
  specialty: string;
  city: string;
  address?: string;
  phone?: string;
  licenseNumber?: string;
  creditLimit: number;
  currentDebt: number;
  prepaidBalance: number;
  strikesCount: number;
  status: 'PENDING_APPROVAL' | 'ACTIVE' | 'RESTRICTED' | 'SUSPENDED' | 'ARCHIVED';
  acceptingBookings: boolean;
}

export interface ClinicServiceItem {
  id: number;
  clinicId: number;
  title: string;
  description?: string;
  specialty: string;
  originalPrice?: number;
  offerPrice: number;
  bloggerCommissionPercent: number;
  maxDailyBookings?: number;
  approvalStatus: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  rejectionReason?: string;
  featured?: boolean;
}

export interface StaffMember {
  staffId: number;
  userId: number;
  fullName: string;
  email: string;
  whatsappPhone?: string;
  active: boolean;
  createdAt: string;
}

export type BookingStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'FORCE_COMPLETED'
  | 'NO_SHOW'
  | 'CANCELLED'
  | 'EXPIRED';

export interface BookingView {
  id: number;
  bookingCode: string;
  clinicId: number;
  serviceId: number;
  affiliateLinkId?: number;
  patientName: string;
  patientPhone: string;
  preferredDate?: string;
  priceSnapshot: number;
  bloggerCommissionPercentSnapshot: number;
  bloggerCommissionAmount: number;
  platformFeeAmount: number;
  status: BookingStatus;
  receptionNotes?: string;
  checkedInByUserId?: number;
  checkedInAt?: string;
  settledWithClinic: boolean;
  createdAt: string;
}

export interface DailyPoint {
  date: string;
  totalBookings: number;
  completedPatients: number;
}

export interface DoctorAnalytics {
  totalBookings: number;
  completedPatients: number;
  pendingFollowUps: number;
  noShowOrCancelled: number;
  attendanceRatePercent: number;
  currentDebt: number;
  creditLimit: number;
  prepaidBalance: number;
  strikesCount: number;
  chart: DailyPoint[];
}

export interface MarketplaceOffer {
  serviceId: number;
  clinicId: number;
  clinicName: string;
  city: string;
  title: string;
  description?: string;
  specialty: string;
  originalPrice?: number;
  offerPrice: number;
  bloggerCommissionPercent: number;
  estimatedBloggerProfit: number;
  featured?: boolean;
}

export interface AffiliateLinkSummary {
  id: number;
  serviceId: number;
  serviceTitle: string;
  clinicName: string;
  refCode: string;
  promoCode: string;
  shareUrl: string;
  status: string;
  clicksCount: number;
  totalBookings: number;
  pendingBookings: number;
  completedBookings: number;
  conversionRatePercent: number;
  totalCommissionEarned: number;
  createdAt: string;
}

export interface AffiliateLinkDetails {
  summary: AffiliateLinkSummary;
  bookings: {
    bookingCode: string;
    status: BookingStatus;
    preferredDate?: string;
    commissionAmount: number;
    settledWithClinic: boolean;
    createdAt: string;
    checkedInAt?: string;
  }[];
}

export interface Wallet {
  id: number;
  userId: number;
  pendingBalance: number;
  availableBalance: number;
  lockedBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  defaultPaymentMethod?: 'INSTAPAY' | 'E_WALLET' | null;
  defaultDestinationAccount?: string | null;
  minPayoutAmount?: number;
  maxPayoutAmount?: number;
  updatedAt?: string;
}

export interface LedgerTransaction {
  id: number;
  txType: string;
  clinicId?: number;
  walletId?: number;
  bookingId?: number;
  referenceId?: number;
  amount: number;
  direction: 'CREDIT' | 'DEBIT';
  description: string;
  createdAt: string;
}

export interface ClinicSettlement {
  id: number;
  clinicId: number;
  amount: number;
  settlementType: 'DEBT_PAYMENT' | 'PREPAID_TOPUP';
  paymentMethod: 'INSTAPAY' | 'E_WALLET';
  transferReference: string;
  receiptUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  createdAt: string;
}

export interface PayoutRequest {
  id: number;
  walletId: number;
  bloggerUserId: number;
  bloggerName?: string;
  bloggerEmail?: string;
  bloggerPhone?: string;
  amount: number;
  paymentMethod: 'INSTAPAY' | 'E_WALLET';
  destinationAccount: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  transferReference?: string;
  adminNote?: string;
  reviewedByAdminId?: number;
  reviewedAt?: string;
  createdAt: string;
}

export interface PayoutSummary {
  pendingCount: number;
  pendingAmount: number;
  approvedCount: number;
  approvedAmount: number;
  rejectedCount: number;
  rejectedAmount: number;
}

export interface PlatformSetting {
  key: string;
  value: string;
  description?: string;
}
