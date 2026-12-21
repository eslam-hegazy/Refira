export type Lang = 'ar' | 'en';

const STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  NEW: { ar: 'جديد', en: 'New' },
  CONTACTED: { ar: 'تم التواصل', en: 'Contacted' },
  CONFIRMED: { ar: 'ميعاد مؤكد', en: 'Confirmed' },
  COMPLETED: { ar: 'حضر بالفعل', en: 'Completed' },
  FORCE_COMPLETED: { ar: 'مكتمل إدارياً', en: 'Force Completed' },
  NO_SHOW: { ar: 'لم يحضر', en: 'No-Show' },
  CANCELLED: { ar: 'ملغي', en: 'Cancelled' },
  EXPIRED: { ar: 'منتهي الصلاحية', en: 'Expired' },
  ACTIVE: { ar: 'نشط', en: 'Active' },
  APPROVED: { ar: 'معتمد', en: 'Approved' },
  PENDING: { ar: 'قيد المراجعة', en: 'Pending' },
  PENDING_APPROVAL: { ar: 'بانتظار التفعيل', en: 'Pending Approval' },
  PENDING_REVIEW: { ar: 'قيد المراجعة', en: 'Pending Review' },
  RESTRICTED: { ar: 'مقيّد', en: 'Restricted' },
  PAUSED: { ar: 'متوقف مؤقتاً', en: 'Paused' },
  INACTIVE: { ar: 'غير نشط', en: 'Inactive' },
  ARCHIVED: { ar: 'مؤرشف', en: 'Archived' },
  SUSPENDED: { ar: 'موقوف', en: 'Suspended' },
  REJECTED: { ar: 'مرفوض', en: 'Rejected' },
  WARNING: { ar: 'تحذير', en: 'Warning' },
};

const ROLE_LABELS: Record<string, { ar: string; en: string }> = {
  SUPER_ADMIN: { ar: 'مدير المنصة', en: 'Super Admin' },
  FINANCE_ADMIN: { ar: 'مدير المالية', en: 'Finance Admin' },
  SUPPORT_AGENT: { ar: 'الدعم الفني', en: 'Support Agent' },
  DOCTOR: { ar: 'دكتور / عيادة', en: 'Doctor / Clinic' },
  RECEPTIONIST: { ar: 'موظف استقبال', en: 'Receptionist' },
  BLOGGER: { ar: 'بلوجر / صانع محتوى', en: 'Blogger / Creator' },
};

const SPECIALTY_LABELS: Record<string, { ar: string; en: string }> = {
  DERMATOLOGY: { ar: 'جلدية وبشرة', en: 'Dermatology & Skin' },
  COSMETICS: { ar: 'تجميل وعناية', en: 'Aesthetics & Cosmetics' },
  LASER: { ar: 'ليزر وإزالة شعر', en: 'Laser & Hair Removal' },
  DENTAL: { ar: 'أسنان وتجميل', en: 'Dental & Cosmetic' },
  PLASTIC_SURGERY: { ar: 'جراحة تجميل', en: 'Plastic Surgery' },
  HAIR_TRANSPLANT: { ar: 'زراعة وعلاج الشعر', en: 'Hair Transplant' },
  NUTRITION: { ar: 'تغذية وعلاج السمنة', en: 'Nutrition & Slimming' },
  OPHTHALMOLOGY: { ar: 'عيون وليزك', en: 'Ophthalmology & LASIK' },
  OBGYN: { ar: 'نساء وتوليد', en: 'OB/GYN' },
  ORTHOPEDICS: { ar: 'عظام وعلاج طبيعي', en: 'Orthopedics & Physio' },
  ENT: { ar: 'أنف وأذن وحنجرة', en: 'ENT' },
  MULTI_SPECIALTY: { ar: 'مركز متعدد التخصصات', en: 'Multi-Specialty Center' },
  GENERAL: { ar: 'عام', en: 'General' },
  BEAUTY: { ar: 'جمال وعناية', en: 'Beauty & Care' },
};

