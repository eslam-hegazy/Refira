import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Stethoscope,
  Tag,
} from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { Skeleton, SkeletonGroup, SkeletonText } from '../../components/ui/Skeleton';
import { LoadingButton } from '../../components/ui/Spinner';
import { getAttribution, getClinicAttribution, saveAttribution } from '../../features/affiliate-tracking/attribution';
import { useLanguage } from '../../app/providers/LanguageContext';
import { discountPercent, parseDoctors, parseSlots, tCity, tCurrency, tDay, tSpecialty } from '../../lib/utils/labels';
import { api, extractErrorMessage, resolveMediaUrl } from '../../services/api/client';
import type { ApiResponse, BookingConfirmation, PublicOffer } from '../../services/api/types';

export function OfferDetailsPage() {
  const { offerToken } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const cur = tCurrency(lang);

  const [offer, setOffer] = useState<PublicOffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Fast Booking Form
  const [patientName, setPatientName] = useState(() => localStorage.getItem('refira_patient_name') || '');
  const [patientPhone, setPatientPhone] = useState(() => localStorage.getItem('refira_patient_phone') || '');
  const [preferredDate, setPreferredDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [selectedSlot, setSelectedSlot] = useState('');
  const [selectedDoctorKey, setSelectedDoctorKey] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [websiteHp, setWebsiteHp] = useState(''); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const refFromUrl = searchParams.get('ref');

  useEffect(() => {
    if (offerToken && refFromUrl) {
      saveAttribution(offerToken, refFromUrl, 14);
      // Clean ?ref= from the URL bar once stored for a sleeker shareable URL
      navigate(`/offers/${encodeURIComponent(offerToken)}`, { replace: true });
    }
  }, [offerToken, refFromUrl, navigate]);

  useEffect(() => {
    if (!offerToken) return;
    setLoading(true);
    setNotFound(false);
    api
      .get<ApiResponse<PublicOffer>>(`/api/v1/public/offers/${encodeURIComponent(offerToken)}`)
      .then((r) => {
        setOffer(r.data.data);
        const slots = parseSlots(r.data.data.availableSlots);
        if (slots.length > 0) {
          setSelectedSlot(`${slots[0].day} ${slots[0].from}-${slots[0].to}`);
        }
        const offerDocs = parseDoctors(r.data.data.performingDoctors);
        if (offerDocs.length > 0) {
          setSelectedDoctorKey(offerDocs[0].id || offerDocs[0].name);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [offerToken]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offer || submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const storedRef = refFromUrl || getAttribution(offer.offerToken) || getClinicAttribution(offer.clinicToken);
      const offerDocs = parseDoctors(offer.performingDoctors);
      const chosenDoc =
        offerDocs.find((d) => (d.id || d.name) === selectedDoctorKey) ??
        (offerDocs.length === 1 ? offerDocs[0] : undefined);
      const res = await api.post<ApiResponse<BookingConfirmation>>('/api/v1/public/bookings', {
        offerToken: offer.offerToken,
        patientName,
        patientPhone,
        preferredDate: preferredDate || undefined,
        preferredSlot: selectedSlot || undefined,
        assignedDoctorId: chosenDoc?.id || undefined,
        assignedDoctorName: chosenDoc?.name || undefined,
        refCode: storedRef || undefined,
        promoCode: promoCode.trim() || undefined,
        website: websiteHp,
      });
      localStorage.setItem('refira_patient_phone', patientPhone.trim());
      localStorage.setItem('refira_patient_name', patientName.trim());
      sessionStorage.setItem('refira_last_booking', JSON.stringify(res.data.data));
      navigate('/booking-success', { state: res.data.data });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <WebsiteLayout>
        <SkeletonGroup
          className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-3 gap-6 items-start"
          label={lang === 'ar' ? 'جاري تحميل تفاصيل العرض...' : 'Loading offer details...'}
        >
          {/* Left/Main Offer & Clinic Info Skeleton */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="relative h-56 sm:h-64">
                <Skeleton className="h-full w-full rounded-none" />
                <div className="absolute top-4 start-4 flex gap-2">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>
              <div className="p-6 space-y-5">
                <div className="space-y-3">
                  <Skeleton className="h-8 w-3/4" />
                  <SkeletonText lines={2} />
                </div>

                {/* Price & Wait Time Skeleton */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div className="space-y-2">
                    <Skeleton className="h-3 w-36" />
                    <Skeleton className="h-8 w-32" />
                  </div>
                  <Skeleton className="h-10 w-44 rounded-xl" />
                </div>

                {/* Performing Doctors Skeleton */}
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-48" />
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                </div>

                {/* Clinic Card Skeleton */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Fast Booking Form Skeleton */}
          <div className="bg-white rounded-3xl border-2 border-slate-200 p-6 shadow-lg space-y-5">
            <div className="space-y-2">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ))}
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          </div>
        </SkeletonGroup>
      </WebsiteLayout>
    );
  }

  if (notFound || !offer) {
    return (
      <WebsiteLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'العرض غير متاح حالياً' : 'Offer Not Available'}
          </h1>
          <Link to="/offers" className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm">
            {lang === 'ar' ? 'تصفح العروض الأخرى' : 'Browse Other Offers'}
          </Link>
        </div>
      </WebsiteLayout>
    );
  }

  const docs = parseDoctors(offer.performingDoctors);
  const slots = parseSlots(offer.availableSlots);
  const disc = discountPercent(offer.originalPrice, offer.offerPrice);
  const activeRef = refFromUrl || getAttribution(offer.offerToken);

  return (
    <WebsiteLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-3 gap-6 items-start rf-fade-in">
        {/* Left/Main Offer & Clinic Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="relative h-56 sm:h-64 bg-gradient-to-br from-[#0F4C5C] to-[#0A3743] flex items-center justify-center">
              {offer.clinicImageUrl ? (
                <img src={resolveMediaUrl(offer.clinicImageUrl)} alt={offer.clinicName} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-16 h-16 text-white/30" />
              )}
              <div className="absolute top-4 start-4 flex gap-2">
                <span className="px-3 py-1 rounded-full bg-white/95 text-[#0F4C5C] text-xs font-extrabold">
                  {tSpecialty(offer.specialty, lang)}
                </span>
                {disc && (
                  <span className="px-3 py-1 rounded-full bg-[#F59E0B] text-slate-950 text-xs font-black">
                    {lang === 'ar' ? `خصم ${disc}%` : `${disc}% OFF`}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{offer.title}</h1>
                {offer.description && <p className="text-sm text-slate-600 mt-2 leading-relaxed">{offer.description}</p>}
              </div>

              {/* Price & Wait Time */}
              <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/15">
                <div>
                  <span className="text-xs text-slate-500 block">{lang === 'ar' ? 'سعر العرض (يُدفع في العيادة)' : 'Offer Price (Pay at Clinic)'}</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-[#0F4C5C]">{offer.offerPrice} {cur}</span>
                    {offer.originalPrice && offer.originalPrice > offer.offerPrice && (
                      <span className="text-sm text-slate-400 line-through">{offer.originalPrice} {cur}</span>
                    )}
                  </div>
                </div>
                {offer.waitingTimeMinutes != null && (
                  <div className="ms-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">
                    <Clock className="w-4 h-4 text-[#0F4C5C]" />
                    <span>
                      {lang === 'ar'
                        ? `مدة الانتظار المتوقعة: ${offer.waitingTimeMinutes} دقيقة`
                        : `Expected Wait: ${offer.waitingTimeMinutes} min`}
                    </span>
                  </div>
                )}
              </div>

              {/* Performing Doctors */}
              {docs.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-sm font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'الأطباء القائمون بالكشف في هذه الخدمة' : 'Performing Doctors'}</span>
                  </h2>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {docs.map((d, i) => (
                      <Link
                        key={i}
                        to={`/clinics/${offer.clinicToken}/doctors/${encodeURIComponent(d.id || d.name)}`}
                        className="p-3 rounded-xl bg-slate-50 hover:bg-[#EAF4F6]/60 border border-slate-200/80 hover:border-[#0F4C5C]/30 flex items-center gap-2.5 transition-colors group"
                      >
                        {d.photoUrl ? (
                          <img
                            src={resolveMediaUrl(d.photoUrl)}
                            alt={d.name}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                            <Stethoscope className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-extrabold text-sm text-slate-900 group-hover:text-[#0F4C5C] truncate">{d.name}</p>
                          {d.title && <p className="text-xs text-slate-500 truncate">{d.title}</p>}
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            {d.specialty && (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-[#EAF4F6] text-[#0F4C5C] text-[10px] font-extrabold">
                                {tSpecialty(d.specialty, lang)}
                              </span>
                            )}
                            <span className="text-[10px] font-extrabold text-[#0F4C5C] group-hover:underline">
                              {lang === 'ar' ? 'عرض البروفايل والخبرات ←' : 'View Profile →'}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Service Portfolio Gallery (Past Work / Trust Proof) */}
              {(() => {
                if (!offer.portfolioJson) return null;
                let items: { imageUrl: string; caption?: string }[] = [];
                try {
                  const parsed = JSON.parse(offer.portfolioJson);
                  if (Array.isArray(parsed)) items = parsed;
                } catch {
                  items = [];
                }
                if (items.length === 0) return null;
                return (
                  <div className="space-y-2.5">
                    <h2 className="text-sm font-extrabold text-[#0F4C5C]">
                      {lang === 'ar' ? 'صور الخدمة وحالات قبل وبعد (بورتفوليو)' : 'Service Photos & Before / After Cases'}
                    </h2>
                    <div className="grid sm:grid-cols-2 gap-3.5">
                      {items.map((item, i) => (
                        <div key={i} className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-2xs flex flex-col">
                          <img src={resolveMediaUrl(item.imageUrl)} alt={item.caption || offer.title} className="w-full h-48 object-cover bg-slate-100" />
                          {item.caption && (
                            <p className="p-3 text-xs leading-relaxed font-semibold text-slate-700 bg-white border-t border-slate-100">
                              {item.caption}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Clinic Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/clinics/${offer.clinicToken}`} className="inline-flex items-center gap-2 font-extrabold text-[#0F4C5C] hover:underline">
                    <Building2 className="w-4 h-4" />
                    <span>{offer.clinicName}</span>
                    {offer.clinicVerified && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </Link>
                  <Link to={`/clinics/${offer.clinicToken}`} className="text-xs font-bold text-[#0F4C5C] hover:underline">
                    {lang === 'ar' ? 'عرض ملف العيادة الكامل ←' : 'View Full Clinic Profile →'}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    {offer.clinicAddress || tCity(offer.city, lang)}
                  </span>
                  {offer.clinicLocationUrl && (
                    <a href={offer.clinicLocationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#0F4C5C] hover:underline">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'خرائط جوجل' : 'Google Maps'}</span>
                    </a>
                  )}
                  {offer.clinicPhone && (
                    <a href={`tel:${offer.clinicPhone}`} className="inline-flex items-center gap-1 font-mono font-bold text-slate-700" dir="ltr">
                      <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                      {offer.clinicPhone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sticky Fast Booking Form */}
        <div className="bg-white rounded-3xl border-2 border-[#0F4C5C]/20 p-6 shadow-lg lg:sticky lg:top-20 space-y-4">
          <div>
            <h2 className="text-xl font-black text-[#0F4C5C]">
              {lang === 'ar' ? 'احجز الآن مجاناً' : 'Book Free Now'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {lang === 'ar' ? 'بدون تسجيل حساب — ستحصل على كود QR فوري' : 'No account needed — get your QR code instantly'}
            </p>
          </div>

          {activeRef && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Tag className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? 'تم تفعيل رابط الإحالة بنجاح ✓' : 'Referral offer applied ✓'}</span>
            </div>
          )}

          <form onSubmit={handleBook} className="space-y-4">
            {/* Honeypot */}
            <input
              type="text"
              name="website"
              value={websiteHp}
              onChange={(e) => setWebsiteHp(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
            />

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}
              </label>
              <input
                required
                minLength={2}
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب اسمك ثلاثي' : 'Your full name'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'رقم الموبايل (واتساب) *' : 'Mobile Number (WhatsApp) *'}
              </label>
              <input
                type="tel"
                required
                pattern="^01[0125][0-9]{8}$"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono"
              />
            </div>

            {docs.length > 1 && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'اختر الدكتور المفضل للزيارة' : 'Choose Your Preferred Doctor'}
                </label>
                <select
                  value={selectedDoctorKey}
                  onChange={(e) => setSelectedDoctorKey(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                >
                  {docs.map((d, i) => (
                    <option key={i} value={d.id || d.name}>
                      {d.name}{d.title ? ` — ${d.title}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'اليوم المفضل للزيارة' : 'Preferred Date'}
              </label>
              <input
                type="date"
                value={preferredDate}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300"
              />
            </div>

            {slots.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <CalendarClock className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  <span>{lang === 'ar' ? 'اختر الميعاد المناسب من مواعيد العيادة' : 'Choose an Available Slot'}</span>
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {slots.map((sl, i) => {
                    const val = `${sl.day} ${sl.from}-${sl.to}`;
                    const active = selectedSlot === val;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedSlot(val)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <span>{tDay(sl.day, lang)}</span>
                        <span dir="ltr">{sl.from} - {sl.to}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'كود خصم / برومو كود (اختياري)' : 'Promo Code (optional)'}
              </label>
              <input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="SARA15"
                dir="ltr"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono uppercase"
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs font-bold text-amber-900">
              <span className="inline-flex items-center gap-1.5">
                <Banknote className="w-4 h-4" />
                <span>{lang === 'ar' ? 'يُدفع في العيادة:' : 'Pay at Clinic:'}</span>
              </span>
              <span className="text-base font-black">{offer.offerPrice} {cur}</span>
            </div>

            {error && <p className="text-xs font-bold text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-200">{error}</p>}

            <LoadingButton
              type="submit"
              loading={submitting}
              loadingText={lang === 'ar' ? 'جاري تأكيد الحجز...' : 'Confirming...'}
              className="w-full py-3.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-black text-sm shadow-sm min-h-[48px]"
            >
              {lang === 'ar' ? 'تأكيد الحجز والحصول على QR' : 'Confirm Booking & Get QR'}
            </LoadingButton>
          </form>
        </div>
      </div>
    </WebsiteLayout>
  );
}
