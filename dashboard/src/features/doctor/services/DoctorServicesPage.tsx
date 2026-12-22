import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  ImagePlus,
  Images,
  Pencil,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Stethoscope,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { useLanguage } from '../../../app/providers/LanguageContext';
import {
  parseDoctors,
  parseSlots,
  tCurrency,
  tDay,
  tSpecialty,
  WEEK_DAYS,
  type ParsedDoctor,
  type ParsedSlot,
} from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type { ApiResponse, Clinic, ClinicServiceItem } from '../../../services/api/types';

interface PortfolioItem {
  imageUrl: string;
  caption?: string;
}

function parsePortfolio(raw?: string): PortfolioItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

const SPECIALTY_OPTIONS = [
  { value: 'DERMATOLOGY', ar: 'جلدية وبشرة', en: 'Dermatology & Skin' },
  { value: 'COSMETICS', ar: 'تجميل وعناية', en: 'Aesthetics & Cosmetics' },
  { value: 'LASER', ar: 'ليزر وإزالة شعر', en: 'Laser & Hair Removal' },
  { value: 'DENTAL', ar: 'أسنان وتجميل', en: 'Dental & Cosmetic' },
  { value: 'PLASTIC_SURGERY', ar: 'جراحة تجميل', en: 'Plastic Surgery' },
  { value: 'HAIR_TRANSPLANT', ar: 'زراعة وعلاج الشعر', en: 'Hair Transplant' },
  { value: 'NUTRITION', ar: 'تغذية وعلاج السمنة', en: 'Nutrition & Slimming' },
  { value: 'OPHTHALMOLOGY', ar: 'عيون وليزك', en: 'Ophthalmology & LASIK' },
  { value: 'OBGYN', ar: 'نساء وتوليد', en: 'OB/GYN' },
  { value: 'ORTHOPEDICS', ar: 'عظام وعلاج طبيعي', en: 'Orthopedics & Physio' },
  { value: 'ENT', ar: 'أنف وأذن وحنجرة', en: 'ENT' },
  { value: 'MULTI_SPECIALTY', ar: 'مركز متعدد التخصصات', en: 'Multi-Specialty Center' },
];

