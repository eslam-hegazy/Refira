import { useEffect, useState } from 'react';
import { AlertCircle, Plus, Star } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, ClinicServiceItem } from '../../../services/api/types';

export function DoctorServicesPage() {
  const { lang } = useLanguage();
  const [services, setServices] = useState<ClinicServiceItem[]>([]);
  const [title, setTitle] = useState('');
  const [specialty, setSpecialty] = useState('DERMATOLOGY');
  const [originalPrice, setOriginalPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [bloggerCommissionPercent, setBloggerCommissionPercent] = useState('10');
  const [maxDailyBookings, setMaxDailyBookings] = useState('15');
  const [description, setDescription] = useState('');
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    api.get<ApiResponse<ClinicServiceItem[]>>('/api/v1/doctor/services').then((r) => setServices(r.data.data));
  };

  useEffect(load, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/api/v1/doctor/services', {
        title,
        specialty,
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        offerPrice: Number(offerPrice),
        bloggerCommissionPercent: Number(bloggerCommissionPercent),
        maxDailyBookings: maxDailyBookings ? Number(maxDailyBookings) : undefined,
        description,
        featured,
      });
      setTitle('');
      setOriginalPrice('');
      setOfferPrice('');
      setDescription('');
      setFeatured(false);
      load();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const toggleStatus = async (s: ClinicServiceItem) => {
    const next = s.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    await api.patch(`/api/v1/doctor/services/${s.id}/status`, { status: next });
    load();
  };

  const toggleFeatured = async (s: ClinicServiceItem) => {
    await api.patch(`/api/v1/doctor/services/${s.id}/featured`, { featured: !s.featured });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'إدارة العروض والخدمات' : 'Clinic Services & Offers'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'تحكم في سعر العرض ونسبة ربح البلوجر (الحد الأدنى 10%) وحدد العروض المميزة لتظهر في القسم المميز للبلوجرز والموقع'
            : 'Control pricing, blogger commission % (min 10%), and mark Featured offers for the Blogger Marketplace & Public Website'}
        </p>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F4C5C] flex items-center gap-2">
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إضافة عرض / سيرفس جديد' : 'Add New Service'}</span>
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={lang === 'ar' ? 'اسم السيرفس (مثلاً: جلسة هيدرافيشل)' : 'Service Title'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white">
            <option value="DERMATOLOGY">{lang === 'ar' ? 'جلدية وليزر' : 'Dermatology'}</option>
            <option value="DENTAL">{lang === 'ar' ? 'أسنان وتجميل' : 'Dental'}</option>
            <option value="PLASTIC_SURGERY">{lang === 'ar' ? 'جراحة تجميل' : 'Plastic Surgery'}</option>
            <option value="NUTRITION">{lang === 'ar' ? 'تغذية' : 'Nutrition'}</option>
          </select>
          <input type="number" value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder={lang === 'ar' ? 'السعر الأصلي (اختياري)' : 'Original Price'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" required value={offerPrice} onChange={(e) => setOfferPrice(e.target.value)} placeholder={lang === 'ar' ? 'سعر العرض (جنيه)' : 'Offer Price (EGP)'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" step="0.5" min="1" max="80" required value={bloggerCommissionPercent} onChange={(e) => setBloggerCommissionPercent(e.target.value)} placeholder={lang === 'ar' ? 'نسبة البلوجر % (الحد الأدنى 10)' : 'Blogger Commission % (min 10)'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
          <input type="number" min="1" value={maxDailyBookings} onChange={(e) => setMaxDailyBookings(e.target.value)} placeholder={lang === 'ar' ? 'أقصى حجوزات يومية' : 'Max Daily Bookings'} className="px-3.5 py-2.5 rounded-xl border border-slate-300" />
        </div>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder={lang === 'ar' ? 'وصف العرض والتفاصيل...' : 'Service description...'} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />

        <label className="inline-flex items-center gap-2.5 text-sm font-bold text-[#0F4C5C] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="w-4 h-4 accent-[#F59E0B]"
          />
          <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
          <span>
            {lang === 'ar'
              ? 'تمييز هذا العرض (يظهر في قسم العروض المميزة للبلوجرز وموقع العملاء)'
              : 'Mark as Featured Service (highlighted for Bloggers & Public Website)'}
          </span>
        </label>

        {error && (
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2.5 rounded-xl">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold cursor-pointer">
          {lang === 'ar' ? 'إرسال العرض للموافقة' : 'Submit Service'}
        </button>
      </form>

      <div className="grid gap-3">
        {services.map((s) => (
          <div key={s.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-slate-900">{s.title}</h3>
                  {s.featured && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-extrabold">
                      <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
                      {lang === 'ar' ? 'عرض مميز' : 'Featured'}
                    </span>
                  )}
                  <StatusBadge status={s.approvalStatus} />
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  {s.offerPrice} EGP • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger:'} <strong>{s.bloggerCommissionPercent}%</strong>
                  {s.maxDailyBookings ? ` • Max/day: ${s.maxDailyBookings}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFeatured(s)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    s.featured
                      ? 'bg-[#FEF3C7] text-[#92400E] hover:bg-amber-200'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${s.featured ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`} />
                  <span>{s.featured ? (lang === 'ar' ? 'إلغاء التمييز' : 'Unfeature') : (lang === 'ar' ? 'تمييز العرض' : 'Feature')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleStatus(s)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  {s.status === 'ACTIVE' ? (lang === 'ar' ? 'إيقاف مؤقت' : 'Pause') : (lang === 'ar' ? 'تفعيل' : 'Activate')}
                </button>
              </div>
            </div>
            {s.approvalStatus === 'REJECTED' && s.rejectionReason && (
              <div className="flex items-start gap-2 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>
                  {lang === 'ar' ? 'سبب رفض العرض: ' : 'Rejection reason: '}
                  {s.rejectionReason}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
