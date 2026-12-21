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

export interface DoctorPerformanceRow {
  userId: number;
  clinicId?: number | null;
  doctorName: string;
  email: string;
  whatsappPhone?: string | null;
  clinicName?: string | null;
  specialty?: string | null;
  city?: string | null;
  address?: string | null;
  locationUrl?: string | null;
  imageUrl?: string | null;
  licenseNumber?: string | null;
  verificationDocUrl?: string | null;
  ownerIdCardUrl?: string | null;
  idCardFrontUrl?: string | null;
  idCardBackUrl?: string | null;
  multiDoctor?: boolean;
  clinicDoctorsJson?: string | null;
  inviteCode?: string | null;
  clinicStatus?: string | null;
  userStatus: string;
  createdAt?: string | null;
  activeOffersCount: number;
  totalBookings: number;
  completedVisits: number;
  grossRevenue: number;
  platformFeesGenerated: number;
  totalSettled: number;
  currentDebt: number;
  creditLimit: number;
  strikesCount: number;
}

export interface BloggerPerformanceRow {
  userId: number;
  fullName: string;
  email: string;
  whatsappPhone?: string | null;
  userStatus: string;
  commissionTier?: number;
  totalFollowers: number;
  socialAccounts?: string | null;
  expectedMonthlyBookings?: string | null;
  contentBio?: string | null;
  inviteCode?: string | null;
  idCardFrontUrl?: string | null;
  idCardBackUrl?: string | null;
  createdAt?: string | null;
  activeLinksCount: number;
  totalClicks: number;
  totalBookings: number;
  completedVisits: number;
  totalEarned: number;
  availableBalance: number;
  pendingBalance: number;
  lockedBalance: number;
  totalWithdrawn: number;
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
  inviteCode?: string;
  referredByUserId?: number;
  socialAccounts?: string;
  totalFollowers?: number;
  expectedMonthlyBookings?: string;
  contentBio?: string;
  verificationDocUrl?: string;
  ownerIdCardUrl?: string;
  idCardFrontUrl?: string;
  idCardBackUrl?: string;
  clinicName?: string;
  clinicAddress?: string;
  clinicLocationUrl?: string;
  clinicImageUrl?: string;
  isMultiDoctor?: boolean;
  clinicDoctorsJson?: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: UserProfile;
  refreshToken?: string;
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
  totalFollowers?: number | null;
  termsAccepted?: boolean | null;
  convertedUserId?: number | null;
  convertedEmail?: string | null;
  convertedStatus?: string | null;
  contacted?: boolean;
  contactedAt?: string | null;
  adminNotes?: string | null;
}

export interface Clinic {
  id: number;
  ownerUserId: number;
  name: string;
  specialty: string;
  city: string;
  address?: string;
  locationUrl?: string;
  imageUrl?: string;
  phone?: string;
  additionalPhones?: string;
  licenseNumber?: string;
  verificationDocUrl?: string;
  ownerIdCardUrl?: string;
  creditLimit: number;
  currentDebt: number;
  prepaidBalance: number;
  strikesCount: number;
  status: 'PENDING_APPROVAL' | 'ACTIVE' | 'RESTRICTED' | 'SUSPENDED' | 'ARCHIVED';
  acceptingBookings: boolean;
  multiDoctor?: boolean;
  clinicDoctorsJson?: string;
  socialLinksJson?: string;
}

export interface ClinicPostItem {
  id: number;
  clinicId: number;
  title: string;
  description?: string | null;
  specialty?: string | null;
  beforeImageUrl?: string | null;
  afterImageUrl: string;
  createdAt: string;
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
  waitingTimeMinutes?: number;
  availableSlots?: string;
  performingDoctors?: string;
  portfolioJson?: string;
  approvalStatus: 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED';
  featured?: boolean;
  rejectionReason?: string;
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
  assignedDoctorId?: string | null;
  assignedDoctorName?: string | null;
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
  confirmedAppointments: number;
  completedPatients: number;
}

export interface DoctorAnalytics {
  totalBookings: number;
  confirmedAppointments: number;
  completedPatients: number;
  pendingFollowUps: number;
  noShowOrCancelled: number;
  attendanceRatePercent: number;
  grossRevenue: number;
  totalCommissionsCharged: number;
  totalPaidSettlements: number;
  netClinicProfit: number;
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
  clinicImageUrl?: string;
  city: string;
  title: string;
  description?: string;
  specialty: string;
  originalPrice?: number;
  offerPrice: number;
  bloggerCommissionPercent: number;
  estimatedBloggerProfit: number;
  waitingTimeMinutes?: number;
  availableSlots?: string;
  performingDoctors?: string;
  featured?: boolean;
}

export interface BloggerClinicProfile {
  id: number;
  name: string;
  specialty: string;
  city: string;
  address?: string;
  locationUrl?: string;
  imageUrl?: string;
  phone?: string;
  additionalPhones?: string;
  licenseNumber?: string;
  verified: boolean;
  services: MarketplaceOffer[];
}

export interface AffiliateLinkSummary {
  id: number;
  serviceId?: number | null;
  clinicId?: number;
  linkType?: 'SERVICE' | 'CLINIC' | string;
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
}

export interface ClinicSettlement {
  id: number;
  clinicId: number;
  clinicName?: string;
  clinicCity?: string;
  doctorName?: string;
  doctorPhone?: string;
  clinicCurrentDebt?: number;
  clinicCreditLimit?: number;
  amount: number;
  bloggerReleasedAmount?: number;
  platformShareAmount?: number;
  settlementType: 'DEBT_PAYMENT' | 'PREPAID_TOPUP';
  paymentMethod: 'INSTAPAY' | 'E_WALLET';
  senderAccount?: string;
  transferReference: string;
  receiptUrl?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  adminNote?: string;
  reviewedByName?: string;
  reviewedAt?: string;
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
  receiptUrl?: string;
  adminNote?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface PlatformSetting {
  key: string;
  value: string;
  description?: string;
}

export interface BloggerAnalytics {
  totalClicks: number;
  totalBookings: number;
  completedVisits: number;
  conversionRatePercent: number;
  totalEarned: number;
  chart: DailyPoint[];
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

export interface BookingAuditLog {
  id: number;
  bookingId: number;
  fromStatus?: BookingStatus;
  toStatus: BookingStatus;
  changedByUserId?: number;
  note?: string;
  createdAt: string;
}

export interface ClinicViolation {
  id: number;
  clinicId: number;
  bookingId?: number;
  reason: string;
  strikeNumber: number;
  actionTaken: 'WARNING' | 'RESTRICTED' | 'SUSPENDED';
  createdByAdminId: number;
  createdAt: string;
}

export interface ClinicRiskAlert {
  clinicId: number;
  clinicName: string;
  clinicStatus: Clinic['status'];
  strikesCount: number;
  totalBookings: number;
  noShowOrCancelledCount: number;
  riskRatePercent: number;
  thresholdPercent: number;
}

export interface AdminFinanceSummary {
  completedBookingsCount: number;
  grossBookingsVolume: number;
  platformProfit: number;
  bloggerCommissionsTotal: number;
  moneyInFromClinics: number;
  moneyOutToBloggers: number;
  netCashflow: number;
  pendingClinicReceivables: number;
  pendingBloggerPayables: number;
  chart: {
    date: string;
    moneyIn: number;
    moneyOut: number;
    platformProfit: number;
  }[];
}
