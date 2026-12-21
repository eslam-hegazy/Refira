import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Check, ChevronDown, Clock, ImagePlus, Images, Pencil, Plus, Star, Stethoscope, Trash2, UserPlus, X } from 'lucide-react';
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

export function DoctorServicesPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [services, setServices] = useState<ClinicServiceItem[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [featuringId, setFeaturingId] = useState<number | null>(null);
  const [minCommission, setMinCommission] = useState<number>(12);
  const [platformFeePercent, setPlatformFeePercent] = useState<number>(4);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('DERMATOLOGY');
  const [originalPrice, setOriginalPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [bloggerCommissionPercent, setBloggerCommissionPercent] = useState('12');
  const [maxDailyBookings, setMaxDailyBookings] = useState('15');
  const [waitingTimeMinutes, setWaitingTimeMinutes] = useState('15');
  const [slots, setSlots] = useState<ParsedSlot[]>([{ day: 'SAT', from: '14:00', to: '20:00', slotMinutes: 30 }]);
  const [clinicRoster, setClinicRoster] = useState<ParsedDoctor[]>([]);
  const [doctors, setDoctors] = useState<ParsedDoctor[]>([]);
  const [doctorDropdownOpen, setDoctorDropdownOpen] = useState(false);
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
    setDoctorDropdownOpen(false);
    setPortfolio([]);
    setDescription('');
    setFeatured(false);
    setError('');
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
    const parsedDocs = parseDoctors(s.performingDoctors);
    setDoctors(parsedDocs);
    setDoctorDropdownOpen(false);
    setPortfolio(parsePortfolio(s.portfolioJson));
    setDescription(s.description ?? '');
    setFeatured(Boolean(s.featured));
    setError('');
    setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const removeDoctor = (idx: number) => setDoctors((p) => p.filter((_, i) => i !== idx));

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
        setMsg(
          lang === 'ar'
            ? 'تم تحديث ونشر الخدمة مباشرة بنجاح ✓'
            : 'Service updated and published immediately ✓'
        );
      } else {
        await api.post('/api/v1/doctor/services', payload);
        setMsg(
          lang === 'ar'
            ? 'تم نشر الخدمة بنجاح وظهرت الآن مباشرة للمرضى والبلوجرز ✓'
            : 'Service published immediately and is now live for patients & bloggers ✓'
        );
      }
      resetForm();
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
          ? lang === 'ar'
            ? `تم تمييز "${s.title}" ليظهر في قسم العروض المميزة ★`
            : `"${s.title}" marked as Featured ★`
          : lang === 'ar'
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

  const paginated = paginateSlice(services, page, 9);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'إدارة العروض والخدمات والمواعيد' : 'Clinic Services, Slots & Doctors'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? `حدّد السعر، نسبة البلوجر (الحد الأدنى ${minCommission}%)، مواعيد الحجز المتاحة، مدة الانتظار، والأطباء القائمين بالكشف`
            : `Set pricing, blogger commission (min ${minCommission}%), available booking slots, wait time, and performing doctors`}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-[#0F4C5C] flex items-center gap-2">
            {editingId != null ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>
              {editingId != null
                ? lang === 'ar'
                  ? `تعديل العرض #${editingId}`
                  : `Edit Service #${editingId}`
                : lang === 'ar'
                  ? 'إضافة عرض / خدمة جديدة'
                  : 'Add New Service'}
            </span>
          </h2>
          {editingId != null && (
            <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800">
              <X className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إلغاء التعديل' : 'Cancel Edit'}</span>
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lang === 'ar' ? 'اسم الخدمة (مثلاً: جلسة هيدرافيشل) *' : 'Service Title *'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="DERMATOLOGY">{lang === 'ar' ? 'جلدية وبشرة' : 'Dermatology & Skin'}</option>
            <option value="COSMETICS">{lang === 'ar' ? 'تجميل وعناية' : 'Aesthetics & Cosmetics'}</option>
            <option value="LASER">{lang === 'ar' ? 'ليزر وإزالة شعر' : 'Laser & Hair Removal'}</option>
            <option value="DENTAL">{lang === 'ar' ? 'أسنان وتجميل' : 'Dental & Cosmetic'}</option>
            <option value="PLASTIC_SURGERY">{lang === 'ar' ? 'جراحة تجميل' : 'Plastic Surgery'}</option>
            <option value="HAIR_TRANSPLANT">{lang === 'ar' ? 'زراعة وعلاج الشعر' : 'Hair Transplant'}</option>
            <option value="NUTRITION">{lang === 'ar' ? 'تغذية وعلاج السمنة' : 'Nutrition & Slimming'}</option>
            <option value="OPHTHALMOLOGY">{lang === 'ar' ? 'عيون وليزك' : 'Ophthalmology & LASIK'}</option>
            <option value="OBGYN">{lang === 'ar' ? 'نساء وتوليد' : 'OB/GYN'}</option>
            <option value="ORTHOPEDICS">{lang === 'ar' ? 'عظام وعلاج طبيعي' : 'Orthopedics & Physio'}</option>
            <option value="ENT">{lang === 'ar' ? 'أنف وأذن وحنجرة' : 'ENT'}</option>
            <option value="MULTI_SPECIALTY">{lang === 'ar' ? 'مركز متعدد التخصصات' : 'Multi-Specialty Center'}</option>
          </select>
          <input type="number" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder={lang === 'ar' ? `السعر الأصلي (${cur} — اختياري)` : `Original Price (${cur})`} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" required min="1" value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} placeholder={lang === 'ar' ? `سعر العرض (${cur}) *` : `Offer Price (${cur}) *`} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" step="0.5" min={minCommission} max="80" required value={bloggerCommissionPercent} onChange={(e) => setBloggerCommissionPercent(e.target.value)} placeholder={lang === 'ar' ? `نسبة البلوجر % (لا تقل عن ${minCommission})` : `Blogger Commission % (min ${minCommission})`} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" min="1" value={maxDailyBookings} onChange={(e) => setMaxDailyBookings(e.target.value)} placeholder={lang === 'ar' ? 'أقصى حجوزات يومية' : 'Max Daily Bookings'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {lang === 'ar' ? 'مدة الانتظار المتوقعة في العيادة (بالدقائق)' : 'Expected Waiting Time (Minutes)'}
            </label>
            <input type="number" min="0" max="240" value={waitingTimeMinutes} onChange={(e) => setWaitingTimeMinutes(e.target.value)} placeholder="15" className="w-full sm:w-56 px-3.5 py-2 rounded-xl border border-slate-300" />
          </div>

          {/* Transparent Live Commission Breakdown & Blogger Motivation Tip */}
          <div className="sm:col-span-2 lg:col-span-3 p-4 rounded-2xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/20 space-y-2">
            <p className="text-xs font-extrabold text-[#0F4C5C]">
              {lang === 'ar'
                ? `تفصيل العمولة الشفاف: عمولة المنصة ثابتة ${platformFeePercent}% + عمولة البلوجر (الحد الأدنى ${minCommission}%)`
                : `Transparent Commission Breakdown: Platform fee ${platformFeePercent}% + Blogger commission (min ${minCommission}%)`}
            </p>
            <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {lang === 'ar'
                ? `💡 نصيحة لزيادة حجوزاتك: أقل عمولة للبلوجر هي ${minCommission}%، وكل ما تزوّد النسبة أكتر هيكون فيه دافع قوي لعدد أكبر من البلوجرز إنهم يعملوا محتوى ويشيّروا عرضك ويجيبولك مرضى أكتر!`
                : `💡 Growth Tip: Minimum blogger commission is ${minCommission}%. Offering a higher % motivates more creators to promote and share your offer!`}
            </p>
            {Number(offerPrice) > 0 && Number(bloggerCommissionPercent) > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs">
                <div className="p-2 rounded-xl bg-white border border-slate-200">
                  <p className="text-[10px] text-slate-500 font-bold">{lang === 'ar' ? `عمولة المنصة (${platformFeePercent}%)` : `Platform (${platformFeePercent}%)`}</p>
                  <p className="font-black text-[#0F4C5C]">{((Number(offerPrice) * platformFeePercent) / 100).toFixed(0)} {cur}</p>
                </div>
                <div className="p-2 rounded-xl bg-white border border-slate-200">
                  <p className="text-[10px] text-slate-500 font-bold">{lang === 'ar' ? `عمولة البلوجر (${bloggerCommissionPercent}%)` : `Blogger (${bloggerCommissionPercent}%)`}</p>
                  <p className="font-black text-amber-700">{((Number(offerPrice) * Number(bloggerCommissionPercent)) / 100).toFixed(0)} {cur}</p>
                </div>
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
                  <p className="text-[10px] text-emerald-700 font-bold">{lang === 'ar' ? 'صافي العيادة' : 'Clinic Net'}</p>
                  <p className="font-black text-emerald-800">
                    {(Number(offerPrice) - (Number(offerPrice) * (platformFeePercent + Number(bloggerCommissionPercent))) / 100).toFixed(0)} {cur}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Booking Slots Builder */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4" />
              <span>{lang === 'ar' ? 'المواعيد المتاحة للحجز (Slots)' : 'Available Booking Slots'}</span>
            </label>
            <button type="button" onClick={addSlot} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline">
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة ميعاد' : 'Add Slot'}</span>
            </button>
          </div>
          <div className="space-y-2">
            {slots.map((sl, idx) => (
              <div key={idx} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/70">
                <select value={sl.day} onChange={(e) => updateSlot(idx, { day: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold">
                  {WEEK_DAYS.map((d) => (
                    <option key={d} value={d}>{tDay(d, lang)}</option>
                  ))}
                </select>
                <input type="time" value={sl.from} onChange={(e) => updateSlot(idx, { from: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs" />
                <input type="time" value={sl.to} onChange={(e) => updateSlot(idx, { to: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs" />
                <select value={sl.slotMinutes} onChange={(e) => updateSlot(idx, { slotMinutes: Number(e.target.value) })} className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs">
                  {[15, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>{lang === 'ar' ? `كل ${m} دقيقة` : `Every ${m} min`}</option>
                  ))}
                </select>
                <button type="button" onClick={() => removeSlot(idx)} className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 justify-self-end">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Performing Doctors — Select strictly from verified Clinic Profile roster */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4" />
              <span>{lang === 'ar' ? 'الأطباء القائمون بالكشف في هذه الخدمة (من أطباء العيادة المعتمدين)' : 'Performing Doctors (From Verified Clinic Roster)'}</span>
            </label>
            <Link
              to="/doctor/profile"
              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة دكتور جديد في ملف العيادة (بصورة البطاقة)' : 'Add New Doctor in Clinic Profile (ID Required)'}</span>
            </Link>
          </div>

          {clinicRoster.length === 0 ? (
            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
              <span>
                {lang === 'ar'
                  ? 'لا يوجد أطباء مضافون في ملف العيادة بعد. أضف الأطباء مع صورة البطاقة الشخصية من ملف العيادة لتتمكن من اختيارهم هنا.'
                  : 'No doctors registered in your Clinic Profile yet. Add doctors (with National ID card) in Clinic Profile to select them here.'}
              </span>
              <Link
                to="/doctor/profile"
                className="px-3 py-1.5 rounded-lg bg-[#0F4C5C] text-white font-bold text-[11px] shrink-0"
              >
                {lang === 'ar' ? 'الذهاب لملف العيادة' : 'Go to Clinic Profile'}
              </Link>
            </div>
          ) : (
            <div className="relative space-y-2.5">
              <button
                type="button"
                onClick={() => setDoctorDropdownOpen((o) => !o)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-[#0F4C5C] flex items-center justify-between text-xs font-bold text-slate-700"
              >
                <span>
                  {doctors.length > 0
                    ? lang === 'ar'
                      ? `تم اختيار ${doctors.length} طبيب للخدمة — اضغط لتعديل الاختيار`
                      : `${doctors.length} doctor(s) selected — click to edit`
                    : lang === 'ar'
                      ? 'اختر الدكتور / الأطباء القائمين بالكشف من قائمة العيادة...'
                      : 'Select performing doctor(s) from clinic roster...'}
                </span>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${doctorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {doctorDropdownOpen && (
                <div className="rounded-xl border border-slate-200 bg-white shadow-lg divide-y divide-slate-100 max-h-64 overflow-y-auto">
                  {clinicRoster.map((doc, idx) => {
                    const selected = isDoctorSelected(doc);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleRosterDoctor(doc)}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-start transition-colors ${
                          selected ? 'bg-[#EAF4F6]/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {doc.photoUrl ? (
                            <img
                              src={resolveMediaUrl(doc.photoUrl)}
                              alt={doc.name}
                              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                              <Stethoscope className="w-4 h-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate">{doc.name}</p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              {doc.title && <span className="text-[11px] text-slate-500">{doc.title}</span>}
                              {doc.specialty && (
                                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#0F4C5C] text-[10px] font-extrabold">
                                  {tSpecialty(doc.specialty, lang)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${
                            selected ? 'bg-[#0F4C5C] border-[#0F4C5C] text-white' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {doctors.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {doctors.map((doc, idx) => (
                    <div
                      key={idx}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#EAF4F6] border border-[#0F4C5C]/20 text-xs"
                    >
                      {doc.photoUrl ? (
                        <img
                          src={resolveMediaUrl(doc.photoUrl)}
                          alt={doc.name}
                          className="w-7 h-7 rounded-full object-cover border border-white shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-white text-[#0F4C5C] flex items-center justify-center shrink-0">
                          <Stethoscope className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div>
                        <p className="font-extrabold text-[#0F4C5C] leading-tight">{doc.name}</p>
                        <p className="text-[10px] text-slate-600 leading-tight">
                          {[doc.title, doc.specialty ? tSpecialty(doc.specialty, lang) : ''].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeDoctor(idx)}
                        className="p-1 rounded-lg text-rose-600 hover:bg-rose-100"
                        aria-label={lang === 'ar' ? 'إزالة الطبيب' : 'Remove doctor'}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Service Portfolio Gallery (Past Work / Before & After) */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
              <Images className="w-4 h-4" />
              <span>{lang === 'ar' ? 'بورتفوليو الخدمة (صور شغل سابق / قبل وبعد لبناء ثقة المريض)' : 'Service Portfolio (Past Work / Before & After Photos)'}</span>
            </label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF4F6] hover:bg-[#D8ECEF] text-[#0F4C5C] text-xs font-extrabold cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{uploadingPortfolio ? (lang === 'ar' ? 'جاري الرفع...' : 'Uploading...') : (lang === 'ar' ? 'إضافة صورة للبورتفوليو' : 'Add Portfolio Photo')}</span>
              <input type="file" accept="image/*" className="hidden" disabled={uploadingPortfolio} onChange={(e) => void uploadPortfolioPhoto(e.target.files?.[0])} />
            </label>
          </div>
          {portfolio.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {portfolio.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                  <div className="relative h-28 bg-slate-200">
                    <img src={resolveMediaUrl(item.imageUrl)} alt={item.caption || 'Portfolio'} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removePortfolioItem(idx)}
                      className="absolute top-1.5 end-1.5 p-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    value={item.caption ?? ''}
                    onChange={(e) => updatePortfolioCaption(idx, e.target.value)}
                    placeholder={lang === 'ar' ? 'وصف الصورة (اختياري)' : 'Caption (optional)'}
                    className="px-2.5 py-1.5 text-[11px] bg-white border-t border-slate-200"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder={lang === 'ar' ? 'وصف العرض والتفاصيل...' : 'Service description...'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200 cursor-pointer">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="w-4 h-4 accent-[#F59E0B] rounded"
          />
          <Star className={`w-4 h-4 ${featured ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-amber-600'}`} />
          <span className="text-xs font-extrabold text-amber-950">
            {lang === 'ar'
              ? 'تمييز هذه الخدمة لتظهر في قسم «العروض المميزة» في الموقع الرئيسي وسوق البلوجرز'
              : 'Mark as Featured Offer (highlighted in Public Website & Blogger Marketplace)'}
          </span>
        </label>
        {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
        {msg && <p className="text-xs font-bold text-emerald-700">{msg}</p>}
        <LoadingButton
          type="submit"
          loading={submitting}
          loadingText={
            editingId != null
              ? lang === 'ar'
                ? 'جاري الحفظ...'
                : 'Saving...'
              : lang === 'ar'
                ? 'جاري الإرسال...'
                : 'Submitting...'
          }
          className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold"
        >
          {editingId != null
            ? lang === 'ar'
              ? 'حفظ التعديلات'
              : 'Save Changes'
            : lang === 'ar'
              ? 'نشر الخدمة فوراً'
              : 'Publish Service Now'}
        </LoadingButton>
      </form>

      {loading ? (
        <SkeletonList rows={3} withAction />
      ) : (
        <div className="space-y-3 rf-fade-in">
          <div className="grid gap-3">
            {paginated.slice.map((s) => {
            const sSlots = parseSlots(s.availableSlots);
            const sDocs = parseDoctors(s.performingDoctors);
            return (
              <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                    {s.featured && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-extrabold">
                        <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                        {lang === 'ar' ? 'عرض مميز' : 'Featured'}
                      </span>
                    )}
                    <StatusBadge status={s.approvalStatus} />
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {s.offerPrice} {cur} • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger:'} <strong>{s.bloggerCommissionPercent}%</strong>
                    {s.maxDailyBookings ? ` • ${lang === 'ar' ? 'الحد اليومي:' : 'Max/day:'} ${s.maxDailyBookings}` : ''}
                    {s.waitingTimeMinutes != null ? ` • ${lang === 'ar' ? 'مدة الانتظار:' : 'Wait:'} ${s.waitingTimeMinutes} ${lang === 'ar' ? 'دقيقة' : 'min'}` : ''}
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
                <div className="flex flex-wrap gap-2">
                  <LoadingButton
                    type="button"
                    loading={featuringId === s.id}
                    onClick={() => void toggleFeatured(s)}
                    className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold border ${
                      s.featured
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300'
                        : 'bg-white hover:bg-amber-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${s.featured ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-amber-500'}`} />
                    <span>{s.featured ? (lang === 'ar' ? 'إلغاء التمييز' : 'Unfeature') : (lang === 'ar' ? 'تمييز العرض' : 'Feature')}</span>
                  </LoadingButton>
                  <button type="button" onClick={() => startEdit(s)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold">
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                  </button>
                  <LoadingButton
                    loading={togglingId === s.id}
                    loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                    onClick={() => toggleStatus(s)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
                  >
                    {s.status === 'ACTIVE' ? (lang === 'ar' ? 'إيقاف مؤقت' : 'Pause') : (lang === 'ar' ? 'تفعيل' : 'Activate')}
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

      <SupportBanner
        compact
        titleAr="تحتاج مساعدة في إضافة عرض أو تفعيل خدمة؟"
        titleEn="Need help adding or activating a service?"
        whatsappMessage="مرحباً دعم ريفيرا، أحتاج مساعدة بخصوص العروض والخدمات في حساب العيادة."
      />
    </div>
  );
}
