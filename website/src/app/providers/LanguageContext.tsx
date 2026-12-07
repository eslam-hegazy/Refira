import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { setApiLang } from '../../services/api/client';
import type { Lang } from '../../lib/utils/labels';

interface LangContextValue {
  lang: Lang;
  toggleLang: () => void;
}

const LanguageContext = createContext<LangContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('refira_web_lang') === 'en' ? 'en' : 'ar'));

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('refira_web_lang', lang);
    setApiLang(lang);
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));

  return <LanguageContext.Provider value={{ lang, toggleLang }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
