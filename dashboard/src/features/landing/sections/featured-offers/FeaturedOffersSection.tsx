import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Building2, MapPin, Star } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface PublicFeaturedOffer {
  serviceId: number;
  clinicId: number;
  clinicName: string;
  city: string;
  title: string;
  description?: string;
  specialty: string;
  originalPrice?: number;
  offerPrice: number;
  featured: boolean;
}

const SPECIALTY_AR: Record<string, string> = {
  DERMATOLOGY: 'جلدية وبشرة',
  COSMETICS: 'تجميل وعناية',
  LASER: 'ليزر وإزالة شعر',
  DENTAL: 'أسنان وتجميل',
  PLASTIC_SURGERY: 'جراحة تجميل',
  HAIR_TRANSPLANT: 'زراعة وعلاج الشعر',
  NUTRITION: 'تغذية وعلاج السمنة',
  OPHTHALMOLOGY: 'عيون وليزك',
  OBGYN: 'نساء وتوليد',
  ORTHOPEDICS: 'عظام وعلاج طبيعي',
  ENT: 'أنف وأذن وحنجرة',
  MULTI_SPECIALTY: 'مركز متعدد التخصصات',
};

const DASHBOARD_API_BASE = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_DASHBOARD_API_URL as string | undefined) ||
  ''
).replace(/\/$/, '');

export function FeaturedOffersSection() {
  const { lang } = useLanguage();
  const [offers, setOffers] = useState<PublicFeaturedOffer[]>([]);

  useEffect(() => {
    if (!DASHBOARD_API_BASE) return;
    let active = true;
    fetch(`${DASHBOARD_API_BASE}/api/v1/public/offers/featured?size=6`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data?.content)) {
          setOffers(json.data.content);
        }
      })
      .catch(() => {
        // Gracefully hide if dashboard API is not configured/reachable
      });
    return () => {
      active = false;
    };
  }, []);

  if (offers.length === 0) return null;

  return (
    <section
      id="featured-offers"
      className="py-16 sm:py-20 lg:py-24 bg-gradient-to-b from-[#FEF3C7]/35 via-white to-[#F8FAFC]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs sm:text-sm font-bold mb-3">
            <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
            <span>{lang === 'ar' ? 'العروض المميزة' : 'Featured Offers'}</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0F4C5C] leading-snug">
            {lang === 'ar' ? 'أبرز العروض الطبية والتجميلية المميزة' : 'Top Featured Medical & Aesthetic Offers'}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600">
            {lang === 'ar'
              ? 'عروض مختارة بعناية من عيادات معتمدة على منصة ريفيرا'
              : 'Hand-picked featured services from verified clinics on Refira'}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {offers.map((o, idx) => (
            <motion.div
              key={o.serviceId}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="bg-white rounded-3xl border-2 border-[#F59E0B]/40 shadow-sm hover:shadow-lg p-6 flex flex-col justify-between gap-4 transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#EAF4F6] text-[#0F4C5C] text-xs font-extrabold">
                    {lang === 'ar' ? (SPECIALTY_AR[o.specialty?.toUpperCase()] ?? o.specialty) : o.specialty}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-extrabold">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {lang === 'ar' ? 'مميز' : 'Featured'}
                  </span>
                </div>

                <h3 className="text-lg font-black text-slate-900">{o.title}</h3>
                <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  <span>{o.clinicName}</span>
                  <span>•</span>
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{o.city}</span>
                </p>
                {o.description && (
                  <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">{o.description}</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-[#0F4C5C]">
                    {o.offerPrice} {lang === 'ar' ? 'ج.م' : 'EGP'}
                  </span>
                  {o.originalPrice && o.originalPrice > o.offerPrice && (
                    <span className="text-xs text-slate-400 line-through">
                      {o.originalPrice} {lang === 'ar' ? 'ج.م' : 'EGP'}
                    </span>
                  )}
                </div>
                <a
                  href="#early-access"
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 hover:text-white text-xs font-extrabold transition-colors"
                >
                  {lang === 'ar' ? 'احجز الآن' : 'Book Now'}
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
