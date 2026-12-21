import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Award, Building2, CheckCircle2, ExternalLink, Images, Layers, MapPin, Phone, Share2, Stethoscope } from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { Skeleton, SkeletonGroup, SkeletonTileGrid } from '../../components/ui/Skeleton';
import { OfferCard } from '../offers/OfferCard';
import { useLanguage } from '../../app/providers/LanguageContext';
import { parseDoctors, tCity, tSpecialty, type ParsedDoctor } from '../../lib/utils/labels';
import { api, resolveMediaUrl } from '../../services/api/client';
import type { ApiResponse, PublicClinic } from '../../services/api/types';

export function ClinicProfilePage() {
  const { clinicToken } = useParams();
  const { lang } = useLanguage();
  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSpecialty, setActiveSpecialty] = useState<string>('ALL');

  useEffect(() => {
    if (!clinicToken) return;
    setLoading(true);
    setActiveSpecialty('ALL');
    api
      .get<ApiResponse<PublicClinic>>(`/api/v1/public/clinics/${encodeURIComponent(clinicToken)}`)
      .then((r) => setClinic(r.data.data))
      .catch(() => setClinic(null))
      .finally(() => setLoading(false));
  }, [clinicToken]);

  const clinicDoctors: ParsedDoctor[] = useMemo(
    () => (clinic ? parseDoctors(clinic.doctorsJson) : []),
    [clinic]
  );

  const specialties = useMemo(() => {
    if (!clinic) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const o of clinic.offers) {
      const sp = o.specialty?.toUpperCase();
      if (sp && !seen.has(sp)) {
        seen.add(sp);
        list.push(sp);
      }
    }
    for (const d of clinicDoctors) {
      const sp = d.specialty?.toUpperCase();
      if (sp && !seen.has(sp)) {
        seen.add(sp);
        list.push(sp);
      }
    }
    return list;
  }, [clinic, clinicDoctors]);

  if (loading) {
    return (
      <WebsiteLayout>
        <SkeletonGroup
          className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8"
          label={lang === 'ar' ? 'جاري تحميل ملف العيادة...' : 'Loading clinic profile...'}
        >
          <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row gap-6 items-start">
            <Skeleton className="w-full sm:w-44 h-40 rounded-2xl shrink-0" />
            <div className="space-y-3 flex-1 w-full">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-7 w-56" />
                <Skeleton className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-64 max-w-full" />
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-4 w-52" />
                <Skeleton className="h-7 w-36 rounded-lg" />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Skeleton className="h-8 w-32 rounded-xl" />
                <Skeleton className="h-8 w-32 rounded-xl" />
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <Skeleton className="h-6 w-52" />
            <SkeletonTileGrid count={3} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5" />
          </section>
        </SkeletonGroup>
      </WebsiteLayout>
    );
  }

  if (!clinic) {
    return (
      <WebsiteLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-black text-[#0F4C5C]">{lang === 'ar' ? 'العيادة غير موجودة' : 'Clinic Not Found'}</h1>
          <Link to="/offers" className="inline-block px-5 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-sm font-bold">
            {lang === 'ar' ? 'العودة للعروض' : 'Back to Offers'}
          </Link>
        </div>
      </WebsiteLayout>
    );
  }

  const allPhones = [
    clinic.phone,
    ...(clinic.additionalPhones ? clinic.additionalPhones.split(',').map((p) => p.trim()) : []),
  ].filter(Boolean) as string[];

  const socialLinks: { platform: string; url: string }[] = (() => {
    if (!clinic.socialLinksJson) return [];
    try {
      const arr = JSON.parse(clinic.socialLinksJson);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  })();

  const posts = clinic.posts ?? [];

  return (
    <WebsiteLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 rf-fade-in">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 flex flex-col sm:flex-row gap-6 items-start">
          {clinic.imageUrl ? (
            <img src={resolveMediaUrl(clinic.imageUrl)} alt={clinic.name} className="w-full sm:w-44 h-40 rounded-2xl object-cover border border-slate-200 shrink-0" />
          ) : (
            <div className="w-full sm:w-44 h-40 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
              <Building2 className="w-12 h-12" />
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-[#0F4C5C]">{clinic.name}</h1>
              {clinic.verified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {lang === 'ar' ? 'عيادة موثّقة' : 'Verified Clinic'}
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-500">
              {tSpecialty(clinic.specialty, lang)} • {tCity(clinic.city, lang)}
              {clinic.licenseNumber ? ` • ${lang === 'ar' ? 'رقم الترخيص:' : 'License:'} ${clinic.licenseNumber}` : ''}
            </p>
            {clinic.address && (
              <div className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0F4C5C]" />
                  {clinic.address}
                </span>
                {clinic.locationUrl && (
                  <a href={clinic.locationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'فتح على خرائط جوجل' : 'Open on Google Maps'}</span>
                  </a>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              {allPhones.map((p, i) => (
                <a key={i} href={`tel:${p}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs font-bold text-slate-800" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  {p}
                </a>
              ))}
              {socialLinks.map((sl, i) => (
                <a
                  key={`soc-${i}`}
                  href={sl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF4F6] hover:bg-[#D6EAEF] text-[#0F4C5C] text-xs font-extrabold transition"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{sl.platform}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Clinic Before & After Posts Gallery */}
        {posts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Images className="w-5 h-5 text-[#F59E0B]" />
              <h2 className="text-xl font-black text-slate-900">
                {lang === 'ar' ? `حالات قبل وبعد وأعمال العيادة (${posts.length})` : `Before & After Results (${posts.length})`}
              </h2>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {posts.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
                  <div className={`grid ${p.beforeImageUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-0.5 bg-slate-100 h-52`}>
                    {p.beforeImageUrl && (
                      <div className="relative h-full overflow-hidden">
                        <img src={resolveMediaUrl(p.beforeImageUrl)} alt="Before" className="w-full h-full object-cover" />
                        <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[11px] font-bold">
                          {lang === 'ar' ? 'قبل' : 'Before'}
                        </span>
                      </div>
                    )}
                    <div className="relative h-full overflow-hidden">
                      <img src={resolveMediaUrl(p.afterImageUrl)} alt={p.title} className="w-full h-full object-cover" />
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[11px] font-bold">
                        {p.beforeImageUrl ? (lang === 'ar' ? 'بعد' : 'After') : lang === 'ar' ? 'النتيجة' : 'Result'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="text-sm font-black text-slate-900">{p.title}</h3>
                    {p.description && <p className="text-xs text-slate-600 leading-relaxed">{p.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Specialty-First Departments (Specialties -> Doctors + Services) */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#0F4C5C]" />
              <h2 className="text-xl font-black text-slate-900">
                {specialties.length > 1
                  ? lang === 'ar'
                    ? `أقسام وتخصصات العيادة (${specialties.length} تخصصات • ${clinic.offers.length} خدمة)`
                    : `Clinic Departments & Specialties (${specialties.length} • ${clinic.offers.length} services)`
                  : lang === 'ar'
                    ? `الأطباء والخدمات المتاحة (${clinic.offers.length})`
                    : `Doctors & Available Services (${clinic.offers.length})`}
              </h2>
            </div>
          </div>

          {/* Specialty Filter Tabs (shown prominently when clinic has multiple specialties) */}
          {specialties.length > 1 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSpecialty('ALL')}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                  activeSpecialty === 'ALL'
                    ? 'bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F4C5C]/40'
                }`}
              >
                {lang === 'ar' ? `كل الأقسام (${clinic.offers.length})` : `All Departments (${clinic.offers.length})`}
              </button>
              {specialties.map((sp) => {
                const spOffersCount = clinic.offers.filter((o) => o.specialty?.toUpperCase() === sp).length;
                const spDocsCount = clinicDoctors.filter((d) => d.specialty?.toUpperCase() === sp).length;
                const isActive = activeSpecialty === sp;
                return (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setActiveSpecialty(sp)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-xs'
                        : 'bg-white text-[#0F4C5C] border-slate-200 hover:bg-[#EAF4F6]/60'
                    }`}
                  >
                    <span>{tSpecialty(sp, lang)}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-[#EAF4F6] text-[#0F4C5C]'}`}>
                      {spOffersCount} {lang === 'ar' ? 'خدمة' : 'svc'}
                      {spDocsCount > 0 ? ` • ${spDocsCount} ${lang === 'ar' ? 'دكتور' : 'doc'}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Render each visible Specialty Department with its Doctors + Services */}
          {(activeSpecialty === 'ALL' ? (specialties.length > 0 ? specialties : ['ALL']) : [activeSpecialty]).map((sp) => {
            const deptOffers =
              sp === 'ALL'
                ? clinic.offers
                : clinic.offers.filter((o) => o.specialty?.toUpperCase() === sp);
            const deptDoctors =
              sp === 'ALL'
                ? clinicDoctors
                : clinicDoctors.filter(
                    (d) => d.specialty?.toUpperCase() === sp || (!d.specialty && specialties.length <= 1)
                  );
            if (deptOffers.length === 0 && deptDoctors.length === 0) return null;

            return (
              <div key={sp} className="space-y-5 pt-2">
                {specialties.length > 1 && sp !== 'ALL' && (
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <h3 className="text-lg font-black text-[#0F4C5C] flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
                      <span>{lang === 'ar' ? `قسم ${tSpecialty(sp, lang)}` : `${tSpecialty(sp, lang)} Department`}</span>
                    </h3>
                    <span className="text-xs font-bold text-slate-500">
                      {deptOffers.length} {lang === 'ar' ? 'خدمة' : 'services'}
                    </span>
                  </div>
                )}

                {/* Department Doctors */}
                {deptDoctors.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4" />
                      <span>
                        {lang === 'ar'
                          ? specialties.length > 1 && sp !== 'ALL'
                            ? `أطباء قسم ${tSpecialty(sp, lang)}`
                            : 'أطباء العيادة'
                          : 'Department Doctors'}
                      </span>
                    </h4>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {deptDoctors.map((doc, idx) => (
                        <Link
                          key={doc.id || `${sp}-${idx}`}
                          to={`/clinics/${clinic.clinicToken}/doctors/${encodeURIComponent(doc.id || doc.name)}`}
                          className="bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C]/40 hover:shadow-md p-4 flex items-start gap-3 transition-all group"
                        >
                          {doc.photoUrl ? (
                            <img
                              src={resolveMediaUrl(doc.photoUrl)}
                              alt={doc.name}
                              className="w-14 h-14 rounded-full object-cover border-2 border-[#EAF4F6] shrink-0"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                              <Stethoscope className="w-6 h-6" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="font-extrabold text-sm text-slate-900 group-hover:text-[#0F4C5C] truncate">
                              {doc.name}
                            </p>
                            {doc.title && <p className="text-xs text-slate-500 truncate">{doc.title}</p>}
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {doc.experienceYears != null && doc.experienceYears > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 text-[10px] font-extrabold">
                                  <Award className="w-3 h-3 text-[#F59E0B]" />
                                  {lang === 'ar' ? `+${doc.experienceYears} سنة خبرة` : `${doc.experienceYears}+ yrs`}
                                </span>
                              )}
                              <span className="text-[11px] font-extrabold text-[#0F4C5C] group-hover:underline">
                                {lang === 'ar' ? 'عرض البروفايل والخبرات ←' : 'View Profile →'}
                              </span>
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Department Services */}
                {deptOffers.length > 0 && (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {deptOffers.map((o) => (
                      <OfferCard key={o.offerToken} offer={o} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </WebsiteLayout>
  );
}
