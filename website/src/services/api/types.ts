export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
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
  offers: PublicOffer[];
}

export interface ResolveReferral {
  offerToken: string;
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
