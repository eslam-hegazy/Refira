import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  LayoutDashboard,
  LogIn,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Store,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getHomeRouteForRole, useAuth } from '../../../../app/providers/AuthContext';
import { getTranslations } from '../../content/i18n';
import type { LeadType } from '../../services/api/leadsApi';

interface HeroSectionProps {
  onSelectLeadType: (type: LeadType) => void;
}

export function HeroSection({ onSelectLeadType }: HeroSectionProps) {
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const t = getTranslations(lang).hero;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-white to-white pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 start-0 w-[420px] h-[420px] rounded-full bg-[#0F4C5C]/5 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 end-0 w-[340px] h-[340px] rounded-full bg-[#F59E0B]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 text-start"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FEF3C7] border border-[#F59E0B]/35 text-[#92400E] text-xs sm:text-sm font-bold mb-5">
              <span className="inline-block w-2 h-2 rounded-full bg-[#F59E0B] animate-pulse shrink-0" />
              <span>{t.badge}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-black text-[#0F4C5C] leading-[1.28] tracking-tight">
              {t.titleStart}
              <span className="relative inline-block text-slate-900">
                {t.titleHighlight}
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 inset-x-0 h-3 bg-[#F59E0B]/25 -z-10 rounded"
                />
              </span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              <strong className="text-[#0F4C5C]">{t.subtitleBrand}</strong>
              {t.subtitleRest}
            </p>

            <div className="mt-8 space-y-3">
              {/* Primary Hero CTA — Direct Entry to Dashboard / Login + Explore Clinics */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(user ? getHomeRouteForRole(user.role) : '/login')}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[56px] px-7 py-3.5 text-base font-black text-white bg-gradient-to-l from-[#0F4C5C] to-[#136074] hover:from-[#0A3743] hover:to-[#0F4C5C] rounded-2xl shadow-lg shadow-[#0F4C5C]/25 transition-all cursor-pointer"
                >
                  {user ? (
                    <LayoutDashboard className="w-5 h-5 text-[#FCD34D]" />
                  ) : (
                    <LogIn className="w-5 h-5 text-[#FCD34D]" />
                  )}
                  <span>
                    {user
                      ? lang === 'ar'
                        ? 'الدخول إلى لوحة التحكم'
                        : 'Open Your Dashboard'
                      : lang === 'ar'
                        ? 'ابدأ الآن / دخول'
                        : 'Start Now / Sign In'}
                  </span>
                  <ArrowIcon className="w-5 h-5 text-[#FCD34D]" />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/explore')}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[56px] px-6 py-3.5 text-base font-black text-[#0F4C5C] bg-[#EAF4F6] hover:bg-[#D5EBF0] border-2 border-[#0F4C5C]/20 rounded-2xl transition-all cursor-pointer"
                >
                  <Store className="w-5 h-5 text-[#F59E0B]" />
                  <span>{lang === 'ar' ? 'تصفح العيادات والعروض' : 'Explore Clinics & Offers'}</span>
                </button>
              </div>

              {/* Secondary Role Sign-Up Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectLeadType('DOCTOR')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm sm:text-base font-extrabold text-slate-950 bg-[#F59E0B] hover:bg-[#D97706] hover:text-white rounded-2xl shadow-md shadow-[#F59E0B]/20 transition-all cursor-pointer"
                >
                  <Stethoscope className="w-5 h-5" />
                  <span>{t.doctorCta}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectLeadType('BLOGGER')}
                  className="inline-flex items-center justify-center gap-2 min-h-[50px] px-6 py-3 text-sm sm:text-base font-bold text-[#0F4C5C] bg-white border-2 border-[#0F4C5C]/25 hover:border-[#0F4C5C] hover:bg-[#EAF4F6]/60 rounded-2xl transition-all cursor-pointer"
                >
                  <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                  <span>{t.bloggerCta}</span>
                </button>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span>{t.trust[0]}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span>{t.trust[1]}</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#0F4C5C] shrink-0" />
                <span>{t.trust[2]}</span>
              </div>
            </div>
          </motion.div>

          {/* Visual Flow Mockup Card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none bg-[#0F4C5C] rounded-3xl p-5 sm:p-7 shadow-2xl shadow-[#0F4C5C]/20 border border-[#16657A]">
              <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-white/15">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 text-[#F59E0B]">
                    <TrendingUp className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">{t.mockup.headerTitle}</p>
                    <p className="text-xs text-white/70">{t.mockup.headerSub}</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-xs font-bold">
                  {t.mockup.live}
                </span>
              </div>

              <div className="space-y-3.5">
                <div className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-[#F59E0B] to-rose-500 text-white flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F4C5C] bg-[#EAF4F6] px-2 py-0.5 rounded-md">
                        {t.mockup.step1Badge}
                      </span>
                      <span className="text-[11px] text-slate-400">{t.mockup.step1Time}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{t.mockup.step1Text}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono" dir="ltr">
                        refira.app/?ref=SARA20
                      </span>
                      <span className="text-emerald-700 font-bold">{t.mockup.step1Clicks}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                    <CalendarCheck2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded-md">
                        {t.mockup.step2Badge}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500" dir="ltr">
                        #BK-4821
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{t.mockup.step2Text}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {t.mockup.step2Price} <strong className="text-slate-800">{t.mockup.step2PriceVal}</strong> •{' '}
                      {t.mockup.step2Pay}
                    </p>
                  </div>
                </div>

                <div className="bg-gradient-to-l from-[#FEF3C7] to-white rounded-2xl p-4 shadow-md border-2 border-[#F59E0B] flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#F59E0B] text-slate-950 flex items-center justify-center shrink-0">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#0F4C5C]">{t.mockup.step3Badge}</span>
                      <span className="text-xs font-extrabold text-emerald-700">{t.mockup.step3Status}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">{t.mockup.step3Clinic}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/70 text-xs">
                      <span className="text-slate-700 font-semibold">
                        {t.mockup.step3Net}{' '}
                        <strong className="text-[#0F4C5C] text-sm">{t.mockup.step3NetVal}</strong>
                      </span>
                      <span className="text-emerald-700 font-bold">{t.mockup.step3AdCost}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
