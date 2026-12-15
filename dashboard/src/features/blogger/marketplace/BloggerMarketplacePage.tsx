import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  MapPin,
  Phone,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { SkeletonTileGrid } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { Pagination } from '../../../components/ui/Pagination';
import { SocialShareBar } from '../../../components/common/SocialShareBar';
import { parseDoctors, parseSlots, tCurrency, tDay, tSpecialty } from '../../../lib/i18n/labels';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type {
  AffiliateLinkSummary,
  ApiResponse,
  BloggerClinicProfile,
  MarketplaceOffer,
  PageResponse,
} from '../../../services/api/types';

export function BloggerMarketplacePage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  const [generatingClinicLinkId, setGeneratingClinicLinkId] = useState<number | null>(null);
  const [loadingClinicId, setLoadingClinicId] = useState<number | null>(null);
  const [generated, setGenerated] = useState<AffiliateLinkSummary | null>(null);
  const [clinicProfile, setClinicProfile] = useState<BloggerClinicProfile | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get<ApiResponse<PageResponse<MarketplaceOffer>>>('/api/v1/blogger/marketplace', {
        params: { page, size: 9 },
      })
      .then((r) => {
        setOffers(r.data.data.content);
        setTotalPages(r.data.data.totalPages);
        setTotalElements(r.data.data.totalElements);
      })
      .catch((err) => setError(extractErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [page]);

  const generateLink = async (serviceId: number) => {
    if (generatingId !== null) return;
    setError('');
    setGeneratingId(serviceId);
    try {
      const res = await api.post<ApiResponse<AffiliateLinkSummary>>('/api/v1/blogger/links', { serviceId });
      setGenerated(res.data.data);
      setClinicProfile(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setGeneratingId(null);
    }
  };

  const generateClinicLink = async (clinicId: number) => {
    if (generatingClinicLinkId !== null) return;
    setError('');
    setGeneratingClinicLinkId(clinicId);
    try {
      const res = await api.post<ApiResponse<AffiliateLinkSummary>>('/api/v1/blogger/clinic-links', { clinicId });
      setGenerated(res.data.data);
      setClinicProfile(null);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setGeneratingClinicLinkId(null);
    }
  };

  const openClinicProfile = async (clinicId: number) => {
    if (loadingClinicId !== null) return;
    setError('');
    setLoadingClinicId(clinicId);
    try {
      const res = await api.get<ApiResponse<BloggerClinicProfile>>(`/api/v1/blogger/clinics/${clinicId}`);
      setClinicProfile(res.data.data);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoadingClinicId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'سوق العروض المعتمدة' : 'Approved Offers Marketplace'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'استعرض العروض، الأطباء القائمين بالكشف، مواعيد الحجز، وملف كل عيادة قبل توليد لينك الإحالة'
            : 'Inspect offers, performing doctors, booking slots, and clinic profiles before generating your referral link'}
        </p>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{error}</div>}

      {generated && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60"
          onClick={() => setGenerated(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 rf-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-[#0F4C5C] flex items-center gap-2">
                  <Link2 className="w-5 h-5 text-[#F59E0B]" />
                  <span>
                    {generated.linkType === 'CLINIC'
                      ? (lang === 'ar' ? 'رابطك الدائم للعيادة بالكامل' : 'Your Permanent Full-Clinic Link')
                      : (lang === 'ar' ? 'رابط التسويق الخاص بك للعرض' : 'Your Permanent Offer Referral Link')}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{generated.serviceTitle}</p>
              </div>
              <button type="button" onClick={() => setGenerated(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#EAF4F6] border border-[#0F4C5C]/20 space-y-2">
              <p className="text-[11px] font-bold text-[#0F4C5C]">
                {generated.linkType === 'CLINIC'
                  ? (lang === 'ar'
                      ? 'هذا اللينك ثابت للعيادة كلها — أي عميل يدخل منه ويحجز أي خدمة داخل العيادة تُحسب عمولتك تلقائياً:'
                      : 'Permanent link for this entire clinic — any service booked by visitors from this link earns you commission:')
                  : (lang === 'ar'
                      ? 'هذا اللينك ثابت خاص بك لهذه الخدمة (لا يتكرر مع كل ضغطة):'
                      : 'Permanent link for this service (never duplicates on click):')}
              </p>
              <div className="flex items-center gap-2">
                <p className="flex-1 font-mono text-xs font-extrabold text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200 break-all" dir="ltr">
                  {generated.shareUrl}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generated.shareUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}</span>
                </button>
              </div>
              <p className="text-xs text-slate-700">
                {lang === 'ar' ? 'كود الخصم:' : 'Promo Code:'}{' '}
                <strong className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">{generated.promoCode}</strong>
              </p>
            </div>

            <SocialShareBar
              url={generated.shareUrl}
              shareText={
                lang === 'ar'
                  ? `عرض مميز: ${generated.serviceTitle} — احجز الآن بأفضل سعر عبر ريفيرا (كود: ${generated.promoCode}):`
                  : `Special offer: ${generated.serviceTitle} — Book now on Refira (Code: ${generated.promoCode}):`
              }
            />
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonTileGrid count={6} withImage={false} className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4" />
      ) : (
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 rf-fade-in">
        {offers.map((o) => {
          const docs = parseDoctors(o.performingDoctors);
          const slots = parseSlots(o.availableSlots);
          return (
            <div key={o.serviceId} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EAF4F6] text-[#0F4C5C]">
                    {tSpecialty(o.specialty, lang)}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">{o.city}</span>
                </div>

                <h3 className="text-base font-extrabold text-slate-900">{o.title}</h3>

                <button
                  type="button"
                  disabled={loadingClinicId !== null}
                  onClick={() => void openClinicProfile(o.clinicId)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4C5C] hover:underline disabled:opacity-60"
                >
                  {loadingClinicId === o.clinicId ? <Spinner className="w-3.5 h-3.5" /> : <Building2 className="w-3.5 h-3.5" />}
                  <span>{o.clinicName}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EAF4F6]">
                    {lang === 'ar' ? 'ملف العيادة' : 'View Clinic'}
                  </span>
                </button>

                {o.description && <p className="text-xs text-slate-600 line-clamp-2">{o.description}</p>}

                {o.waitingTimeMinutes != null && (
                  <p className="text-[11px] text-slate-600 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    <span>
                      {lang === 'ar'
                        ? `مدة الانتظار المتوقعة: ${o.waitingTimeMinutes} دقيقة`
                        : `Expected wait: ${o.waitingTimeMinutes} min`}
                    </span>
                  </p>
                )}

                {docs.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {docs.map((d, i) => (
                      <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                        <Stethoscope className="w-3 h-3 text-[#0F4C5C]" />
                        {d.name}
                      </span>
                    ))}
                  </div>
                )}

                {slots.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {slots.slice(0, 3).map((sl, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-[#EAF4F6]/60 text-[#0F4C5C] text-[10px] font-bold">
                        {tDay(sl.day, lang)} <span dir="ltr">{sl.from}-{sl.to}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-extrabold text-slate-900">{o.offerPrice} {cur}</span>
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#D97706] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full text-xs">
                    <Sparkles className="w-3.5 h-3.5" />
                    {o.bloggerCommissionPercent}% ({o.estimatedBloggerProfit} {cur})
                  </span>
                </div>
                <div className="flex gap-2">
                  <LoadingButton
                    type="button"
                    loading={generatingId === o.serviceId}
                    disabled={generatingId !== null}
                    loadingText={lang === 'ar' ? 'جاري التوليد...' : 'Generating...'}
                    onClick={() => void generateLink(o.serviceId)}
                    className="flex-1 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'توليد لينك الحجز' : 'Get Referral Link'}</span>
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    loading={generatingClinicLinkId === o.clinicId}
                    disabled={generatingClinicLinkId !== null}
                    onClick={() => void generateClinicLink(o.clinicId)}
                    className="px-3 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-extrabold text-xs"
                    title={lang === 'ar' ? 'لينك للعيادة كلها' : 'Link for entire clinic'}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'لينك العيادة' : 'Clinic Link'}</span>
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    loading={loadingClinicId === o.clinicId}
                    disabled={loadingClinicId !== null}
                    onClick={() => void openClinicProfile(o.clinicId)}
                    className="px-3 py-2.5 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] font-bold text-xs"
                  >
                    {lang === 'ar' ? 'التفاصيل' : 'Clinic'}
                  </LoadingButton>
                </div>
              </div>
            </div>
          );
        })}
        {offers.length === 0 && (
          <div className="sm:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد عروض معتمدة متاحة حالياً' : 'No approved offers available yet'}
          </div>
        )}
      </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
        loading={loading}
      />

      {/* Clinic Profile Modal */}
      {clinicProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {clinicProfile.imageUrl ? (
                  <img src={resolveMediaUrl(clinicProfile.imageUrl)} alt={clinicProfile.name} className="w-16 h-16 rounded-2xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
                    <Building2 className="w-7 h-7" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-black text-[#0F4C5C]">{clinicProfile.name}</h3>
                    {clinicProfile.verified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {lang === 'ar' ? 'عيادة موثّقة' : 'Verified'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {tSpecialty(clinicProfile.specialty, lang)} • {clinicProfile.city}
                    {clinicProfile.licenseNumber ? ` • ${lang === 'ar' ? 'ترخيص:' : 'License:'} ${clinicProfile.licenseNumber}` : ''}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => setClinicProfile(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1-Click Full Clinic Link Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200">
              <div className="text-xs text-indigo-950">
                <p className="font-black">{lang === 'ar' ? 'روّج للعيادة بالكامل بلينك واحد!' : 'Promote this entire clinic with 1 link!'}</p>
                <p className="text-[11px] text-indigo-800">
                  {lang === 'ar'
                    ? 'أي عميل يدخل من لينك العيادة ويحجز أي خدمة جواها، عمولتك بتتحسب تلقائياً.'
                    : 'Any booking on any service at this clinic through your clinic link earns your commission.'}
                </p>
              </div>
              <LoadingButton
                type="button"
                loading={generatingClinicLinkId === clinicProfile.id}
                onClick={() => void generateClinicLink(clinicProfile.id)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shrink-0"
              >
                <Link2 className="w-4 h-4" />
                <span>{lang === 'ar' ? 'لينك العيادة كلها' : 'Get Full Clinic Link'}</span>
              </LoadingButton>
            </div>

            {/* Address, Map & Phones */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200/70 p-4 space-y-2.5 text-xs">
              {clinicProfile.address && (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-slate-700 font-semibold">
                    <MapPin className="w-4 h-4 text-[#0F4C5C]" />
                    {clinicProfile.address}
                  </span>
                  {clinicProfile.locationUrl && (
                    <a
                      href={clinicProfile.locationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] font-bold"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'فتح على الخريطة' : 'Open Map'}</span>
                    </a>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {clinicProfile.phone && (
                  <a href={`tel:${clinicProfile.phone}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono font-bold text-slate-800" dir="ltr">
                    <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    {clinicProfile.phone}
                  </a>
                )}
                {clinicProfile.additionalPhones
                  ?.split(',')
                  .map((p) => p.trim())
                  .filter(Boolean)
                  .map((p, i) => (
                    <a key={i} href={`tel:${p}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-mono font-bold text-slate-700" dir="ltr">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {p}
                    </a>
                  ))}
              </div>
            </div>

            {/* Clinic's Approved Services */}
            <div className="space-y-3">
              <h4 className="text-sm font-extrabold text-slate-900">
                {lang === 'ar' ? `الخدمات المعتمدة في العيادة (${clinicProfile.services.length})` : `Approved Services (${clinicProfile.services.length})`}
              </h4>
              {clinicProfile.services.map((s) => {
                const sDocs = parseDoctors(s.performingDoctors);
                const sSlots = parseSlots(s.availableSlots);
                return (
                  <div key={s.serviceId} className="p-4 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h5 className="font-extrabold text-slate-900 text-sm">{s.title}</h5>
                      <span className="text-xs font-extrabold text-[#D97706] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full">
                        {s.offerPrice} {cur} • {s.bloggerCommissionPercent}% ({s.estimatedBloggerProfit} {cur})
                      </span>
                    </div>
                    {s.waitingTimeMinutes != null && (
                      <p className="text-xs text-slate-600">
                        {lang === 'ar' ? `مدة الانتظار المتوقعة: ${s.waitingTimeMinutes} دقيقة` : `Expected wait: ${s.waitingTimeMinutes} min`}
                      </p>
                    )}
                    {sDocs.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {sDocs.map((d, i) => (
                          <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EAF4F6] text-[#0F4C5C] text-[11px] font-bold">
                            <Stethoscope className="w-3 h-3" />
                            {d.name}{d.title ? ` — ${d.title}` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                    {sSlots.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {sSlots.map((sl, i) => (
                          <span key={i} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            {tDay(sl.day, lang)}: <span dir="ltr">{sl.from} - {sl.to}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    <LoadingButton
                      type="button"
                      loading={generatingId === s.serviceId}
                      disabled={generatingId !== null}
                      loadingText={lang === 'ar' ? 'جاري التوليد...' : 'Generating...'}
                      onClick={() => void generateLink(s.serviceId)}
                      className="px-4 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'توليد لينك الحجز لهذه الخدمة' : 'Generate Link'}</span>
                    </LoadingButton>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
