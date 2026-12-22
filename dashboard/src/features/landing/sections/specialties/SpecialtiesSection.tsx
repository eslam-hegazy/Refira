import { motion } from 'framer-motion';
import { Activity, Apple, ArrowLeft, ArrowRight, Eye, Heart, Sparkles, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';

const SPECIALTY_ICONS = {
  sparkles: Sparkles,
  sun: Sun,
  heart: Heart,
  apple: Apple,
  eye: Eye,
  activity: Activity,
} as const;

interface SpecialtiesSectionProps {
  onPickSpecialty: (specialtyValue: string) => void;
}

export function SpecialtiesSection({ onPickSpecialty }: SpecialtiesSectionProps) {
  const { lang, isRtl } = useLanguage();
  const t = getTranslations(lang).specialties;
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <section id="specialties" className="py-16 sm:py-20 lg:py-24 bg-white">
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

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {t.items.map((spec, idx) => {
            const Icon = SPECIALTY_ICONS[spec.icon];
            return (
              <motion.button
                key={spec.value}
                type="button"
                onClick={() => onPickSpecialty(spec.value)}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.38, delay: idx * 0.06 }}
                className="group text-start bg-[#F8FAFC] hover:bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-[#0F4C5C]/40 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between min-h-[172px]"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF4F6] group-hover:bg-[#0F4C5C] text-[#0F4C5C] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900 group-hover:text-[#0F4C5C] transition-colors">
                    {spec.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {spec.description}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4C5C] group-hover:text-[#D97706] transition-colors">
                  <span>{t.cardCta}</span>
                  <ArrowIcon
                    className={`w-3.5 h-3.5 transition-transform ${
                      isRtl ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'
                    }`}
                  />
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
