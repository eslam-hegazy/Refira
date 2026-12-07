import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'ar' | 'en';

interface LanguageContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Always open in Arabic by default; users can switch to English via the navbar toggle.
  const [lang, setLangState] = useState<Language>('ar');
  const isRtl = lang === 'ar';

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = isRtl ? 'rtl' : 'ltr';
    document.title =
      lang === 'ar'
        ? 'ريفيرا (Refira) — زود حجوزات عيادتك المؤكدة بدون إعلانات مقدمة'
        : 'Refira — Grow Confirmed Clinic Bookings with Zero Upfront Ad Spend';
  }, [lang, isRtl]);

  const setLang = (next: Language) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));

  return (
    <LanguageContext.Provider value={{ lang, isRtl, setLang, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