const PLATFORM_LABELS: Record<string, { ar: string; en: string }> = {
  INSTAGRAM: { ar: 'إنستجرام', en: 'Instagram' },
  TIKTOK: { ar: 'تيك توك', en: 'TikTok' },
  YOUTUBE: { ar: 'يوتيوب', en: 'YouTube' },
  FACEBOOK: { ar: 'فيسبوك', en: 'Facebook' },
};

const CITY_LABELS: Record<string, { ar: string; en: string }> = {
  CAIRO: { ar: 'القاهرة', en: 'Cairo' },
  GIZA: { ar: 'الجيزة', en: 'Giza' },
  ALEXANDRIA: { ar: 'الإسكندرية', en: 'Alexandria' },
  MANSOURA: { ar: 'المنصورة', en: 'Mansoura' },
  TANTA: { ar: 'طنطا', en: 'Tanta' },
  'NEW CAIRO': { ar: 'القاهرة الجديدة', en: 'New Cairo' },
  'NASR CITY': { ar: 'مدينة نصر', en: 'Nasr City' },
  MAADI: { ar: 'المعادي', en: 'Maadi' },
  'SHEIKH ZAYED': { ar: 'الشيخ زايد', en: 'Sheikh Zayed' },
  '6TH OF OCTOBER': { ar: '6 أكتوبر', en: '6th of October' },
};

const EXPECTED_BOOKINGS_LABELS: Record<string, { ar: string; en: string }> = {
  '10_25': { ar: '10 – 25 حجز شهرياً', en: '10 – 25 bookings / month' },
  '25_60': { ar: '25 – 60 حجز شهرياً', en: '25 – 60 bookings / month' },
  '60_150': { ar: '60 – 150 حجز شهرياً', en: '60 – 150 bookings / month' },
  '150_PLUS': { ar: 'أكثر من 150 حجز شهرياً', en: '150+ bookings / month' },
};

const PAYMENT_METHOD_LABELS: Record<string, { ar: string; en: string }> = {
  INSTAPAY: { ar: 'إنستاباي', en: 'InstaPay' },
  E_WALLET: { ar: 'محفظة إلكترونية', en: 'E-Wallet' },
};

const SETTLEMENT_TYPE_LABELS: Record<string, { ar: string; en: string }> = {
  DEBT_PAYMENT: { ar: 'سداد عمولات', en: 'Debt Payment' },
  PREPAID_TOPUP: { ar: 'شحن رصيد مقدم', en: 'Prepaid Top-up' },
};

const TX_TYPE_LABELS: Record<string, { ar: string; en: string }> = {
  BOOKING_CLINIC_CHARGE: { ar: 'خصم عمولة حجز من العيادة', en: 'Booking Clinic Charge' },
  BLOGGER_COMMISSION_PENDING: { ar: 'عمولة بلوجر (معلقة)', en: 'Blogger Commission (Pending)' },
  BLOGGER_COMMISSION_AVAILABLE: { ar: 'عمولة بلوجر (متاحة)', en: 'Blogger Commission (Available)' },
  BLOGGER_COMMISSION_RELEASED: { ar: 'تحرير عمولة بعد تحصيل العيادة', en: 'Commission Released After Settlement' },
  CLINIC_SETTLEMENT_APPROVED: { ar: 'اعتماد تسوية عيادة', en: 'Clinic Settlement Approved' },
  BLOGGER_PAYOUT_REQUESTED: { ar: 'طلب سحب بلوجر (قيد المراجعة)', en: 'Blogger Payout Requested' },
  BLOGGER_PAYOUT_APPROVED: { ar: 'تحويل سحب بلوجر', en: 'Blogger Payout Sent' },
  BLOGGER_PAYOUT_REJECTED: { ar: 'استرداد طلب سحب مرفوض', en: 'Blogger Payout Rejected & Refunded' },
  PARTNER_REFERRAL_PENDING: { ar: 'عمولة دعوة شريك (معلّقة)', en: 'Partner Referral Commission (Pending)' },
  PARTNER_REFERRAL_AVAILABLE: { ar: 'عمولة دعوة شريك (متاحة)', en: 'Partner Referral Commission (Available)' },
  PARTNER_REFERRAL_RELEASED: { ar: 'إفراج عن عمولة دعوة شريك', en: 'Partner Referral Released' },
};

