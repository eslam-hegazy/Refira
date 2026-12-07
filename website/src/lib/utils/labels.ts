export type Lang = 'ar' | 'en';

export const SPECIALTIES = [
  { key: 'DERMATOLOGY', ar: 'جلدية وليزر', en: 'Dermatology & Laser' },
  { key: 'DENTAL', ar: 'أسنان وتجميل', en: 'Dental & Cosmetic' },
  { key: 'PLASTIC_SURGERY', ar: 'جراحة تجميل', en: 'Plastic Surgery' },
  { key: 'NUTRITION', ar: 'تغذية وعلاج السمنة', en: 'Nutrition' },
] as const;

export function tSpecialty(key: string | undefined, lang: Lang): string {
  if (!key) return '';
  const found = SPECIALTIES.find((s) => s.key === key.toUpperCase());
  return found ? found[lang] : key;
}

export function tCurrency(lang: Lang): string {
  return lang === 'ar' ? 'ج.م' : 'EGP';
}

const DAYS: Record<string, { ar: string; en: string }> = {
  SAT: { ar: 'السبت', en: 'Sat' },
  SUN: { ar: 'الأحد', en: 'Sun' },
  MON: { ar: 'الإثنين', en: 'Mon' },
  TUE: { ar: 'الثلاثاء', en: 'Tue' },
  WED: { ar: 'الأربعاء', en: 'Wed' },
  THU: { ar: 'الخميس', en: 'Thu' },
  FRI: { ar: 'الجمعة', en: 'Fri' },
};

export function tDay(day: string, lang: Lang): string {
  return DAYS[day]?.[lang] ?? day;
}

export interface ParsedSlot {
  day: string;
  from: string;
  to: string;
  slotMinutes: number;
}

export interface ParsedDoctor {
  name: string;
  title: string;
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

export function discountPercent(orig?: number, offer?: number): number | null {
  if (!orig || !offer || orig <= offer) return null;
  return Math.round(((orig - offer) / orig) * 100);
}