export function DoctorServicesPage() {
  const { lang } = useLanguage();
  const ar = lang === 'ar';
  const cur = tCurrency(lang);

  const [services, setServices] = useState<ClinicServiceItem[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [featuringId, setFeaturingId] = useState<number | null>(null);
  const [minCommission, setMinCommission] = useState<number>(12);
  const [platformFeePercent, setPlatformFeePercent] = useState<number>(4);

  // Clean modal + optional advanced drawer
  const [formOpen, setFormOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Core 4 fields
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('DERMATOLOGY');
  const [originalPrice, setOriginalPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [bloggerCommissionPercent, setBloggerCommissionPercent] = useState('12');

  // Optional / Advanced fields
  const [maxDailyBookings, setMaxDailyBookings] = useState('15');
  const [waitingTimeMinutes, setWaitingTimeMinutes] = useState('15');
  const [slots, setSlots] = useState<ParsedSlot[]>([{ day: 'SAT', from: '14:00', to: '20:00', slotMinutes: 30 }]);
  const [clinicRoster, setClinicRoster] = useState<ParsedDoctor[]>([]);
  const [doctors, setDoctors] = useState<ParsedDoctor[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const load = (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    api
      .get<ApiResponse<ClinicServiceItem[]>>('/api/v1/doctor/services')
      .then((r) => setServices(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    api
      .get<ApiResponse<Clinic>>('/api/v1/doctor/clinic')
      .then((r) => {
        const parsed = parseDoctors(r.data.data?.clinicDoctorsJson).filter((d) => d.name?.trim());
        setClinicRoster(parsed);
        if (r.data.data?.specialty) {
          setSpecialty((prev) => prev || r.data.data.specialty);
        }
      })
      .catch(() => {});
    api
      .get<ApiResponse<{ minBloggerCommissionPercent: number; platformFeePercent?: number }>>('/api/v1/doctor/services/commission-floor')
      .then((r) => {
        const floor = Number(r.data.data.minBloggerCommissionPercent ?? 12);
        const pFee = Number(r.data.data.platformFeePercent ?? 4);
        setMinCommission(floor);
        setPlatformFeePercent(pFee);
        setBloggerCommissionPercent((prev) => (Number(prev) < floor ? String(floor) : prev));
      })
      .catch(() => {});
  };

  useEffect(() => {
    load(true);
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSpecialty('DERMATOLOGY');
    setOriginalPrice('');
    setOfferPrice('');
    setBloggerCommissionPercent(String(minCommission));
    setMaxDailyBookings('15');
    setWaitingTimeMinutes('15');
    setSlots([{ day: 'SAT', from: '14:00', to: '20:00', slotMinutes: 30 }]);
    setDoctors([]);
    setPortfolio([]);
    setDescription('');
    setFeatured(false);
    setShowAdvanced(false);
    setError('');
  };

  const openNewForm = () => {
    resetForm();
    setMsg('');
    setFormOpen(true);
  };

  const startEdit = (s: ClinicServiceItem) => {
    setEditingId(s.id);
    setTitle(s.title);
    setSpecialty(s.specialty);
    setOriginalPrice(s.originalPrice != null ? String(s.originalPrice) : '');
    setOfferPrice(String(s.offerPrice));
    setBloggerCommissionPercent(String(s.bloggerCommissionPercent));
    setMaxDailyBookings(s.maxDailyBookings != null ? String(s.maxDailyBookings) : '');
    setWaitingTimeMinutes(s.waitingTimeMinutes != null ? String(s.waitingTimeMinutes) : '15');
    const parsedSlots = parseSlots(s.availableSlots);
    setSlots(parsedSlots.length > 0 ? parsedSlots : [{ day: 'SAT', from: '14:00', to: '20:00', slotMinutes: 30 }]);
    setDoctors(parseDoctors(s.performingDoctors));
    setPortfolio(parsePortfolio(s.portfolioJson));
    setDescription(s.description ?? '');
    setFeatured(Boolean(s.featured));
    setShowAdvanced(Boolean(s.description || parsePortfolio(s.portfolioJson).length > 0 || parsedSlots.length > 1));
    setError('');
    setMsg('');
    setFormOpen(true);
  };

  const addSlot = () => setSlots((p) => [...p, { day: 'MON', from: '16:00', to: '21:00', slotMinutes: 30 }]);
  const updateSlot = (idx: number, patch: Partial<ParsedSlot>) =>
    setSlots((p) => p.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const removeSlot = (idx: number) => setSlots((p) => p.filter((_, i) => i !== idx));

  const isDoctorSelected = (doc: ParsedDoctor) =>
    doctors.some((d) => d.name.trim() === doc.name.trim() && (d.title ?? '').trim() === (doc.title ?? '').trim());

  const toggleRosterDoctor = (doc: ParsedDoctor) => {
    const publicDoc: ParsedDoctor = {
      id: doc.id,
      name: doc.name.trim(),
      title: (doc.title ?? '').trim(),
      specialty: doc.specialty,
      photoUrl: doc.photoUrl,
      bio: doc.bio,
      experienceYears: doc.experienceYears,
    };
    setDoctors((prev) =>
      prev.some((d) => d.name.trim() === publicDoc.name && (d.title ?? '').trim() === publicDoc.title)
        ? prev.filter((d) => !(d.name.trim() === publicDoc.name && (d.title ?? '').trim() === publicDoc.title))
        : [...prev, publicDoc]
    );
  };

  const uploadPortfolioPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPortfolio(true);
    setError('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      setPortfolio((prev) => [...prev, { imageUrl: res.data.data.url, caption: '' }]);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploadingPortfolio(false);
    }
  };
  const updatePortfolioCaption = (idx: number, caption: string) =>
    setPortfolio((prev) => prev.map((it, i) => (i === idx ? { ...it, caption } : it)));
  const removePortfolioItem = (idx: number) => setPortfolio((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setMsg('');
    const validSlots = slots.filter((s) => s.day && s.from && s.to);
    const validDoctors = doctors.filter((d) => d.name.trim());
    const payload = {
      title,
      specialty,
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      offerPrice: Number(offerPrice),
      bloggerCommissionPercent: Number(bloggerCommissionPercent),
      maxDailyBookings: maxDailyBookings ? Number(maxDailyBookings) : undefined,
      waitingTimeMinutes: waitingTimeMinutes ? Number(waitingTimeMinutes) : undefined,
      availableSlots: validSlots.length > 0 ? JSON.stringify(validSlots) : undefined,
      performingDoctors: validDoctors.length > 0 ? JSON.stringify(validDoctors) : undefined,
      portfolioJson: portfolio.length > 0 ? JSON.stringify(portfolio) : '',
      description,
      featured,
    };
    setSubmitting(true);
    try {
      if (editingId != null) {
        await api.put(`/api/v1/doctor/services/${editingId}`, payload);
        setMsg(ar ? 'تم تحديث ونشر الخدمة مباشرة بنجاح ✓' : 'Service updated and published immediately ✓');
      } else {
        await api.post('/api/v1/doctor/services', payload);
        setMsg(
          ar
            ? 'تم نشر الخدمة بنجاح وظهرت الآن مباشرة للمرضى والبلوجرز ✓'
            : 'Service published immediately and is now live for patients & bloggers ✓'
        );
      }
      resetForm();
      setFormOpen(false);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (s: ClinicServiceItem) => {
    if (togglingId === s.id) return;
    const next = s.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setTogglingId(s.id);
    setError('');
    try {
      await api.patch(`/api/v1/doctor/services/${s.id}/status`, { status: next });
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const toggleFeatured = async (s: ClinicServiceItem) => {
    if (featuringId === s.id) return;
    setFeaturingId(s.id);
    setError('');
    setMsg('');
    try {
      await api.patch(`/api/v1/doctor/services/${s.id}/featured`, { featured: !s.featured });
      setMsg(
        !s.featured
          ? ar
            ? `تم تمييز "${s.title}" ليظهر في قسم العروض المميزة ★`
            : `"${s.title}" marked as Featured ★`
          : ar
            ? `تم إلغاء تمييز "${s.title}"`
            : `Removed Featured status from "${s.title}"`
      );
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setFeaturingId(null);
    }
  };

  const offerPriceNum = Number(offerPrice) || 0;
  const origPriceNum = Number(originalPrice) || 0;
  const commNum = Number(bloggerCommissionPercent) || 0;
  const discountPct = origPriceNum > offerPriceNum && offerPriceNum > 0
    ? Math.round(((origPriceNum - offerPriceNum) / origPriceNum) * 100)
    : 0;
  const quickCommissionPresets = Array.from(new Set([minCommission, Math.max(minCommission, 15), 20, 25])).sort(
    (a, b) => a - b
  );

  const paginated = paginateSlice(services, page, 9);

  return (
    <div className="space-y-6">
      {/* Clean Header + Primary Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-5">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {ar ? 'العروض والخدمات' : 'Clinic Services & Offers'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {ar
              ? `أضف خدماتك في خطوة واحدة بسيطة — بتتنشر فوراً للمرضى والبلوجرز (${services.length} خدمة حالياً)`
              : `Publish clinic services in seconds — live immediately for patients & bloggers (${services.length} active)`}
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] hover:text-white text-slate-950 font-extrabold text-sm shadow-sm transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{ar ? 'إضافة خدمة جديدة' : 'Add New Service'}</span>
        </button>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
          {msg}
        </div>
      )}
      {error && !formOpen && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold">
          {error}
        </div>
      )}

      {/* Services List */}
      {loading ? (
        <SkeletonList rows={3} withAction />
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
            <Sparkles className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-black text-slate-900">
            {ar ? 'لسه مفيش خدمات مضافة في عيادتك' : 'No services added yet'}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            {ar
              ? 'أضف أول خدمة في 20 ثانية بس (الاسم، السعر، ونسبة البلوجر) وهتظهر فوراً للمرضى وصناع المحتوى!'
              : 'Add your first service in 20 seconds (title, price, and blogger commission) to go live immediately!'}
          </p>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold text-sm cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#FCD34D]" />
            <span>{ar ? 'إضافة أول خدمة الآن' : 'Add Your First Service'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3 rf-fade-in">
          <div className="grid gap-3">
            {paginated.slice.map((s) => {
              const sSlots = parseSlots(s.availableSlots);
              const sDocs = parseDoctors(s.performingDoctors);
              const sPortfolio = parsePortfolio(s.portfolioJson);
              return (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-start justify-between gap-4 hover:border-[#0F4C5C]/30 transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {sPortfolio[0]?.imageUrl && (
                      <img
                        src={resolveMediaUrl(sPortfolio[0].imageUrl)}
                        alt={s.title}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0 hidden sm:block"
                      />
                    )}
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                          {tSpecialty(s.specialty, lang)}
                        </span>
                        {s.featured && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                            {ar ? 'عرض مميز' : 'Featured'}
                          </span>
                        )}
                        <StatusBadge status={s.approvalStatus} />
                        <StatusBadge status={s.status} />
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong className="text-[#0F4C5C] text-sm">{s.offerPrice} {cur}</strong>
                        {s.originalPrice && s.originalPrice > s.offerPrice && (
                          <span className="line-through text-slate-400 ms-1.5">{s.originalPrice} {cur}</span>
                        )}
                        {' • '}
                        {ar ? 'عمولة البلوجر:' : 'Blogger:'} <strong className="text-amber-700">{s.bloggerCommissionPercent}%</strong>
                        {s.waitingTimeMinutes != null ? ` • ${ar ? 'الانتظار:' : 'Wait:'} ${s.waitingTimeMinutes} ${ar ? 'د' : 'm'}` : ''}
                      </p>
                      {sDocs.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {sDocs.map((d, i) => (
                            <span key={i} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] text-[11px] font-bold">
                              <Stethoscope className="w-3 h-3" />
                              {d.name}{d.title ? ` (${d.title})` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                      {sSlots.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {sSlots.map((sl, i) => (
                            <span key={i} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold">
                              <Clock className="w-3 h-3 text-slate-500" />
                              {tDay(sl.day, lang)}: <span dir="ltr">{sl.from} - {sl.to}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {s.rejectionReason && <p className="text-xs text-rose-600 mt-1">{s.rejectionReason}</p>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <LoadingButton
                      type="button"
                      loading={featuringId === s.id}
                      onClick={() => void toggleFeatured(s)}
                      className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border ${
                        s.featured
                          ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                          : 'bg-white hover:bg-amber-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${s.featured ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-amber-500'}`} />
                      <span>{s.featured ? (ar ? 'إلغاء التمييز' : 'Unfeature') : (ar ? 'تمييز' : 'Feature')}</span>
                    </LoadingButton>
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#EAF4F6] hover:bg-[#D5EBF0] text-[#0F4C5C] text-xs font-bold cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>{ar ? 'تعديل' : 'Edit'}</span>
                    </button>
                    <LoadingButton
                      loading={togglingId === s.id}
                      loadingText={ar ? 'جاري...' : '...'}
                      onClick={() => toggleStatus(s)}
                      className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                    >
                      {s.status === 'ACTIVE' ? (ar ? 'إيقاف' : 'Pause') : (ar ? 'تفعيل' : 'Activate')}
                    </LoadingButton>
                  </div>
                </div>
              );
            })}
          </div>
          <Pagination
            page={paginated.page}
            totalPages={paginated.totalPages}
            totalElements={paginated.totalElements}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Simplified Add / Edit Service Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs"
          onClick={() => setFormOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
          >
            {/* Sticky Modal Header */}
            <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50/80">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0F4C5C] text-[#FCD34D] flex items-center justify-center">
                  {editingId != null ? <Pencil className="w-4 h-4" /> : <Plus className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="font-black text-[#0F4C5C] text-base">
                    {editingId != null
                      ? ar
                        ? `تعديل الخدمة #${editingId}`
                        : `Edit Service #${editingId}`
                      : ar
                        ? 'إضافة خدمة جديدة (سريع)'
                        : 'Add New Service (Quick)'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {ar ? 'املأ البيانات الأساسية وانشر فوراً — باقي الخيارات اختيارية' : 'Fill the essentials to publish — everything else is optional'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-200/70 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Step 1: Service Name & Specialty */}
              <div className="grid sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-7">
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    {ar ? 'اسم الخدمة / العرض' : 'Service Title'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={ar ? 'مثال: جلسة هيدرافيشل لتنظيف البشرة' : 'e.g. HydraFacial Session'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F4C5C]"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    {ar ? 'التخصص' : 'Specialty'} <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#0F4C5C]"
                  >
                    {SPECIALTY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {ar ? opt.ar : opt.en}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 2: Pricing */}
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                    {ar ? `سعر العرض للمريض (${cur})` : `Offer Price (${cur})`} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder={ar ? 'مثال: 1500' : 'e.g. 1500'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:outline-none focus:border-[#0F4C5C]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-extrabold text-slate-700">
                      {ar ? `السعر قبل الخصم (${cur} — اختياري)` : `Original Price (${cur} — optional)`}
                    </label>
                    {discountPct > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">
                        {ar ? `خصم ${discountPct}%` : `${discountPct}% OFF`}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    placeholder={ar ? 'مثال: 2000' : 'e.g. 2000'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#0F4C5C]"
                  />
                </div>
              </div>

              {/* Step 3: Blogger Commission with Quick Presets + Live Net Breakdown */}
              <div className="p-4 rounded-2xl bg-[#F5FAFB] border border-[#0F4C5C]/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#0F4C5C]">
                    {ar ? `عمولة البلوجر % (الحد الأدنى ${minCommission}%)` : `Blogger Commission % (min ${minCommission}%)`}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {quickCommissionPresets.map((pct) => {
                      const active = Number(bloggerCommissionPercent) === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setBloggerCommissionPercent(String(pct))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                            active
                              ? 'bg-[#0F4C5C] text-white'
                              : 'bg-white border border-slate-200 text-slate-700 hover:border-[#0F4C5C]'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                    <input
                      type="number"
                      step="0.5"
                      min={minCommission}
                      max="80"
                      required
                      value={bloggerCommissionPercent}
                      onChange={(e) => setBloggerCommissionPercent(e.target.value)}
                      className="w-16 px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-extrabold text-center"
                    />
                  </div>
                </div>

                {offerPriceNum > 0 && commNum > 0 ? (
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-[10px] text-emerald-700 font-bold">{ar ? 'صافي عيادتك' : 'Your Net'}</p>
                      <p className="font-black text-emerald-900 text-sm">
                        {(offerPriceNum - (offerPriceNum * (platformFeePercent + commNum)) / 100).toFixed(0)} {cur}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] text-slate-500 font-bold">{ar ? `للبلوجر (${commNum}%)` : `Blogger (${commNum}%)`}</p>
                      <p className="font-black text-amber-700 text-sm">{((offerPriceNum * commNum) / 100).toFixed(0)} {cur}</p>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] text-slate-500 font-bold">{ar ? `للمنصة (${platformFeePercent}%)` : `Platform (${platformFeePercent}%)`}</p>
                      <p className="font-black text-[#0F4C5C] text-sm">{((offerPriceNum * platformFeePercent) / 100).toFixed(0)} {cur}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-600">
                    {ar
                      ? `عمولة المنصة ثابتة ${platformFeePercent}% + عمولة البلوجر (كل ما تزودها، البلوجرز بيشيّروا عرضك أكتر).`
                      : `Platform fee is ${platformFeePercent}% + your chosen blogger rate.`}
                  </p>
                )}
              </div>

              {/* Step 4: Quick 1-Click Doctor Picker Pills */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-[#0F4C5C]" />
                    <span>{ar ? 'الدكتور القائم بالخدمة (اختياري)' : 'Performing Doctor (Optional)'}</span>
                  </label>
                  <Link to="/doctor/profile" className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F4C5C] hover:underline">
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{ar ? 'إدارة الأطباء' : 'Manage Doctors'}</span>
                  </Link>
                </div>

                {clinicRoster.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    {ar
                      ? 'يمكنك إضافة أطباء العيادة من "ملف العيادة" لاختيارهم هنا بضغطة واحدة.'
                      : 'Add doctors in Clinic Profile to select them here with 1 click.'}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {clinicRoster.map((doc, idx) => {
                      const selected = isDoctorSelected(doc);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleRosterDoctor(doc)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                            selected
                              ? 'bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F4C5C]'
                          }`}
                        >
                          {doc.photoUrl ? (
                            <img src={resolveMediaUrl(doc.photoUrl)} alt={doc.name} className="w-6 h-6 rounded-full object-cover" />
                          ) : (
                            <Stethoscope className="w-3.5 h-3.5 opacity-80" />
                          )}
                          <span>{doc.name}</span>
                          {selected && <Check className="w-3.5 h-3.5 text-[#FCD34D]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible Optional / Advanced Settings (Slots, Photos, Description, Featured) */}
              <div className="border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-extrabold text-slate-700 transition cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#0F4C5C]" />
                    <span>
                      {ar
                        ? 'خيارات إضافية (المواعيد، صور قبل وبعد، الوصف، تمييز العرض)'
                        : 'Optional Settings (Slots, Portfolio Photos, Description, Featured)'}
                    </span>
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                </button>

                {showAdvanced && (
                  <div className="mt-4 space-y-5 pt-1">
                    {/* Description */}
                    <div>
                      <label className="block text-xs font-extrabold text-slate-700 mb-1.5">
                        {ar ? 'وصف العرض والتفاصيل' : 'Service Description'}
                      </label>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        rows={2}
                        placeholder={ar ? 'مثال: تشمل الجلسة تنظيف عميق وماسك مرطب...' : 'Details included in this offer...'}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>

                    {/* Portfolio Photos */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
                          <Images className="w-4 h-4" />
                          <span>{ar ? 'صور الخدمة / قبل وبعد' : 'Service & Before/After Photos'}</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF4F6] hover:bg-[#D8ECEF] text-[#0F4C5C] text-xs font-extrabold cursor-pointer">
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>{uploadingPortfolio ? (ar ? 'جاري الرفع...' : 'Uploading...') : ar ? 'رفع صورة' : 'Upload Photo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingPortfolio}
                            onChange={(e) => void uploadPortfolioPhoto(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                      {portfolio.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {portfolio.map((item, idx) => (
                            <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                              <div className="relative h-24 bg-slate-200">
                                <img src={resolveMediaUrl(item.imageUrl)} alt={item.caption || 'Portfolio'} className="w-full h-full object-cover" />
                                <button
                                  type="button"
                                  onClick={() => removePortfolioItem(idx)}
                                  className="absolute top-1 end-1 p-1 rounded-lg bg-rose-600 text-white"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                              <input
                                value={item.caption ?? ''}
                                onChange={(e) => updatePortfolioCaption(idx, e.target.value)}
                                placeholder={ar ? 'وصف الصورة' : 'Caption'}
                                className="px-2 py-1 text-[11px] bg-white border-t border-slate-200"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Booking Slots */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
                          <CalendarClock className="w-4 h-4" />
                          <span>{ar ? 'مواعيد الحجز المتاحة' : 'Available Booking Slots'}</span>
                        </label>
                        <button type="button" onClick={addSlot} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline cursor-pointer">
                          <Plus className="w-3.5 h-3.5" />
                          <span>{ar ? 'إضافة يوم' : 'Add Day'}</span>
                        </button>
                      </div>
                      <div className="space-y-2">
                        {slots.map((sl, idx) => (
                          <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center bg-slate-50 p-2 rounded-xl border border-slate-200/70">
                            <select value={sl.day} onChange={(e) => updateSlot(idx, { day: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold">
                              {WEEK_DAYS.map((d) => (
                                <option key={d} value={d}>{tDay(d, lang)}</option>
                              ))}
                            </select>
                            <input type="time" value={sl.from} onChange={(e) => updateSlot(idx, { from: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs" />
                            <input type="time" value={sl.to} onChange={(e) => updateSlot(idx, { to: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs" />
                            <select value={sl.slotMinutes} onChange={(e) => updateSlot(idx, { slotMinutes: Number(e.target.value) })} className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs">
                              {[15, 20, 30, 45, 60].map((m) => (
                                <option key={m} value={m}>{ar ? `كل ${m} د` : `Every ${m}m`}</option>
                              ))}
                            </select>
                            <button type="button" onClick={() => removeSlot(idx)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 justify-self-end cursor-pointer">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Limits & Wait time */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {ar ? 'أقصى حجوزات يومياً' : 'Max Daily Bookings'}
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={maxDailyBookings}
                          onChange={(e) => setMaxDailyBookings(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {ar ? 'مدة الانتظار (دقيقة)' : 'Expected Wait (min)'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="240"
                          value={waitingTimeMinutes}
                          onChange={(e) => setWaitingTimeMinutes(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                    </div>

                    {/* Featured Toggle */}
                    <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => setFeatured(e.target.checked)}
                        className="w-4 h-4 accent-[#F59E0B] rounded"
                      />
                      <Star className={`w-4 h-4 ${featured ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-amber-600'}`} />
                      <span className="text-xs font-extrabold text-amber-950">
                        {ar ? 'تمييز الخدمة في قسم العروض المميزة' : 'Mark as Featured Offer'}
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {error}
                </div>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/80">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                {ar ? 'إلغاء' : 'Cancel'}
              </button>
              <LoadingButton
                type="submit"
                loading={submitting}
                loadingText={editingId != null ? (ar ? 'جاري الحفظ...' : 'Saving...') : ar ? 'جاري النشر...' : 'Publishing...'}
                className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] hover:text-white text-slate-950 font-extrabold text-sm shadow-sm"
              >
                {editingId != null ? (ar ? 'حفظ التعديلات' : 'Save Changes') : ar ? 'نشر الخدمة الآن' : 'Publish Service Now'}
              </LoadingButton>
            </div>
          </form>
        </div>
      )}

      <SupportBanner
        compact
        titleAr="تحتاج مساعدة في إضافة عرض أو تفعيل خدمة؟"
        titleEn="Need help adding or activating a service?"
        whatsappMessage="مرحباً دعم ريفيرا، أحتاج مساعدة بخصوص العروض والخدمات في حساب العيادة."
      />
    </div>
  );
}