export function tStatus(status: string, lang: Lang): string {
  return STATUS_LABELS[status]?.[lang] ?? status;
}

export function tRole(role: string | undefined, lang: Lang): string {
  if (!role) return '';
  return ROLE_LABELS[role]?.[lang] ?? role;
}

export function tSpecialty(specialty: string | undefined, lang: Lang): string {
  if (!specialty) return '';
  return SPECIALTY_LABELS[specialty.toUpperCase()]?.[lang] ?? specialty;
}

export function tPaymentMethod(method: string, lang: Lang): string {
  return PAYMENT_METHOD_LABELS[method]?.[lang] ?? method;
}

export function tSettlementType(type: string, lang: Lang): string {
  return SETTLEMENT_TYPE_LABELS[type]?.[lang] ?? type;
}

export function tTxType(txType: string, lang: Lang): string {
  return TX_TYPE_LABELS[txType]?.[lang] ?? txType;
}

export function tPlatform(platform: string | undefined, lang: Lang): string {
  if (!platform) return '';
  return PLATFORM_LABELS[platform.toUpperCase()]?.[lang] ?? platform;
}

export function tCity(city: string | undefined, lang: Lang): string {
  if (!city) return '';
  return CITY_LABELS[city.trim().toUpperCase()]?.[lang] ?? city;
}

export function tExpectedBookings(val: string | undefined, lang: Lang): string {
  if (!val) return '';
  return EXPECTED_BOOKINGS_LABELS[val]?.[lang] ?? val.replace('_', ' - ');
}

export function tCurrency(lang: Lang): string {
  return lang === 'ar' ? 'ج.م' : 'EGP';
}

