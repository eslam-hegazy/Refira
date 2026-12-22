import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Filter,
  Flame,
  Images,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../../features/offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { CITIES_LIST, SPECIALTIES, tCity, tCurrency, tSpecialty } from '../../lib/utils/labels';
import { api } from '../../services/api/client';
import type { ApiResponse, PublicClinicSummary, PublicOffer } from '../../services/api/types';

export function HomePage() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const cur = tCurrency(lang);

  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('');
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');

  const [clinics, setClinics] = useState<PublicClinicSummary[]>([]);
  const [featuredOffers, setFeaturedOffers] = useState<PublicOffer[]>([]);
  const [popularOffers, setPopularOffers] = useState<PublicOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params: Record<string, string> = {};
    if (selectedSpecialty) params.specialty = selectedSpecialty;
    if (selectedCity) params.city = selectedCity;
    if (appliedQuery.trim()) params.q = appliedQuery.trim();

    Promise.all([
      api.get<ApiResponse<PublicClinicSummary[]>>('/api/v1/public/clinics', { params }).catch(() => null),
      api.get<ApiResponse<PublicOffer[]>>('/api/v1/public/offers/featured', { params }).catch(() => null),
      api
        .get<ApiResponse<PublicOffer[]>>('/api/v1/public/offers', { params: { ...params, sort: 'popular' } })
        .catch(() => null),
    ])
      .then(([cRes, fRes, oRes]) => {
        if (!active) return;
        setClinics(cRes?.data?.data ?? []);
        setFeaturedOffers((fRes?.data?.data ?? []).slice(0, 6));
        setPopularOffers((oRes?.data?.data ?? []).slice(0, 9));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSpecialty, selectedCity, appliedQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(query.trim());
  };

  const activeSpecLabel = selectedSpecialty ? tSpecialty(selectedSpecialty, lang) : ar ? 'كل التخصصات' : 'All Specialties';

  return (
    <WebsiteLayout>
      {/* Hero + Search + Full Specialties Filter */}
      <section className="bg-gradient-to-br from-[#0F4C5C] via-[#0F4C5C] to-[#0A3743] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center space-y-6">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 text-[#FCD34D] text-xs font-extrabold">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {ar ? 'احجز مجاناً بدون حساب — ادفع في العيادة فقط' : 'Free Instant Booking — Pay Only at the Clinic'}
            </span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-black leading-tight max-w-3xl mx-auto">
            {ar
              ? 'اكتشف أفضل العيادات المعتمدة والخدمات الطبية والتجميلية في مصر'
              : 'Discover Verified Medical & Aesthetic Clinics and Top Offers in Egypt'}
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-2xl mx-auto">
            {ar
              ? 'اختار التخصص اللي بتدور عليه، شوف العيادات وصور قبل وبعد وبورتفوليو كل خدمة، واحجز في ثواني بكود QR فوري.'
              : 'Pick your specialty, explore clinics with before/after galleries and service portfolios, and book instantly with a QR code.'}
          </p>

          {/* Search & City Filter Bar */}
          <form onSubmit={handleSearch} className="max-w-3xl mx-auto flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-2xl shadow-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={ar ? 'ابحث باسم العيادة أو الخدمة (ليزر، بشرة، أسنان، فيلر)...' : 'Search clinic or service...'}
                className="w-full ps-10 pe-3 py-3 rounded-xl text-slate-900 focus:outline-none text-sm"
              />
            </div>
            <div className="relative sm:w-48">
              <Filter className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full ps-9 pe-3 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold focus:outline-none"
              >
                <option value="">{ar ? 'كل المدن' : 'All Cities'}</option>
                {CITIES_LIST.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c[lang]}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-sm shrink-0"
            >
              {ar ? 'بحث' : 'Search'}
            </button>
          </form>

          {/* Full Specialties Interactive Selector */}
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedSpecialty('')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                selectedSpecialty === ''
                  ? 'bg-[#F59E0B] text-slate-950 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {ar ? 'الكل' : 'All Specialties'}
            </button>
            {SPECIALTIES.map((sp) => (
              <button
                key={sp.key}
                type="button"
                onClick={() => setSelectedSpecialty(sp.key)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition cursor-pointer ${
                  selectedSpecialty === sp.key
                    ? 'bg-[#F59E0B] text-slate-950 shadow-md'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                {sp[lang]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED SERVICES PARTITION: Highlighted by Clinics */}
      {!loading && featuredOffers.length > 0 && (
        <section className="bg-gradient-to-b from-amber-50/70 via-white to-white border-b border-amber-200/70 py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 rf-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full mb-1.5">
                  <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  <span>{ar ? 'اختيارات العيادات المميزة' : 'Clinic-Highlighted Picks'}</span>
                </div>
                <h2 className="text-2xl font-black text-[#0F4C5C]">
                  {ar ? 'الخدمات والعروض المميزة' : 'Featured Services & Offers'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  {ar
                    ? 'أقوى العروض المختارة مباشرة من الأطباء والعيادات المعتمدة بأفضل الأسعار'
                    : 'Top offers highlighted directly by verified doctors and clinics'}
                </p>
              </div>
              <Link
                to={`/offers${selectedSpecialty ? `?specialty=${selectedSpecialty}` : ''}`}
                className="text-xs sm:text-sm font-extrabold text-[#0F4C5C] hover:underline"
              >
                {ar ? 'تصفح كل العروض ←' : 'Browse All Offers →'}
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredOffers.map((o) => (
                <OfferCard key={o.offerToken} offer={o} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 1 (FIRST CATEGORY): Verified Clinics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] bg-[#EAF4F6] px-3 py-1 rounded-full mb-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>{activeSpecLabel}</span>
            </div>
            <h2 className="text-2xl font-black text-[#0F4C5C]">
              {ar ? 'العيادات المعتمدة' : 'Verified Clinics'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {ar
                ? 'تصفح العيادات، صور قبل وبعد، حسابات السوشيال ميديا، واختار الخدمة المناسبة لك'
                : 'Explore clinics, before & after results, social pages, and all their services'}
            </p>
          </div>
          {(selectedSpecialty || selectedCity || appliedQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedSpecialty('');
                setSelectedCity('');
                setQuery('');
                setAppliedQuery('');
              }}
              className="text-xs font-extrabold text-rose-600 hover:underline"
            >
              {ar ? 'إعادة تعيين الفلتر ✕' : 'Reset Filters ✕'}
            </button>
          )}
        </div>

        {loading ? (
          <SkeletonTileGrid
            count={6}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
            label={ar ? 'جاري تحميل العيادات...' : 'Loading clinics...'}
          />
        ) : clinics.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
            <p className="text-sm font-bold text-slate-600">
              {ar ? `لا توجد عيادات متاحة حالياً في قسم "${activeSpecLabel}"` : `No clinics found for "${activeSpecLabel}"`}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedSpecialty('');
                setSelectedCity('');
                setQuery('');
                setAppliedQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-extrabold"
            >
              {ar ? 'عرض جميع العيادات' : 'Show All Clinics'}
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 rf-fade-in">
            {clinics.map((c) => (
              <Link
                key={c.clinicToken}
                to={`/clinics/${c.clinicToken}`}
                className="group bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C] hover:shadow-md overflow-hidden transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    {c.imageUrl ? (
                      <img
                        src={c.imageUrl}
                        alt={c.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#EAF4F6] text-[#0F4C5C]">
                        <Building2 className="w-12 h-12" />
                      </div>
                    )}
                    <div className="absolute top-3 start-3 flex flex-wrap gap-1.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#0F4C5C] text-[11px] font-extrabold shadow-xs">
                        {tSpecialty(c.specialty, lang)}
                      </span>
                      {c.verified && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-extrabold shadow-xs">
                          <CheckCircle2 className="w-3 h-3" />
                          {ar ? 'موثّقة' : 'Verified'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <h3 className="text-base font-black text-slate-900 group-hover:text-[#0F4C5C] transition">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0F4C5C] shrink-0" />
                      <span className="truncate">
                        {tCity(c.city, lang)}
                        {c.address ? ` • ${c.address}` : ''}
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
                      <span className="px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C]">
                        {c.offersCount} {ar ? 'خدمة متاحة' : 'services'}
                      </span>
                      {c.postsCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800">
                          <Images className="w-3 h-3" />
                          {c.postsCount} {ar ? 'حالة قبل وبعد' : 'before/after'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-600">
                    {c.minPrice != null
                      ? ar
                        ? `تبدأ من ${c.minPrice} ${cur}`
                        : `From ${c.minPrice} ${cur}`
                      : ar
                        ? 'عرض خدمات العيادة'
                        : 'View clinic services'}
                  </span>
                  <span className="font-extrabold text-[#0F4C5C]">
                    {ar ? 'دخول العيادة ←' : 'Open Clinic →'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2 (SECOND PARTITION): Popular Services (Filtered by Selected Specialty!) */}
      <section className="bg-slate-50/80 border-t border-slate-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 bg-amber-100 px-3 py-1 rounded-full mb-1.5">
                <Flame className="w-3.5 h-3.5" />
                <span>{ar ? `الأكثر طلباً في: ${activeSpecLabel}` : `Trending in: ${activeSpecLabel}`}</span>
              </div>
              <h2 className="text-2xl font-black text-[#0F4C5C]">
                {ar ? 'الخدمات الشائعة' : 'Popular Services'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {ar
                  ? 'أكثر الخدمات حجزاً وإقبالاً بأسعار واضحة وصور شغل سابق من العيادات المعتمدة'
                  : 'Most booked services with transparent pricing and real portfolio photos'}
              </p>
            </div>
            <Link
              to={`/offers${selectedSpecialty ? `?specialty=${selectedSpecialty}` : ''}`}
              className="text-xs sm:text-sm font-extrabold text-[#0F4C5C] hover:underline"
            >
              {ar ? 'عرض كل الخدمات ←' : 'View All Services →'}
            </Link>
          </div>

          {loading ? (
            <SkeletonTileGrid
              count={6}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
              label={ar ? 'جاري تحميل الخدمات الشائعة...' : 'Loading popular services...'}
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 rf-fade-in">
              {popularOffers.map((o) => (
                <OfferCard key={o.offerToken} offer={o} />
              ))}
              {popularOffers.length === 0 && (
                <div className="sm:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                  {ar ? 'لا توجد خدمات شائعة متاحة في هذا التخصص حالياً' : 'No popular services in this specialty yet'}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-t border-slate-200/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <h2 className="text-2xl font-black text-[#0F4C5C] text-center">
            {ar ? 'إزاي تحجز مع ريفيرا في 3 خطوات؟' : 'How Refira Works in 3 Steps'}
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                icon: <Sparkles className="w-6 h-6" />,
                arT: '1. اختار العيادة والخدمة',
                enT: '1. Pick Clinic & Service',
                arD: 'شوف صور قبل وبعد وبورتفوليو الخدمة والأطباء ومواعيد الكشف.',
                enD: 'Inspect before/after results, service portfolio, doctors, and slots.',
              },
              {
                icon: <CalendarCheck className="w-6 h-6" />,
                arT: '2. احجز باسمك ورقمك بس',
                enT: '2. Book in Seconds',
                arD: 'من غير تسجيل حساب ولا دفع أونلاين — يوصلك التأكيد على الواتساب فوراً.',
                enD: 'No account or online payment needed — instant WhatsApp confirmation.',
              },
              {
                icon: <QrCode className="w-6 h-6" />,
                arT: '3. روح العيادة وادفع هناك',
                enT: '3. Visit & Pay at Clinic',
                arD: 'ورّي كود الـ QR أو كود الحجز في الريسبشن واستمتع بسعر العرض.',
                enD: 'Show your QR code or OTP at reception and pay the offer price directly.',
              },
            ].map((s, idx) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2.5 text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center mx-auto">
                  {s.icon}
                </div>
                <h3 className="text-base font-black text-slate-900">{ar ? s.arT : s.enT}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ar ? s.arD : s.enD}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </WebsiteLayout>
  );
}
