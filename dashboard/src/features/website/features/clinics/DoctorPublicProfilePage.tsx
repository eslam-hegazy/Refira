import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Images,
  MapPin,
  Phone,
  Share2,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { Skeleton, SkeletonGroup, SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { parseDoctors, tCity, tSpecialty, type ParsedDoctor } from '../../lib/utils/labels';
import { api, resolveMediaUrl } from '../../services/api/client';
import type { ApiResponse, PublicClinic } from '../../services/api/types';

interface PortfolioSlide {
  imageUrl: string;
  caption?: string;
  serviceTitle: string;
}

export function DoctorPublicProfilePage() {
  const { clinicToken, doctorKey } = useParams();
  const { lang } = useLanguage();
  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const sliderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!clinicToken) return;
    setLoading(true);
    api
      .get<ApiResponse<PublicClinic>>(`/api/v1/public/clinics/${encodeURIComponent(clinicToken)}`)
      .then((r) => setClinic(r.data.data))
      .catch(() => setClinic(null))
      .finally(() => setLoading(false));
  }, [clinicToken]);

  const decodedKey = doctorKey ? decodeURIComponent(doctorKey).trim() : '';
  const allDoctors: ParsedDoctor[] = useMemo(
    () => (clinic ? parseDoctors(clinic.doctorsJson) : []),
    [clinic]
  );
  const doctor = useMemo(
    () =>
      allDoctors.find((d) => (d.id && d.id === decodedKey) || d.name.trim() === decodedKey) ??
      allDoctors.find((d) => d.name.trim().toLowerCase() === decodedKey.toLowerCase()) ??
      null,
    [allDoctors, decodedKey]
  );

  // Services explicitly assigned to this doctor; fallback to this doctor's specialty services in the clinic
  const displayedOffers = useMemo(() => {
    if (!clinic || !doctor) return [];
    const assigned = clinic.offers.filter((o) => {
      const pDocs = parseDoctors(o.performingDoctors);
      return pDocs.some(
        (pd) =>
          (doctor.id && pd.id && pd.id === doctor.id) ||
          pd.name.trim().toLowerCase() === doctor.name.trim().toLowerCase()
      );
    });
    if (assigned.length > 0) return assigned;
    if (doctor.specialty) {
      const bySpec = clinic.offers.filter((o) => o.specialty.toUpperCase() === doctor.specialty!.toUpperCase());
      if (bySpec.length > 0) return bySpec;
    }
    return clinic.offers;
  }, [clinic, doctor]);

  // Aggregate unique portfolio / before-after photos from this doctor's services
  const doctorPortfolio: PortfolioSlide[] = useMemo(() => {
    const seen = new Set<string>();
    const slides: PortfolioSlide[] = [];
    for (const offer of displayedOffers) {
      if (!offer.portfolioJson) continue;
      try {
        const arr = JSON.parse(offer.portfolioJson);
        if (!Array.isArray(arr)) continue;
        for (const item of arr) {
          const url = typeof item?.imageUrl === 'string' ? item.imageUrl.trim() : '';
          if (!url || seen.has(url)) continue;
          seen.add(url);
          slides.push({
            imageUrl: url,
            caption: typeof item?.caption === 'string' ? item.caption : undefined,
            serviceTitle: offer.title,
          });
          if (slides.length >= 6) return slides;
        }
      } catch {
        // ignore malformed json
      }
    }
    return slides;
  }, [displayedOffers]);

  const scrollSlider = (dir: 'prev' | 'next') => {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(300, Math.round(el.clientWidth * 0.8));
    const isRtl = lang === 'ar';
    const delta = dir === 'next' ? (isRtl ? -step : step) : isRtl ? step : -step;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleShareProfile = () => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <WebsiteLayout>
        <SkeletonGroup
          className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6"
          label={lang === 'ar' ? 'جاري تحميل السيرة الذاتية للطبيب...' : 'Loading doctor portfolio...'}
        >
          <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row gap-6 items-center sm:items-start">
            <Skeleton className="w-28 h-28 rounded-full shrink-0" />
            <div className="space-y-3 flex-1 w-full">
              <Skeleton className="h-7 w-56" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-14 w-full" />
            </div>
          </div>
          <SkeletonTileGrid count={3} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" />
        </SkeletonGroup>
      </WebsiteLayout>
    );
  }

  if (!clinic || !doctor) {
    return (
      <WebsiteLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'ملف الطبيب غير موجود' : 'Doctor Profile Not Found'}
          </h1>
          <Link
            to={clinicToken ? `/clinics/${clinicToken}` : '/offers'}
            className="inline-block px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-bold"
          >
            {lang === 'ar' ? 'العودة لصفحة العيادة' : 'Back to Clinic'}
          </Link>
        </div>
      </WebsiteLayout>
    );
  }

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const qualifications = (doctor.qualifications ?? []).filter((q) => q.trim());
  const highlights = (doctor.experienceHighlights ?? []).filter((h) => h.trim());

  return (
    <WebsiteLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 rf-fade-in">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/clinics/${clinic.clinicToken}`}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] hover:underline"
          >
            <BackIcon className="w-4 h-4" />
            <span>{lang === 'ar' ? `العودة إلى ${clinic.name}` : `Back to ${clinic.name}`}</span>
          </Link>

          <button
            type="button"
            onClick={handleShareProfile}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C5C]/40 text-xs font-extrabold text-[#0F4C5C] shadow-2xs"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>
              {copiedLink
                ? lang === 'ar'
                  ? 'تم نسخ رابط بروفايل الدكتور ✓'
                  : 'Profile Link Copied ✓'
                : lang === 'ar'
                  ? 'مشاركة بروفايل الدكتور (CV)'
                  : 'Share Doctor CV Link'}
            </span>
          </button>
        </div>

        {/* Digital CV / Portfolio Document Card */}
        <article className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          {/* CV Header Banner */}
          <div className="bg-gradient-to-br from-[#0F4C5C] via-[#135E72] to-[#0A3743] text-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
              {doctor.photoUrl ? (
                <img
                  src={resolveMediaUrl(doctor.photoUrl)}
                  alt={doctor.name}
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl object-cover border-4 border-white/25 shadow-lg shrink-0 bg-white"
                />
              ) : (
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white/15 text-white flex items-center justify-center shrink-0 border border-white/20">
                  <Stethoscope className="w-12 h-12" />
                </div>
              )}

              <div className="space-y-3 flex-1 text-center sm:text-start">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#FCD34D] text-[11px] font-extrabold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'السيرة الذاتية والبورتفوليو الطبي المعتمد' : 'Verified Medical CV & Portfolio'}</span>
                </div>

                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{doctor.name}</h1>
                  {doctor.title && <p className="text-sm sm:text-base font-bold text-white/85">{doctor.title}</p>}
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  {doctor.specialty && (
                    <span className="px-3 py-1 rounded-full bg-white text-[#0F4C5C] text-xs font-extrabold">
                      {tSpecialty(doctor.specialty, lang)}
                    </span>
                  )}
                  {doctor.experienceYears != null && doctor.experienceYears > 0 && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F59E0B] text-slate-950 text-xs font-black">
                      <Award className="w-3.5 h-3.5" />
                      {lang === 'ar' ? `+${doctor.experienceYears} سنوات خبرة` : `${doctor.experienceYears}+ Years Exp.`}
                    </span>
                  )}
                  <Link
                    to={`/clinics/${clinic.clinicToken}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{clinic.name}</span>
                    {clinic.verified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />}
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-white/80">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FCD34D]" />
                    {tCity(clinic.city, lang)}
                    {clinic.address ? ` — ${clinic.address}` : ''}
                  </span>
                  {clinic.phone && (
                    <a
                      href={`tel:${clinic.phone}`}
                      className="inline-flex items-center gap-1 font-mono font-bold text-[#FCD34D] hover:underline"
                      dir="ltr"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {clinic.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* CV Body: Professional Summary + Timeline Sections */}
          <div className="p-6 sm:p-8 space-y-7">
            {doctor.bio && (
              <section className="space-y-2">
                <h2 className="text-sm font-black text-[#0F4C5C] uppercase tracking-wide flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
                  <span>{lang === 'ar' ? 'الملخص المهني والنبذة التعريفية' : 'Professional Summary'}</span>
                </h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed bg-[#F8FAFC] p-4 rounded-2xl border border-slate-100">
                  {doctor.bio}
                </p>
              </section>
            )}

            {(qualifications.length > 0 || highlights.length > 0) && (
              <div className="grid md:grid-cols-2 gap-6">
                {qualifications.length > 0 && (
                  <section className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-3">
                    <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-[#F59E0B]" />
                      <span>{lang === 'ar' ? 'المؤهلات العلمية والشهادات' : 'Education & Certifications'}</span>
                    </h2>
                    <ol className="relative border-s-2 border-[#0F4C5C]/20 ms-2 ps-4 space-y-3">
                      {qualifications.map((q, idx) => (
                        <li key={idx} className="relative text-sm text-slate-700 font-semibold">
                          <span className="absolute -start-[23px] top-1.5 w-3 h-3 rounded-full bg-[#0F4C5C] border-2 border-white" />
                          {q}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {highlights.length > 0 && (
                  <section className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200/80 space-y-3">
                    <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-[#F59E0B]" />
                      <span>{lang === 'ar' ? 'الخبرات العملية ومجالات التميز' : 'Clinical Experience & Highlights'}</span>
                    </h2>
                    <ol className="relative border-s-2 border-[#F59E0B]/40 ms-2 ps-4 space-y-3">
                      {highlights.map((h, idx) => (
                        <li key={idx} className="relative text-sm text-slate-700 font-semibold">
                          <span className="absolute -start-[23px] top-1.5 w-3 h-3 rounded-full bg-[#F59E0B] border-2 border-white" />
                          {h}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </div>
            )}

            {/* Doctor's Work & Before/After Portfolio Showcase */}
            {doctorPortfolio.length > 0 && (
              <section className="space-y-3 pt-2 border-t border-slate-100">
                <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                  <Images className="w-5 h-5 text-[#F59E0B]" />
                  <span>{lang === 'ar' ? 'بورتفوليو وحالات قبل وبعد للدكتور' : 'Doctor Portfolio & Before / After Cases'}</span>
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {doctorPortfolio.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl overflow-hidden border border-slate-200 bg-white flex flex-col shadow-2xs"
                    >
                      <img
                        src={resolveMediaUrl(item.imageUrl)}
                        alt={item.caption || item.serviceTitle}
                        className="w-full h-44 object-cover bg-slate-100"
                      />
                      <div className="p-3 space-y-1">
                        <p className="text-xs font-extrabold text-[#0F4C5C] line-clamp-1">{item.serviceTitle}</p>
                        {item.caption && (
                          <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">{item.caption}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>

        {/* Doctor's Services & Offers Slider at the Bottom */}
        {displayedOffers.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900">
                  {lang === 'ar'
                    ? `خدمات وعروض ${doctor.name} (${displayedOffers.length})`
                    : `Services & Offers by ${doctor.name} (${displayedOffers.length})`}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? 'اسحب يميناً أو يساراً لاستعراض كل الخدمات المتاحة والحجز المباشر مع الدكتور'
                    : 'Swipe or use arrows to browse all available services and book directly'}
                </p>
              </div>
              {displayedOffers.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollSlider('prev')}
                    aria-label={lang === 'ar' ? 'السابق' : 'Previous'}
                    className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:border-[#0F4C5C] text-[#0F4C5C] flex items-center justify-center shadow-2xs transition"
                  >
                    {lang === 'ar' ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollSlider('next')}
                    aria-label={lang === 'ar' ? 'التالي' : 'Next'}
                    className="w-10 h-10 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white flex items-center justify-center shadow-2xs transition"
                  >
                    {lang === 'ar' ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>
                </div>
              )}
            </div>

            <div
              ref={sliderRef}
              className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth"
              style={{ scrollbarWidth: 'thin' }}
            >
              {displayedOffers.map((o) => (
                <div key={o.offerToken} className="w-[85vw] sm:w-[330px] shrink-0 snap-start">
                  <OfferCard offer={o} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </WebsiteLayout>
  );
}
