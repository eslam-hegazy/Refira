import { z } from 'zod';
import type { Language } from '../../context/LanguageContext';

export function normalizeEgyptPhone(raw: string): string {
  const converted = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^\d+]/g, '');

  if (converted.startsWith('+20')) return '0' + converted.slice(3);
  if (converted.startsWith('0020')) return '0' + converted.slice(4);
  if (converted.startsWith('20') && converted.length === 12) return '0' + converted.slice(2);
  return converted;
}

const MSG = {
  ar: {
    nameMin: 'الاسم لازم يكون 3 أحرف على الأقل',
    nameMax: 'الاسم طويل جداً',
    clinicRequired: 'اسم العيادة مطلوب',
    specialtyRequired: 'اختر التخصص الطبي',
    cityRequired: 'اختر المدينة أو المنطقة',
    phoneRequired: 'رقم الواتساب مطلوب',
    phoneInvalid: 'أدخل رقم موبايل مصري صحيح (مثال: 01012345678)',
    urlInvalid: 'أدخل رابط صحيح يبدأ بـ https://',
    urlRequired: 'رابط الحساب مطلوب',
    platformRequired: 'اختر المنصة',
    platformDuplicate: 'لا يمكن تكرار نفس المنصة أكثر من مرة',
    followersRequired: 'عدد المتابعين مطلوب',
    followersInvalid: 'أدخل رقم متابعين صحيح (500 على الأقل)',
    nicheRequired: 'اختر مجال المحتوى',
    minOnePlatform: 'أضف منصة واحدة على الأقل',
    termsRequired: 'يجب الموافقة على الشروط والأحكام وسياسة الخصوصية',
  },
  en: {
    nameMin: 'Name must be at least 3 characters',
    nameMax: 'Name is too long',
    clinicRequired: 'Clinic name is required',
    specialtyRequired: 'Please select a medical specialty',
    cityRequired: 'Please select a city / area',
    phoneRequired: 'WhatsApp number is required',
    phoneInvalid: 'Enter a valid Egyptian mobile number (e.g., 01012345678)',
    urlInvalid: 'Enter a valid URL starting with https://',
    urlRequired: 'Profile URL is required',
    platformRequired: 'Please select a platform',
    platformDuplicate: 'Each platform can only be added once',
    followersRequired: 'Followers count is required',
    followersInvalid: 'Enter a valid followers count (at least 500)',
    nicheRequired: 'Please select your content niche',
    minOnePlatform: 'Please add at least one platform',
    termsRequired: 'You must agree to the Terms & Conditions and Privacy Policy',
  },
} as const;

function isValidHttpUrl(val: string): boolean {
  try {
    const u = new URL(val);
    return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.');
  } catch {
    return false;
  }
}

export function createDoctorLeadSchema(lang: Language) {
  const m = MSG[lang];
  return z.object({
    fullName: z.string().trim().min(3, m.nameMin).max(120, m.nameMax),
    entityName: z.string().trim().min(2, m.clinicRequired).max(150, m.nameMax),
    specialtyOrNiche: z.string().trim().min(1, m.specialtyRequired),
    city: z.string().trim().min(1, m.cityRequired),
    whatsappPhone: z
      .string()
      .trim()
      .min(1, m.phoneRequired)
      .transform(normalizeEgyptPhone)
      .refine((val) => /^01[0125][0-9]{8}$/.test(val), { message: m.phoneInvalid }),
    socialUrl: z
      .string()
      .trim()
      .max(300, m.urlInvalid)
      .refine((v) => !v || isValidHttpUrl(v), { message: m.urlInvalid })
      .optional()
      .or(z.literal('')),
    termsAccepted: z.boolean().refine((v) => v === true, { message: m.termsRequired }),
    website: z.string().optional(),
  });
}

export function createBloggerLeadSchema(lang: Language) {
  const m = MSG[lang];
  const socialAccountItem = z.object({
    platform: z.enum(['INSTAGRAM', 'TIKTOK', 'YOUTUBE', 'FACEBOOK'], {
      message: m.platformRequired,
    }),
    profileUrl: z
      .string()
      .trim()
      .min(1, m.urlRequired)
      .max(300, m.urlInvalid)
      .refine(isValidHttpUrl, { message: m.urlInvalid }),
    followersCount: z
      .string()
      .trim()
      .min(1, m.followersRequired)
      .refine((v) => /^\d+$/.test(v) && Number(v) >= 500 && Number(v) <= 500_000_000, {
        message: m.followersInvalid,
      }),
  });

  return z.object({
    fullName: z.string().trim().min(3, m.nameMin).max(120, m.nameMax),
    specialtyOrNiche: z.string().trim().min(1, m.nicheRequired),
    whatsappPhone: z
      .string()
      .trim()
      .min(1, m.phoneRequired)
      .transform(normalizeEgyptPhone)
      .refine((val) => /^01[0125][0-9]{8}$/.test(val), { message: m.phoneInvalid }),
    socialAccounts: z
      .array(socialAccountItem)
      .min(1, m.minOnePlatform)
      .max(4)
      .superRefine((accounts, ctx) => {
        const seen = new Set<string>();
        accounts.forEach((acc, idx) => {
          if (seen.has(acc.platform)) {
            ctx.addIssue({
              code: 'custom',
              path: [idx, 'platform'],
              message: m.platformDuplicate,
            });
          } else {
            seen.add(acc.platform);
          }
        });
      }),
    termsAccepted: z.boolean().refine((v) => v === true, { message: m.termsRequired }),
    website: z.string().optional(),
  });
}

export type DoctorLeadFormValues = z.input<ReturnType<typeof createDoctorLeadSchema>>;
export type BloggerLeadFormValues = z.input<ReturnType<typeof createBloggerLeadSchema>>;