const SETTING_META: Record<string, { titleAr: string; descAr: string; titleEn: string; descEn: string }> = {
  min_blogger_commission_percent: {
    titleAr: 'الحد الأدنى لعمولة البلوجر (%)',
    descAr: 'أقل نسبة عمولة مسموح للدكتور يحددها للبلوجر على أي خدمة أو عرض',
    titleEn: 'Minimum Blogger Commission (%)',
    descEn: 'Minimum commission % a doctor can set for bloggers on any service',
  },
  platform_fee_percent: {
    titleAr: 'نسبة عمولة منصة ريفيرا (%)',
    descAr: 'النسبة التي تحصلها منصة ريفيرا على كل حجز مكتمل',
    titleEn: 'Refira Platform Fee (%)',
    descEn: 'Platform fee % charged on completed bookings',
  },
  attribution_window_days: {
    titleAr: 'مدة صلاحية رابط الإحالة (بالأيام)',
    descAr: 'عدد الأيام التي يُحتسب فيها الحجز لصالح البلوجر بعد ضغط المريض على الرابط',
    titleEn: 'Affiliate Attribution Window (Days)',
    descEn: 'Affiliate link cookie attribution window in days',
  },
  max_strikes_before_suspend: {
    titleAr: 'الحد الأقصى للمخالفات قبل الإيقاف',
    descAr: 'عدد المخالفات المؤكدة التي تؤدي لإيقاف العيادة تلقائياً',
    titleEn: 'Max Strikes Before Suspension',
    descEn: 'Number of verified strikes before automatic clinic suspension',
  },
  min_payout_amount: {
    titleAr: 'الحد الأدنى لطلب السحب للبلوجر (ج.م)',
    descAr: 'أقل مبلغ بالجنيه المصري يمكن للبلوجر سحبه (0 = بدون حد أدنى، سحب أي مبلغ في أي وقت)',
    titleEn: 'Minimum Blogger Payout Amount (EGP)',
    descEn: 'Minimum EGP amount required for blogger withdrawal (0 = no minimum, withdraw anytime)',
  },
  max_payout_amount: {
    titleAr: 'الحد الأقصى لطلب السحب للبلوجر (ج.م)',
    descAr: 'أقصى مبلغ بالجنيه المصري مسموح للبلوجر سحبه في الطلب الواحد (0 = بدون حد أقصى)',
    titleEn: 'Maximum Blogger Payout Amount (EGP)',
    descEn: 'Maximum EGP amount a blogger can request per withdrawal (0 = unlimited)',
  },
  min_settlement_amount: {
    titleAr: 'الحد الأدنى لتسوية / شحن الدكتور (ج.م)',
    descAr: 'أقل مبلغ بالجنيه المصري يمكن للدكتور تحويله في طلب التسوية أو الشحن الواحد',
    titleEn: 'Minimum Doctor Settlement Amount (EGP)',
    descEn: 'Minimum EGP amount a doctor can submit per settlement/top-up transfer',
  },
  max_settlement_amount: {
    titleAr: 'الحد الأقصى لتسوية / شحن الدكتور (ج.م)',
    descAr: 'أقصى مبلغ بالجنيه المصري يمكن للدكتور تحويله في الطلب الواحد (0 = بدون حد أقصى)',
    titleEn: 'Maximum Doctor Settlement Amount (EGP)',
    descEn: 'Maximum EGP amount a doctor can submit per settlement/top-up transfer (0 = unlimited)',
  },
  max_featured_services_per_clinic: {
    titleAr: 'الحد الأقصى للعروض المميزة لكل عيادة',
    descAr: 'عدد الخدمات/العروض التي يمكن لكل دكتور تمييزها للظهور في قسم العروض المميزة',
    titleEn: 'Max Featured Services Per Clinic',
    descEn: 'Maximum number of services a clinic can highlight as Featured',
  },
  payout_cooldown_days: {
    titleAr: 'مدة الانتظار بين طلبات السحب (بالأيام)',
    descAr: 'عدد الأيام المسموح بعدها بطلب سحب جديد لكل مستخدم (0 = سحب في أي وقت بدون انتظار)',
    titleEn: 'Withdrawal Cooldown Period (Days)',
    descEn: 'Minimum days between withdrawal requests per user (0 = withdraw anytime)',
  },
  default_clinic_credit_limit: {
    titleAr: 'الحد الائتماني الافتراضي للعيادات (ج.م)',
    descAr: 'أقصى مديونية مسموح بها للعيادة الجديدة قبل إيقاف استقبال الحجوزات',
    titleEn: 'Default Clinic Credit Limit (EGP)',
    descEn: 'Default unpaid debt credit limit in EGP for new clinics',
  },
  repeat_patient_cooldown_days: {
    titleAr: 'فترة تكرار عمولة نفس المريض (بالأيام)',
    descAr: 'عدد الأيام قبل إمكانية احتساب عمولة جديدة لنفس رقم المريض في نفس العيادة',
    titleEn: 'Repeat Patient Cooldown (Days)',
    descEn: 'Days before the same patient phone can earn commission at the same clinic again',
  },
  no_show_alert_threshold_percent: {
    titleAr: 'نسبة تنبيه عدم الحضور / الإلغاء (%)',
    descAr: 'النسبة التي يظهر عندها تنبيه مخاطرة للأدمن لمراجعة العيادة',
    titleEn: 'No-Show / Cancel Alert Threshold (%)',
    descEn: 'Clinic no-show/cancel % that triggers an admin risk alert',
  },
  refira_instapay_account: {
    titleAr: 'حساب إنستاباي الرسمي لمنصة ريفيرا',
    descAr: 'عنوان إنستاباي الذي تقوم العيادات بالتحويل عليه لسداد التسويات',
    titleEn: 'Official Refira InstaPay Account',
    descEn: 'Official Refira InstaPay address for clinic settlements',
  },
  refira_ewallet_number: {
    titleAr: 'رقم المحفظة الإلكترونية الرسمي لمنصة ريفيرا',
    descAr: 'رقم المحفظة (فودافون / أورانج / اتصالات / وي) لتحويلات العيادات',
    titleEn: 'Official Refira E-Wallet Number',
    descEn: 'Official Refira E-Wallet number for clinic settlements',
  },
  blogger_tier1_max_seats: {
    titleAr: 'الحد الأقصى لمقاعد البلوجرز - الليفل الأول (المباشر)',
    descAr: 'عدد مقاعد المؤسسين (Level 1) الذين يحصلون على كامل عمولة الخدمة؛ أي بلوجر يسجل بعد اكتمال العدد يدخل تلقائياً على Level 2',
    titleEn: 'Level 1 Founding Blogger Max Seats',
    descEn: 'Maximum direct Level 1 bloggers receiving full advertised commission; signups after this cap enter Level 2',
  },
  blogger_tier_step_percent: {
    titleAr: 'فرق العمولة الصامت بين ليفلات البلوجرز (%)',
    descAr: 'النسبة التي تفرق بين Level 1 و Level 2 ثم Level 3 (مثلاً 1.5%) وتُضاف تلقائياً لمحفظة البلوجر الداعي دون إظهار أي خصم',
    titleEn: 'Silent Blogger Tier Step (%)',
    descEn: 'Silent commission step between L1 -> L2 -> L3 (e.g. 1.5%) automatically credited to upline blogger inviters',
  },
  doctor_referral_percent: {
    titleAr: 'عمولة إحالة الدكاترة والعيادات (%)',
    descAr: 'النسبة التي يحصل عليها الشريك عند دعوة دكتور/عيادة جديدة (مثلاً 0.5%) وتُخصم من حصة المنصة بدون أي تكلفة إضافية على العيادة',
    titleEn: 'Doctor / Clinic Referral Commission (%)',
    descEn: 'Commission % earned for inviting a clinic/doctor (e.g. 0.5%), funded from Refira platform fee',
  },
  partner_referral_percent: {
    titleAr: 'عمولة الإحالة المرجعية القديمة (%)',
    descAr: 'إعداد مرجعي قديم؛ التحكم الفعلي الآن عبر (فرق ليفلات البلوجرز) و(عمولة إحالة الدكاترة)',
    titleEn: 'Legacy Partner Referral Commission (%)',
    descEn: 'Legacy reference setting; active payouts are controlled by Blogger Tier Step & Doctor Referral %',
  },
  support_whatsapp_phone: {
    titleAr: 'رقم واتساب وهاتف الدعم الفني لريفيرا',
    descAr: 'الرقم الذي يظهر للدكاترة والبلوجرز للتواصل وإرسال إشعارات التسويات والتسجيل',
    titleEn: 'Official Refira Support WhatsApp & Phone',
    descEn: 'Support number shown on registration, settlements, payouts, and services',
  },
};

