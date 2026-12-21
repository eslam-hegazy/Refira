export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
}

export interface PublicClinicPost {
  id: number;
  title: string;
  description?: string | null;
  specialty?: string | null;
  beforeImageUrl?: string | null;
  afterImageUrl: string;
  createdAt?: string;
}

export interface PublicClinicSummary {
  clinicToken: string;
  name: string;
  specialty: string;
  specialties: string[];
  city: string;
  address?: string;
  imageUrl?: string;
  verified: boolean;
  socialLinksJson?: string;
  offersCount: number;
  minPrice?: number | null;
  postsCount: number;
}

export interface PublicOffer {
  offerToken: string;
  clinicToken: string;
  clinicName: string;
  clinicImageUrl?: string;
  clinicAddress?: string;
  clinicLocationUrl?: string;
  clinicPhone?: string;
  clinicAdditionalPhones?: string;
  clinicLicenseNumber?: string;
  clinicVerified: boolean;
  city: string;
  title: string;
  description?: string;
  specialty: string;
  originalPrice?: number;
  offerPrice: number;
  waitingTimeMinutes?: number;
  availableSlots?: string;
  performingDoctors?: string;
  portfolioJson?: string;
  bookingsCount?: number;
  featured?: boolean;
}

export interface PublicClinic {
  clinicToken: string;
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
  socialLinksJson?: string;
  doctorsJson?: string;
  offers: PublicOffer[];
  posts?: PublicClinicPost[];
}

export interface ResolveReferral {
  offerToken?: string | null;
  clinicToken?: string | null;
  linkType?: 'SERVICE' | 'CLINIC' | string;
  refCode: string;
  promoCode?: string;
  redirectPath: string;
  attributionWindowDays: number;
}

export interface BookingConfirmation {
  bookingCode: string;
  otpCode: string;
  qrToken: string;
  serviceTitle: string;
  clinicName: string;
  clinicAddress?: string;
  clinicLocationUrl?: string;
  clinicPhone?: string;
  amountToPayAtClinic: number;
  preferredDate?: string;
  preferredSlot?: string;
  referralApplied: boolean;
}
