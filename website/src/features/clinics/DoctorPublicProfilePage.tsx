import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Stethoscope,
} from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { Skeleton, SkeletonGroup, SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { parseDoctors, tCity, tSpecialty, type ParsedDoctor } from '../../lib/utils/labels';
import { api, resolveMediaUrl } from '../../services/api/client';
import type { ApiResponse, PublicClinic } from '../../services/api/types';

export function DoctorPublicProfilePage() {
  const { clinicToken, doctorKey } = useParams();
  const { lang } = useLanguage();
  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clinicToken) return;
    setLoading(true);
    api
      .get<ApiResponse<PublicClinic>>(`/api/v1/public/clinics/${encodeURIComponent(clinicToken)}`)
      .then((r) => setClinic(r.data.data))
      .catch(() => setClinic(null))
      .finally(() => setLoading(false));
  }, [clinicToken]);

  if (loading) {
    return (
      <WebsiteLayout>
        <SkeletonGroup
          className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6"
          label={lang === 'ar' ? 'جاري تحميل بروفايل الطبيب...' : 'Loading doctor profile...'}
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

  const decodedKey = doctorKey ? decodeURIComponent(doctorKey).trim() : '';
  const allDoctors: ParsedDoctor[] = clinic ? parseDoctors(clinic.doctorsJson) : [];
  const doctor =
    allDoctors.find((d) => (d.id && d.id === decodedKey) || d.name.trim() === decodedKey) ??
    allDoctors.find((d) => d.name.trim().toLowerCase() === decodedKey.toLowerCase()) ??
    null;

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

  // Services explicitly assigned to this doctor; if none assigned yet, show services matching this doctor's specialty
  const assignedOffers = clinic.offers.filter((o) => {
    const pDocs = parseDoctors(o.performingDoctors);
    return pDocs.some(
      (pd) =>
        (doctor.id && pd.id && pd.id === doctor.id) ||
        pd.name.trim().toLowerCase() === doctor.name.trim().toLowerCase()
    );
  });
  const specialtyOffers = doctor.specialty
    ? clinic.offers.filter((o) => o.specialty.toUpperCase() === doctor.specialty!.toUpperCase())
    : [];
  const displayedOffers = assignedOffers.length > 0 ? assignedOffers : specialtyOffers.length > 0 ? specialtyOffers : clinic.offers;

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const qualifications = (doctor.qualifications ?? []).filter((q) => q.trim());
  const highlights = (doctor.experienceHighlights ?? []).filter((h) => h.trim());

  return (
    <WebsiteLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8 rf-fade-in">
        <Link
          to={`/clinics/${clinic.clinicToken}`}
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] hover:underline"
        >
          <BackIcon className="w-4 h-4" />
          <span>{lang === 'ar' ? `العودة إلى ${clinic.name}` : `Back to ${clinic.name}`}</span>
        </Link>

        {/* Doctor Hero Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row gap-6 items-center sm:items-start">
          {doctor.photoUrl ? (
            <img
              src={resolveMediaUrl(doctor.photoUrl)}
              alt={doctor.name}
              className="w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover border-4 border-[#EAF4F6] shadow-sm shrink-0"
            />
          ) : (
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Stethoscope className="w-12 h-12" />
            </div>
          )}

          <div className="space-y-3 flex-1 text-center sm:text-start">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-[#0F4C5C]">{doctor.name}</h1>
              {doctor.specialty && (
                <span className="px-3 py-1 rounded-full bg-[#EAF4F6] text-[#0F4C5C] text-xs font-extrabold">
                  {tSpecialty(doctor.specialty, lang)}
                </span>
              )}
              {doctor.experienceYears != null && doctor.experienceYears > 0 && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200 text-xs font-extrabold">
                  <Award className="w-3.5 h-3.5 text-[#F59E0B]" />
                  {lang === 'ar' ? `+${doctor.experienceYears} سنوات خبرة` : `${doctor.experienceYears}+ Years Exp.`}
                </span>
              )}
            </div>

            {doctor.title && <p className="text-sm font-bold text-slate-600">{doctor.title}</p>}

            {doctor.bio && (
              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50/80 p-3.5 rounded-2xl border border-slate-100">
                {doctor.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1 text-xs">
              <Link
                to={`/clinics/${clinic.clinicToken}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-[#0F4C5C] hover:bg-[#EAF4F6]"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>{clinic.name}</span>
                {clinic.verified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              </Link>
              <span className="inline-flex items-center gap-1 text-slate-500 font-bold">
                <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                {tCity(clinic.city, lang)}
              </span>
              {clinic.phone && (
                <a
                  href={`tel:${clinic.phone}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-slate-700"
                  dir="ltr"
                >
                  <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  {clinic.phone}
                </a>
              )}
              {doctor.cvUrl && (
                <a
                  href={resolveMediaUrl(doctor.cvUrl)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C5C] text-white font-extrabold hover:bg-[#0A3743]"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'عرض السيرة الذاتية (CV)' : 'View CV'}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Qualifications & Experience Highlights */}
        {(qualifications.length > 0 || highlights.length > 0) && (
          <div className="grid md:grid-cols-2 gap-5">
            {qualifications.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-[#F59E0B]" />
                  <span>{lang === 'ar' ? 'المؤهلات العلمية والشهادات' : 'Qualifications & Degrees'}</span>
                </h2>
                <ul className="space-y-2">
                  {qualifications.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {highlights.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h2 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-[#F59E0B]" />
                  <span>{lang === 'ar' ? 'الخبرات السابقة ومجالات التميز' : 'Clinical Experience & Highlights'}</span>
                </h2>
                <ul className="space-y-2">
                  {highlights.map((h, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-[#0F4C5C] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Services Offered by This Doctor */}
        <section className="space-y-4">
          <h2 className="text-xl font-black text-slate-900">
            {lang === 'ar'
              ? `الخدمات والعروض المتاحة مع ${doctor.name} (${displayedOffers.length})`
              : `Services & Offers with ${doctor.name} (${displayedOffers.length})`}
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedOffers.map((o) => (
              <OfferCard key={o.offerToken} offer={o} />
            ))}
          </div>
        </section>
      </div>
    </WebsiteLayout>
  );
}
