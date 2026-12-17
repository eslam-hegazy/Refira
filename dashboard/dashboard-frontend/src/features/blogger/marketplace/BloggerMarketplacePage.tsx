import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  Link2,
  MapPin,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { AffiliateLinkSummary, ApiResponse, MarketplaceOffer, PageResponse } from '../../../services/api/types';

interface ClinicGroup {
  clinicId: number;
  clinicName: string;
  city: string;
  specialties: string[];
  offers: MarketplaceOffer[];
  maxCommission: number;
  featuredCount: number;
}

export function BloggerMarketplacePage() {
  const { lang, isRtl } = useLanguage();
  const [offers, setOffers] = useState<MarketplaceOffer[]>([]);
  const [selectedClinicId, setSelectedClinicId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [generated, setGenerated] = useState<AffiliateLinkSummary | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get<ApiResponse<PageResponse<MarketplaceOffer>>>('/api/v1/blogger/marketplace?size=100')
      .then((r) => setOffers(r.data.data.content))
      .catch((err) => setError(extractErrorMessage(err)));
  }, []);

  const featuredOffers = useMemo(() => offers.filter((o) => o.featured), [offers]);

  const clinics = useMemo<ClinicGroup[]>(() => {
    const map = new Map<number, ClinicGroup>();
    for (const o of offers) {
      let g = map.get(o.clinicId);
      if (!g) {
        g = {
          clinicId: o.clinicId,
          clinicName: o.clinicName,
          city: o.city,
          specialties: [],
          offers: [],
          maxCommission: 0,
          featuredCount: 0,
        };
        map.set(o.clinicId, g);
      }
      g.offers.push(o);
      if (!g.specialties.includes(o.specialty)) g.specialties.push(o.specialty);
      if (o.bloggerCommissionPercent > g.maxCommission) g.maxCommission = o.bloggerCommissionPercent;
      if (o.featured) g.featuredCount++;
    }
    const q = search.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => {
        if (!q) return true;
        return (
          c.clinicName.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.specialties.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.featuredCount - a.featuredCount || b.offers.length - a.offers.length);
  }, [offers, search]);

  const selectedClinic = useMemo(
    () => clinics.find((c) => c.clinicId === selectedClinicId) ?? null,
    [clinics, selectedClinicId]
  );

  const generateLink = async (serviceId: number) => {
    setError('');
    try {
      const res = await api.post<ApiResponse<AffiliateLinkSummary>>('/api/v1/blogger/links', { serviceId });
      setGenerated(res.data.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const renderOfferCard = (o: MarketplaceOffer) => (
    <div
      key={o.serviceId}
      className={`bg-white rounded-2xl border p-5 flex flex-col justify-between gap-4 hover:shadow-md transition-shadow ${
        o.featured ? 'border-[#F59E0B] ring-1 ring-[#F59E0B]/30' : 'border-slate-200'
      }`}
    >
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#EAF4F6] text-[#0F4C5C]">
              {o.specialty}
            </span>
            {o.featured && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E]">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                {lang === 'ar' ? 'مميز' : 'Featured'}
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold text-slate-500">{o.city}</span>
        </div>
        <h3 className="text-base font-extrabold text-slate-900">{o.title}</h3>
        <p className="text-xs text-slate-500">{o.clinicName}</p>
        {o.description && <p className="text-xs text-slate-600 line-clamp-2">{o.description}</p>}
      </div>

      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-baseline gap-1.5">
            <span className="font-extrabold text-slate-900">{o.offerPrice} EGP</span>
            {o.originalPrice && o.originalPrice > o.offerPrice && (
              <span className="text-xs text-slate-400 line-through">{o.originalPrice}</span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 font-extrabold text-[#D97706] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full text-xs">
            <Sparkles className="w-3.5 h-3.5" />
            {o.bloggerCommissionPercent}% ({o.estimatedBloggerProfit} EGP)
          </span>
        </div>
        <button
          type="button"
          onClick={() => generateLink(o.serviceId)}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
          <span>{lang === 'ar' ? 'توليد لينك الحجز' : 'Get Referral Link'}</span>
        </button>
      </div>
    </div>
  );

  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'سوق العيادات والعروض المعتمدة' : 'Clinics & Approved Offers'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar'
              ? 'تصفح العروض المميزة أو اختر أي عيادة لاستعراض جميع خدماتها وتوليد لينك الحجز'
              : 'Explore Featured Offers or open any clinic to browse its services and generate your link'}
          </p>
        </div>
      </div>

      {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{error}</div>}

      {generated && (
        <div className="p-5 rounded-2xl bg-[#EAF4F6] border border-[#0F4C5C]/20 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-[#0F4C5C]">
              {lang === 'ar'
                ? `لينك الحجز المباشر لـ "${generated.serviceTitle}" جاهز:`
                : `Direct booking link for "${generated.serviceTitle}":`}
            </p>
            <p className="font-mono text-sm font-extrabold text-slate-900 mt-1 break-all" dir="ltr">
              {generated.shareUrl}
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Promo Code: <strong className="font-mono">{generated.promoCode}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(generated.shareUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : lang === 'ar' ? 'نسخ اللينك' : 'Copy Link'}</span>
          </button>
        </div>
      )}

      {/* Dedicated Featured Offers Partition */}
      {!selectedClinic && featuredOffers.length > 0 && (
        <section className="space-y-3 bg-gradient-to-l from-[#FEF3C7]/45 to-white rounded-3xl border border-[#F59E0B]/40 p-5">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-[#F59E0B] fill-[#F59E0B]" />
            <h2 className="text-lg font-black text-[#0F4C5C]">
              {lang === 'ar' ? `العروض المميزة (${featuredOffers.length})` : `Featured Offers (${featuredOffers.length})`}
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{featuredOffers.map(renderOfferCard)}</div>
        </section>
      )}

      {/* Clinics-First View OR Selected Clinic's Services */}
      {selectedClinic ? (
        <section className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedClinicId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F4C5C] hover:text-[#D97706] cursor-pointer mb-1"
              >
                <BackIcon className="w-4 h-4" />
                <span>{lang === 'ar' ? 'العودة لجميع العيادات' : 'Back to All Clinics'}</span>
              </button>
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#0F4C5C]" />
                <span>{selectedClinic.clinicName}</span>
              </h2>
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                <span>{selectedClinic.city}</span> •{' '}
                <span>
                  {selectedClinic.offers.length} {lang === 'ar' ? 'سيرفس متاحة' : 'services available'}
                </span>
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-xs font-extrabold">
              {lang === 'ar'
                ? `عمولة تصل إلى ${selectedClinic.maxCommission}%`
                : `Up to ${selectedClinic.maxCommission}% commission`}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {selectedClinic.offers.map(renderOfferCard)}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              {lang === 'ar' ? `العيادات المتاحة (${clinics.length})` : `Available Clinics (${clinics.length})`}
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث باسم العيادة أو المدينة...' : 'Search clinic or city...'}
                className="w-full ps-10 pe-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {clinics.map((c) => (
              <button
                key={c.clinicId}
                type="button"
                onClick={() => setSelectedClinicId(c.clinicId)}
                className="text-start bg-white rounded-2xl border border-slate-200 hover:border-[#0F4C5C] hover:shadow-md p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-11 h-11 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </span>
                    {c.featuredCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-extrabold">
                        <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                        {c.featuredCount} {lang === 'ar' ? 'مميز' : 'Featured'}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-black text-slate-900">{c.clinicName}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{c.city}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {c.specialties.map((sp) => (
                      <span
                        key={sp}
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold">
                  <span className="text-[#0F4C5C]">
                    {c.offers.length} {lang === 'ar' ? 'عرض متاح' : 'offers'}
                  </span>
                  <span className="text-[#D97706]">
                    {lang === 'ar' ? `عمولة حتى ${c.maxCommission}%` : `Up to ${c.maxCommission}%`}
                  </span>
                </div>
              </button>
            ))}

            {clinics.length === 0 && (
              <div className="sm:col-span-2 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد عيادات معتمدة متاحة حالياً' : 'No approved clinics available yet'}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
