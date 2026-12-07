import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BadgeCheck, Calculator, TrendingUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';
import type { LeadType } from '../../services/api/leadsApi';

interface RoiCalculatorSectionProps {
  onSelectLeadType: (type: LeadType) => void;
}

const AVERAGE_COMMISSION_RATE = 0.2;

export function RoiCalculatorSection({ onSelectLeadType }: RoiCalculatorSectionProps) {
  const { lang, isRtl } = useLanguage();
  const t = getTranslations(lang).roi;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [avgServicePrice, setAvgServicePrice] = useState<number>(2500);
  const [monthlyBookings, setMonthlyBookings] = useState<number>(25);

  const fmt = (amount: number) =>
    new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-US').format(Math.round(amount));

  const grossMonthly = avgServicePrice * monthlyBookings;
  const totalCommission = grossMonthly * AVERAGE_COMMISSION_RATE;
  const netMonthly = grossMonthly - totalCommission;
  const netYearly = netMonthly * 12;

  const pricePercent = ((avgServicePrice - 500) / (10000 - 500)) * 100;
  const bookingsPercent = ((monthlyBookings - 5) / (100 - 5)) * 100;
  const gradDir = isRtl ? 'to left' : 'to right';

  return (
    <section id="roi-calculator" className="py-16 sm:py-20 lg:py-24 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs sm:text-sm font-bold mb-3">
            <Calculator className="w-4 h-4" />
            <span>{t.badge}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F4C5C] leading-snug">
            {t.title}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">{t.subtitle}</p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="mt-10 sm:mt-12 bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200/80 overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label htmlFor="avg-price-slider" className="text-base sm:text-lg font-extrabold text-slate-900">
                    {t.priceLabel}
                  </label>
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-base sm:text-lg font-black">
                    {fmt(avgServicePrice)} {t.currency}
                  </span>
                </div>

                <input
                  id="avg-price-slider"
                  type="range"
                  min={500}
                  max={10000}
                  step={100}
                  value={avgServicePrice}
                  onChange={(e) => setAvgServicePrice(Number(e.target.value))}
                  aria-label={t.priceLabel}
                  className="refira-slider w-full"
                  style={{
                    background: `linear-gradient(${gradDir}, #0F4C5C 0%, #0F4C5C ${pricePercent}%, #E2E8F0 ${pricePercent}%, #E2E8F0 100%)`,
                  }}
                />

                <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span>{t.minPrice}</span>
                  <span>{t.midPrice}</span>
                  <span>{t.maxPrice}</span>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <label htmlFor="monthly-bookings-slider" className="text-base sm:text-lg font-extrabold text-slate-900">
                    {t.bookingsLabel}
                  </label>
                  <span className="px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] text-[#92400E] text-base sm:text-lg font-black">
                    {fmt(monthlyBookings)} {t.perMonthUnit}
                  </span>
                </div>

                <input
                  id="monthly-bookings-slider"
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={monthlyBookings}
                  onChange={(e) => setMonthlyBookings(Number(e.target.value))}
                  aria-label={t.bookingsLabel}
                  className="refira-slider w-full"
                  style={{
                    background: `linear-gradient(${gradDir}, #0F4C5C 0%, #0F4C5C ${bookingsPercent}%, #E2E8F0 ${bookingsPercent}%, #E2E8F0 100%)`,
                  }}
                />

                <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span>{t.minBookings}</span>
                  <span>{t.midBookings}</span>
                  <span>{t.maxBookings}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                  <p className="text-xs font-semibold text-slate-500">{t.grossLabel}</p>
                  <p className="mt-1 text-lg font-black text-slate-900">
                    {fmt(grossMonthly)} <span className="text-xs font-bold text-slate-500">{t.currency}</span>
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                  <p className="text-xs font-semibold text-slate-500">{t.commissionLabel}</p>
                  <p className="mt-1 text-lg font-black text-slate-700">
                    {fmt(totalCommission)} <span className="text-xs font-bold text-slate-500">{t.currency}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#0F4C5C] text-white p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 text-[#F59E0B] text-xs font-bold">
                  <BadgeCheck className="w-4 h-4" />
                  <span>{t.zeroUpfront}</span>
                </div>

                <p className="mt-5 text-sm sm:text-base font-semibold text-white/85">{t.netTitle}</p>

                <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                  <span className="text-4xl sm:text-5xl font-black text-[#F59E0B] tracking-tight">
                    {fmt(netMonthly)}
                  </span>
                  <span className="text-lg font-bold text-white/90">{t.perMonthSuffix}</span>
                </div>

                <div className="mt-5 p-4 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <TrendingUp className="w-5 h-5 text-emerald-300 shrink-0" />
                    <span className="text-sm text-white/90 font-semibold">{t.yearlyLabel}</span>
                  </div>
                  <span className="text-base sm:text-lg font-black text-white">
                    {fmt(netYearly)} {t.currency}
                  </span>
                </div>

                <p className="mt-4 text-xs text-white/70 leading-relaxed">{t.disclaimer}</p>
              </div>

              <button
                type="button"
                onClick={() => onSelectLeadType('DOCTOR')}
                className="mt-7 w-full inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 hover:text-white font-extrabold text-base shadow-lg shadow-black/20 transition-all cursor-pointer"
              >
                <span>{t.cta}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