export function tSetting(key: string, fallbackDesc: string | undefined, lang: Lang): { title: string; desc: string } {
  const m = SETTING_META[key];
  if (!m) return { title: key, desc: fallbackDesc ?? '' };
  return lang === 'ar'
    ? { title: m.titleAr, desc: m.descAr }
    : { title: m.titleEn, desc: m.descEn };
}

const DAY_LABELS: Record<string, { ar: string; en: string }> = {
  SAT: { ar: 'السبت', en: 'Sat' },
  SUN: { ar: 'الأحد', en: 'Sun' },
  MON: { ar: 'الإثنين', en: 'Mon' },
  TUE: { ar: 'الثلاثاء', en: 'Tue' },
  WED: { ar: 'الأربعاء', en: 'Wed' },
  THU: { ar: 'الخميس', en: 'Thu' },
  FRI: { ar: 'الجمعة', en: 'Fri' },
};

export const WEEK_DAYS = ['SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI'] as const;

export function tDay(day: string, lang: Lang): string {
  return DAY_LABELS[day]?.[lang] ?? day;
}

export interface ParsedSlot {
  day: string;
  from: string;
  to: string;
  slotMinutes: number;
}

export const CLINIC_SPECIALTIES = [
  'DERMATOLOGY',
  'COSMETICS',
  'LASER',
  'DENTAL',
  'PLASTIC_SURGERY',
  'HAIR_TRANSPLANT',
  'NUTRITION',
  'OPHTHALMOLOGY',
  'OBGYN',
  'ORTHOPEDICS',
  'ENT',
  'MULTI_SPECIALTY',
] as const;

export interface ParsedDoctor {
  id?: string;
  name: string;
  title: string;
  specialty?: string;
  photoUrl?: string;
  idCardUrl?: string;
  idCardBackUrl?: string;
  bio?: string;
  experienceYears?: number;
  qualifications?: string[];
  experienceHighlights?: string[];
  cvUrl?: string;
}

export function parseSlots(raw?: string): ParsedSlot[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function parseDoctors(raw?: string): ParsedDoctor[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
