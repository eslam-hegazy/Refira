import { motion } from 'framer-motion';
import { CalendarCheck2, ClipboardList, Share2, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';

const ICONS = {
  clipboard: ClipboardList,
  share: Share2,
  calendar: CalendarCheck2,
  shield: ShieldCheck,
} as const;

export function HowItWorksSection() {
  const { lang } = useLanguage();
  const t = getTranslations(lang).howItWorks;

  return (
    <section id="how-it-works" className="py-16 sm:py-20 lg:py-24 bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#EAF4F6] text-[#0F4C5C] text-xs sm:text-sm font-bold mb-3">
            {t.badge}
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F4C5C] leading-snug">
            {t.title}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">{t.subtitle}</p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-12 inset-x-16 h-0.5 bg-gradient-to-l from-[#0F4C5C]/15 via-[#F59E0B]/40 to-[#0F4C5C]/15"
          />

          {t.steps.map((item, idx) => {
            const Icon = ICONS[item.icon];
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="relative bg-[#F8FAFC] hover:bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-[#0F4C5C]/30 hover:shadow-lg transition-all flex flex-col"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-13 h-13 rounded-2xl bg-[#0F4C5C] text-white flex items-center justify-center shadow-md shadow-[#0F4C5C]/20">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-3xl font-black text-[#0F4C5C]/15 select-none" dir="ltr">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{item.title}</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
