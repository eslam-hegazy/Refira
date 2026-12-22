import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Globe, Home, LayoutDashboard, LogIn, Menu, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../app/providers/LanguageContext';
import { getHomeRouteForRole, useAuth } from '../../../../app/providers/AuthContext';

export function WebsiteLayout({ children }: { children: ReactNode }) {
  const { lang, toggleLang } = useLanguage();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinks = [
    { to: '/explore', label: lang === 'ar' ? 'العيادات والعروض' : 'Clinics & Offers', end: true },
    { to: '/offers', label: lang === 'ar' ? 'كل العروض' : 'All Offers', end: false },
    { to: '/my-bookings', label: lang === 'ar' ? 'حجوزاتي' : 'My Bookings', end: false },
    { to: '/', label: lang === 'ar' ? 'عن ريفيرا' : 'About Refira', end: true },
  ];

  const dashboardRoute = user ? getHomeRouteForRole(user.role) : '/login';

  return (
    <div className="min-h-dvh flex flex-col bg-[#F8FAFC]">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link to="/explore" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F4C5C] text-[#F59E0B] flex items-center justify-center font-black text-lg shadow-xs">
              R
            </div>
            <div>
              <span className="font-black text-lg text-[#0F4C5C] leading-none block">
                {lang === 'ar' ? 'ريفيرا' : 'Refira'}
              </span>
              <span className="text-[10px] font-bold text-slate-500">
                {lang === 'ar' ? 'عروض العيادات المعتمدة' : 'Verified Clinic Offers'}
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1.5">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-xl text-sm font-bold transition-colors ${
                    isActive ? 'bg-[#EAF4F6] text-[#0F4C5C]' : 'text-slate-700 hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#0F4C5C] hover:bg-[#EAF4F6] min-h-[42px] cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
            </button>
            <Link
              to={dashboardRoute}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold text-xs shadow-xs min-h-[42px] transition"
            >
              {user ? <LayoutDashboard className="w-4 h-4 text-[#FCD34D]" /> : <LogIn className="w-4 h-4 text-[#FCD34D]" />}
              <span>
                {user
                  ? lang === 'ar'
                    ? 'لوحة التحكم'
                    : 'Dashboard'
                  : lang === 'ar'
                    ? 'دخول الشركاء'
                    : 'Partner Login'}
              </span>
            </Link>
            <Link
              to="/offers"
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] hover:text-white text-slate-950 font-extrabold text-xs shadow-xs min-h-[42px] transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>{lang === 'ar' ? 'احجز عرضك الآن' : 'Book an Offer'}</span>
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2.5 rounded-xl border border-slate-200 text-slate-700 min-h-[42px] min-w-[42px] flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full z-10 p-5 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-black text-lg text-[#0F4C5C]">{lang === 'ar' ? 'ريفيرا' : 'Refira'}</span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-2 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setDrawerOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-xl text-sm font-bold ${
                      isActive ? 'bg-[#0F4C5C] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <Link
                to={dashboardRoute}
                onClick={() => setDrawerOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0F4C5C] text-white text-sm font-extrabold"
              >
                {user ? <LayoutDashboard className="w-4 h-4 text-[#FCD34D]" /> : <LogIn className="w-4 h-4 text-[#FCD34D]" />}
                <span>
                  {user
                    ? lang === 'ar'
                      ? 'العودة للوحة التحكم'
                      : 'Back to Dashboard'
                    : lang === 'ar'
                      ? 'دخول الشركاء والأدمن'
                      : 'Partner / Admin Login'}
                </span>
              </Link>
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                <Home className="w-4 h-4" />
                <span>{lang === 'ar' ? 'الصفحة الرئيسية للمنصة' : 'Main Landing Page'}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="bg-[#0F4C5C] text-white/85 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p className="font-bold">
            © {new Date().getFullYear()} {lang === 'ar' ? 'ريفيرا (Refira) — جميع الحقوق محفوظة' : 'Refira — All rights reserved'}
          </p>
          <p className="text-white/70">
            {lang === 'ar'
              ? 'احجز مجاناً بدون حساب وادفع في العيادة عند الحضور فقط'
              : 'Book free without an account — pay at the clinic upon arrival'}
          </p>
        </div>
      </footer>
    </div>
  );
}
