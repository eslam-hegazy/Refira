import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Globe, LayoutDashboard, LogIn, Menu, Sparkles, Stethoscope, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefiraLogo } from '../../components/common/RefiraLogo';
import { useLanguage } from '../../context/LanguageContext';
import { getHomeRouteForRole, useAuth } from '../../../../app/providers/AuthContext';
import { getTranslations } from '../../content/i18n';
import type { LeadType } from '../../services/api/leadsApi';

interface NavbarProps {
  onSelectLeadType: (type: LeadType) => void;
}

export function Navbar({ onSelectLeadType }: NavbarProps) {
  const { lang, toggleLang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const t = getTranslations(lang);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const handleStartNow = () => {
    setMenuOpen(false);
    if (user) {
      navigate(getHomeRouteForRole(user.role));
    } else {
      navigate('/login');
    }
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCta = (type: LeadType) => {
    setMenuOpen(false);
    onSelectLeadType(type);
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200/80'
          : 'bg-white/85 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-[72px] sm:h-[76px] items-center justify-between gap-3">
          <a
            href="#top"
            className="inline-flex items-center min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded-lg"
            aria-label={t.brand.homeAria}
          >
            <RefiraLogo size="md" showSub />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {t.nav.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-2.5 text-sm font-semibold text-slate-700 hover:text-[#0F4C5C] hover:bg-[#EAF4F6]/60 rounded-lg transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.nav.langSwitchAria}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 text-sm font-bold text-slate-700 hover:text-[#0F4C5C] bg-slate-100 hover:bg-[#EAF4F6] rounded-xl transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#0F4C5C]" />
              <span>{t.nav.langSwitch}</span>
            </button>
            <button
              type="button"
              onClick={handleStartNow}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-extrabold text-white bg-[#0F4C5C] hover:bg-[#0A3743] shadow-sm rounded-xl transition-all cursor-pointer whitespace-nowrap"
            >
              {user ? <LayoutDashboard className="w-4 h-4 text-[#FCD34D]" /> : <LogIn className="w-4 h-4 text-[#FCD34D]" />}
              <span>
                {user
                  ? (lang === 'ar' ? 'لوحة التحكم' : 'Dashboard')
                  : (lang === 'ar' ? 'ابدأ الآن / دخول' : 'Start Now / Login')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleCta('BLOGGER')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-bold text-[#0F4C5C] bg-white border-2 border-[#0F4C5C]/20 hover:border-[#0F4C5C] hover:bg-[#EAF4F6]/50 rounded-xl transition-all cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#F59E0B]" />
              <span>{t.nav.bloggerCta}</span>
            </button>
            <button
              type="button"
              onClick={() => handleCta('DOCTOR')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-bold text-slate-950 bg-[#F59E0B] hover:bg-[#D97706] hover:text-white shadow-sm shadow-[#F59E0B]/25 rounded-xl transition-all cursor-pointer whitespace-nowrap"
            >
              <Stethoscope className="w-4 h-4" />
              <span>{t.nav.doctorCta}</span>
            </button>
          </div>

          {/* Mobile Actions: Language Switcher + Hamburger */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.nav.langSwitchAria}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl text-sm font-bold text-[#0F4C5C] bg-slate-100 hover:bg-[#EAF4F6] transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>{t.nav.langSwitch}</span>
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-xl text-[#0F4C5C] hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden bg-white border-t border-slate-200 shadow-lg"
          >
            <div className="px-4 pt-3 pb-5 space-y-1">
              {t.nav.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-[44px] px-3.5 rounded-xl text-base font-semibold text-slate-700 hover:text-[#0F4C5C] hover:bg-[#EAF4F6]/60 transition-colors"
                >
                  {link.label}
                </a>
              ))}
              <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleStartNow}
                  className="sm:col-span-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-4 text-base font-extrabold text-white bg-[#0F4C5C] hover:bg-[#0A3743] rounded-xl transition-colors cursor-pointer"
                >
                  {user ? <LayoutDashboard className="w-4 h-4 text-[#FCD34D]" /> : <LogIn className="w-4 h-4 text-[#FCD34D]" />}
                  <span>
                    {user
                      ? (lang === 'ar' ? 'الدخول للوحة التحكم' : 'Open Dashboard')
                      : (lang === 'ar' ? 'ابدأ الآن / تسجيل الدخول' : 'Start Now / Sign In')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCta('DOCTOR')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 text-base font-bold text-slate-950 bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-xl transition-colors cursor-pointer"
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>{t.nav.doctorCta}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCta('BLOGGER')}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 text-base font-bold text-[#0F4C5C] bg-[#EAF4F6]/70 hover:bg-[#EAF4F6] rounded-xl transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                  <span>{t.nav.bloggerCta}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
