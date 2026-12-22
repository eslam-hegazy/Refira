import { motion } from 'framer-motion';
import { CheckCircle2, Crown, XCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getTranslations } from '../../content/i18n';

export function PainPointsSection() {
  const { lang } = useLanguage();
  const t = getTranslations(lang).comparison;

  return (
    <section id="comparison" className="py-16 sm:py-20 lg:py-24 bg-[#F8FAFC]">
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

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {t.items.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className={`relative rounded-3xl p-6 sm:p-7 flex flex-col transition-shadow ${
                item.highlighted
                  ? 'bg-[#0F4C5C] text-white shadow-2xl shadow-[#0F4C5C]/20 ring-2 ring-[#F59E0B] md:col-span-2 lg:col-span-1'
                  : 'bg-white text-slate-900 border border-slate-200/90 shadow-sm hover:shadow-md'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                    item.highlighted
                      ? 'bg-[#F59E0B] text-slate-950'
                      : 'bg-rose-50 text-rose-700 border border-rose-200/70'
                  }`}
                >
                  {item.highlighted && <Crown className="w-3.5 h-3.5" />}
                  {item.badge}
                </span>
              </div>

              <h3 className={`text-xl font-extrabold ${item.highlighted ? 'text-white' : 'text-slate-900'}`}>
                {item.title}
              </h3>
              <p className={`mt-1 text-sm ${item.highlighted ? 'text-white/80' : 'text-slate-500'}`}>
                {item.subtitle}
              </p>

              <ul className="mt-6 space-y-3.5 flex-1">
                {item.points.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm sm:text-[15px] leading-relaxed">
                    {pt.positive ? (
                      <CheckCircle2 className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <span className={item.highlighted ? 'text-white/95' : 'text-slate-700'}>
                      {pt.text}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
