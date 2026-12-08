export type Lang = 'ar' | 'en';

export const SPECIALTIES = [
  { key: 'DERMATOLOGY', ar: 'جلدية وليزر', en: 'Dermatology & Laser' },
  { key: 'DENTAL', ar: 'أسنان وتجميل', en: 'Dental & Cosmetic' },
  { key: 'PLASTIC_SURGERY', ar: 'جراحة تجميل', en: 'Plastic Surgery' },
  { key: 'NUTRITION', ar: 'تغذية وعلاج السمنة', en: 'Nutrition' },
  { key: 'MULTI_SPECIALTY', ar: 'مركز متعدد التخصصات', en: 'Multi-Specialty Center' },
] as const;

const CITIES: Record<string, { ar: string; en: string }> = {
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

export function tCity(city: string | undefined, lang: Lang): string {
  if (!city) return '';
  return CITIES[city.trim().toUpperCase()]?.[lang] ?? city;
}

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
