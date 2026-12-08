import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarCheck, CheckCircle2, QrCode, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../../features/offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { SPECIALTIES } from '../../lib/utils/labels';
import { api } from '../../services/api/client';
import type { ApiResponse, PublicOffer } from '../../services/api/types';

export function HomePage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [offers, setOffers] = useState<PublicOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<ApiResponse<PublicOffer[]>>('/api/v1/public/offers')
      .then((r) => setOffers(r.data.data.slice(0, 6)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/offers${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <WebsiteLayout>
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0F4C5C] via-[#0F4C5C] to-[#0A3743] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 text-center space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 text-[#FCD34D] text-xs font-extrabold">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {lang === 'ar' ? 'احجز مجاناً بدون حساب — ادفع في العيادة فقط' : 'Free Instant Booking — Pay Only at the Clinic'}
            </span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight max-w-3xl mx-auto">
            {lang === 'ar'
              ? 'أفضل عروض العيادات الطبية والتجميلية المعتمدة في مصر'
              : 'Top Verified Medical & Aesthetic Clinic Offers in Egypt'}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl mx-auto">
            {lang === 'ar'
              ? 'اختار العرض المناسب ليك، اعرف الأطباء ومواعيد الكشف ومدة الانتظار، واحجز في ثواني بكود QR فوري.'
              : 'Browse verified offers, see performing doctors, wait times & slots, and book in seconds with an instant QR code.'}
          </p>

          <form onSubmit={handleSearch} className="max-w-xl mx-auto flex gap-2 bg-white p-1.5 rounded-2xl shadow-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث عن هيدرافيشل، ليزر، أسنان، أو اسم عيادة...' : 'Search hydrafacial, laser, dental, or clinic...'}
                className="w-full ps-10 pe-3 py-3 rounded-xl text-slate-900 focus:outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-sm shrink-0"
            >
              {lang === 'ar' ? 'بحث' : 'Search'}
            </button>
          </form>

          {/* Specialty Chips */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {SPECIALTIES.map((sp) => (
              <Link
                key={sp.key}
                to={`/offers?specialty=${sp.key}`}
                className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors"
              >
                {sp[lang]}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-black text-[#0F4C5C]">
              {lang === 'ar' ? 'أحدث العروض المعتمدة' : 'Featured Verified Offers'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {lang === 'ar' ? 'عروض حقيقية بأسعار واضحة من عيادات موثّقة' : 'Transparent pricing from verified clinics'}
            </p>
          </div>
          <Link to="/offers" className="text-xs sm:text-sm font-extrabold text-[#0F4C5C] hover:underline">
            {lang === 'ar' ? 'عرض الكل ←' : 'View All →'}
          </Link>
        </div>

        {loading ? (
          <SkeletonTileGrid
            count={6}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            label={lang === 'ar' ? 'جاري تحميل العروض...' : 'Loading offers...'}
          />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 rf-fade-in">
            {offers.map((o) => (
              <OfferCard key={o.offerToken} offer={o} />
            ))}
            {offers.length === 0 && (
              <div className="sm:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد عروض متاحة حالياً' : 'No offers available right now'}
              </div>
            )}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="bg-white border-y border-slate-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <h2 className="text-2xl font-black text-[#0F4C5C] text-center">
            {lang === 'ar' ? 'إزاي تحجز مع ريفيرا في 3 خطوات؟' : 'How Refira Works in 3 Steps'}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: <Sparkles className="w-6 h-6" />,
                arT: '1. اختار العرض المناسب',
                enT: '1. Pick Your Offer',
                arD: 'قارن بين العروض المعتمدة، شوف الأطباء ومواعيد الكشف ومدة الانتظار.',
                enD: 'Compare verified clinic offers, doctors, waiting times, and slots.',
              },
              {
                icon: <CalendarCheck className="w-6 h-6" />,
                arT: '2. احجز مجاناً في ثواني',
                enT: '2. Book Free in Seconds',
                arD: 'اكتب اسمك ورقم موبايلك والميعاد المناسب بدون تسجيل حساب أو دفع أونلاين.',
                enD: 'Enter your name, phone, and preferred slot — no account or prepayment.',
              },
              {
                icon: <QrCode className="w-6 h-6" />,
                arT: '3. اعرض الـ QR في العيادة',
                enT: '3. Show QR at the Clinic',
                arD: 'عند وصولك للعيادة، الاستقبال بيمسح الـ QR أو يدخل الكود وتستفيد بالسعر المخفّض.',
                enD: 'Reception scans your QR or enters your code and you pay the offer price.',
              },
            ].map((s, i) => (
              <div key={i} className="p-6 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
                  {s.icon}
                </div>
                <h3 className="font-extrabold text-slate-900">{lang === 'ar' ? s.arT : s.enT}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{lang === 'ar' ? s.arD : s.enD}</p>
              </div>
            ))}
          </div>
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-4 py-2 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-4 h-4" />
              {lang === 'ar' ? 'جميع العيادات مراجَعة وموثّقة برقم ترخيص طبي' : 'All clinics are verified with medical licenses'}
            </span>
          </div>
        </div>
      </section>
    </WebsiteLayout>
  );
}
