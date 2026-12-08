import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, ExternalLink, ImagePlus, MapPin, Phone, Plus, Trash2, Users } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Skeleton, SkeletonGroup } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { parseDoctors, tCurrency, tSpecialty } from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, Clinic } from '../../../services/api/types';

export function DoctorClinicProfilePage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [phone, setPhone] = useState('');
  const [extraPhones, setExtraPhones] = useState<string[]>([]);
  const [acceptingBookings, setAcceptingBookings] = useState(true);
  const [isMultiDoctor, setIsMultiDoctor] = useState(false);
  const [clinicDoctors, setClinicDoctors] = useState<{ name: string; title: string }[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get<ApiResponse<Clinic>>('/api/v1/doctor/clinic')
      .then((r) => {
        if (cancelled) return;
        const c = r.data.data;
        setClinic(c);
        setName(c.name);
        setAddress(c.address ?? '');
        setLocationUrl(c.locationUrl ?? '');
        setImageUrl(c.imageUrl ?? '');
        setPhone(c.phone ?? '');
        setExtraPhones(
          c.additionalPhones
            ? c.additionalPhones
                .split(',')
                .map((p) => p.trim())
                .filter(Boolean)
            : []
        );
        setAcceptingBookings(c.acceptingBookings);
        const parsedDocs = parseDoctors(c.clinicDoctorsJson);
        setIsMultiDoctor(Boolean(c.multiDoctor) || parsedDocs.length > 0);
        setClinicDoctors(parsedDocs.length > 0 ? parsedDocs.map((d) => ({ name: d.name, title: d.title ?? '' })) : [{ name: '', title: '' }]);
      })
      .catch((err) => {
        if (!cancelled) setMsg({ type: 'err', text: extractErrorMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    setMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      setImageUrl(res.data.data.url);
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم رفع صورة العيادة بنجاح — اضغط حفظ التغييرات لتأكيدها' : 'Clinic photo uploaded — click Save Changes to apply',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const addPhoneRow = () => setExtraPhones((prev) => [...prev, '']);
  const updatePhoneRow = (idx: number, val: string) =>
    setExtraPhones((prev) => prev.map((p, i) => (i === idx ? val : p)));
  const removePhoneRow = (idx: number) => setExtraPhones((prev) => prev.filter((_, i) => i !== idx));

  const addDoctorRow = () => setClinicDoctors((prev) => [...prev, { name: '', title: '' }]);
  const updateDoctorRow = (idx: number, patch: { name?: string; title?: string }) =>
    setClinicDoctors((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  const removeDoctorRow = (idx: number) => setClinicDoctors((prev) => prev.filter((_, i) => i !== idx));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploadingPhoto) return;
    setMsg(null);
    if (!imageUrl.trim()) {
      setMsg({
        type: 'err',
        text: lang === 'ar' ? 'صورة العيادة مطلوبة — يرجى رفع صورة قبل الحفظ' : 'Clinic photo is required — please upload a photo before saving',
      });
      return;
    }
    setSaving(true);
    try {
      const cleanedExtra = extraPhones.map((p) => p.trim()).filter(Boolean).join(',');
      const cleanedDoctors = clinicDoctors
        .map((d) => ({ name: d.name.trim(), title: d.title.trim() }))
        .filter((d) => d.name.length > 0);
      const res = await api.patch<ApiResponse<Clinic>>('/api/v1/doctor/clinic', {
        name,
        address,
        locationUrl,
        imageUrl,
        phone,
        additionalPhones: cleanedExtra,
        acceptingBookings,
        isMultiDoctor: isMultiDoctor && cleanedDoctors.length > 0,
        clinicDoctorsJson: isMultiDoctor && cleanedDoctors.length > 0 ? JSON.stringify(cleanedDoctors) : '',
      });
      setClinic(res.data.data);
      setMsg({ type: 'ok', text: lang === 'ar' ? 'تم حفظ بيانات العيادة بنجاح' : 'Clinic profile updated!' });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'ملف العيادة والإعدادات' : 'Clinic Profile & Settings'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar'
            ? 'حدّث بيانات العيادة، صورة العيادة، رابط الموقع على الخريطة، وأرقام التواصل'
            : 'Update your clinic details, photo, map location, and contact phone numbers'}
        </p>
      </div>

      {loading ? (
        <SkeletonGroup className="space-y-6" label={lang === 'ar' ? 'جاري تحميل ملف العيادة...' : 'Loading clinic profile...'}>
          <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Skeleton className="w-14 h-14 rounded-xl shrink-0" />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3 w-52" />
              </div>
            </div>
            <Skeleton className="h-4 w-44" />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 max-w-2xl">
            <div className="space-y-2">
              <Skeleton className="h-3 w-36" />
              <div className="flex items-center gap-4">
                <Skeleton className="w-28 h-20 rounded-xl shrink-0" />
                <Skeleton className="h-10 w-44 rounded-xl" />
              </div>
            </div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-11 w-full rounded-xl" />
              </div>
            ))}
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-11 w-36 rounded-xl" />
          </div>
        </SkeletonGroup>
      ) : (
        <>
          {clinic && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4 rf-fade-in">
              <div className="flex items-center gap-3">
                {imageUrl ? (
                  <img src={imageUrl} alt={clinic.name} className="w-14 h-14 rounded-xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
                    <Building2 className="w-6 h-6" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-extrabold text-slate-900">{clinic.name}</h2>
                    <StatusBadge status={clinic.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {tSpecialty(clinic.specialty, lang)} • {clinic.city}
                    {clinic.licenseNumber ? ` • ${lang === 'ar' ? 'ترخيص:' : 'License:'} ${clinic.licenseNumber}` : ''}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-600">
                <span>{lang === 'ar' ? 'الحد الائتماني:' : 'Credit Limit:'} <strong>{clinic.creditLimit} {cur}</strong></span>
                {' • '}
                <span>{lang === 'ar' ? 'المخالفات:' : 'Strikes:'} <strong>{clinic.strikesCount}</strong></span>
              </div>
            </div>
          )}

          <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5 max-w-2xl rf-fade-in">
            {/* Required Clinic Photo Upload */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'صورة العيادة (مطلوبة) *' : 'Clinic Photo (Required) *'}
              </label>
              <div className="flex flex-wrap items-center gap-4">
                {imageUrl ? (
                  <img src={imageUrl} alt="Clinic" className="w-28 h-20 rounded-xl object-cover border border-slate-200 shadow-xs" />
                ) : (
                  <div className="w-28 h-20 rounded-xl bg-rose-50 border border-dashed border-rose-300 flex items-center justify-center text-rose-500 text-xs font-bold text-center px-2">
                    {lang === 'ar' ? 'لم تُرفع صورة' : 'No photo'}
                  </div>
                )}
                <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F4C5C]/40 bg-[#EAF4F6]/50 hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] ${uploadingPhoto ? 'opacity-70 pointer-events-none cursor-wait' : 'cursor-pointer'}`}>
                  {uploadingPhoto ? <Spinner className="w-4 h-4" /> : <ImagePlus className="w-4 h-4" />}
                  <span>
                    {uploadingPhoto
                      ? lang === 'ar'
                        ? 'جاري الرفع...'
                        : 'Uploading...'
                      : imageUrl
                        ? lang === 'ar'
                          ? 'تغيير صورة العيادة'
                          : 'Change Clinic Photo'
                        : lang === 'ar'
                          ? 'رفع صورة العيادة (JPG / PNG / WebP)'
                          : 'Upload Clinic Photo (JPG / PNG / WebP)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingPhoto}
                    className="hidden"
                    onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'اسم العيادة *' : 'Clinic Name *'}
              </label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'العنوان بالتفصيل' : 'Full Address'}
              </label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
            </div>

            {/* Location Map URL */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {lang === 'ar' ? 'رابط موقع العيادة على الخريطة (خرائط جوجل)' : 'Clinic Location URL (Google Maps)'}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="url"
                    value={locationUrl}
                    onChange={(e) => setLocationUrl(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    dir="ltr"
                    className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
                {locationUrl && (
                  <a
                    href={locationUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'معاينة' : 'Open Map'}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Primary + Multiple Additional Phone Numbers */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'رقم الموبايل الأساسي / واتساب *' : 'Primary Phone / WhatsApp *'}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    dir="ltr"
                    className="w-full ps-9 pe-3.5 py-2.5 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'أرقام موبايل إضافية للعيادة (اختياري)' : 'Additional Clinic Phone Numbers (optional)'}
                  </label>
                  <button
                    type="button"
                    onClick={addPhoneRow}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إضافة رقم آخر' : 'Add Phone'}</span>
                  </button>
                </div>
                {extraPhones.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="tel"
                      value={p}
                      onChange={(e) => updatePhoneRow(idx, e.target.value)}
                      placeholder="01xxxxxxxxx"
                      dir="ltr"
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoneRow(idx)}
                      className="p-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100"
                      aria-label={lang === 'ar' ? 'حذف الرقم' : 'Remove phone'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Multi-Doctor Clinic Roster (managed inside Doctor Dashboard after approval) */}
            <div className="p-4 rounded-2xl bg-[#EAF4F6]/50 border border-[#0F4C5C]/15 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMultiDoctor}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsMultiDoctor(checked);
                    if (checked && clinicDoctors.length === 0) {
                      setClinicDoctors([{ name: '', title: '' }]);
                    }
                  }}
                  className="w-4 h-4 accent-[#0F4C5C]"
                />
                <Users className="w-4 h-4 text-[#0F4C5C]" />
                <span className="text-xs font-extrabold text-[#0F4C5C]">
                  {lang === 'ar'
                    ? 'إضافة أطباء العيادة / المركز (العيادة تضم أكثر من دكتور)'
                    : 'Clinic / Center Doctors Roster (Multi-Doctor Support)'}
                </span>
              </label>

              {isMultiDoctor && (
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] text-slate-600">
                    {lang === 'ar'
                      ? 'أضف أسماء وتخصصات الأطباء العاملين في العيادة لتظهر للمرضى وفي عروضك:'
                      : 'Add the doctors working at your clinic so patients can see them on your profile and offers:'}
                  </p>
                  {clinicDoctors.map((doc, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={doc.name}
                        onChange={(e) => updateDoctorRow(idx, { name: e.target.value })}
                        placeholder={lang === 'ar' ? 'اسم الطبيب (مثال: د. سلمى طارق)' : 'Doctor name'}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                      <input
                        value={doc.title}
                        onChange={(e) => updateDoctorRow(idx, { title: e.target.value })}
                        placeholder={lang === 'ar' ? 'التخصص / الدرجة' : 'Specialty / Title'}
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                      />
                      {clinicDoctors.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDoctorRow(idx)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 self-end sm:self-center"
                          aria-label={lang === 'ar' ? 'حذف الطبيب' : 'Remove doctor'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addDoctorRow}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إضافة طبيب آخر بالعيادة' : 'Add Another Doctor'}</span>
                  </button>
                </div>
              )}
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptingBookings}
                onChange={(e) => setAcceptingBookings(e.target.checked)}
                className="w-5 h-5 accent-[#0F4C5C]"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {lang === 'ar' ? 'استقبال حجوزات جديدة حالياً' : 'Currently accepting new bookings'}
                </p>
                <p className="text-xs text-slate-500">
                  {lang === 'ar'
                    ? 'يمكنك إيقاف استقبال الحجوزات مؤقتاً في حالة الإجازات أو الضغط'
                    : 'Pause incoming bookings temporarily during holidays or peak load'}
                </p>
              </div>
            </label>

            {msg && (
              <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${msg.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                {msg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{msg.text}</span>
              </div>
            )}

            <LoadingButton
              type="submit"
              loading={saving}
              disabled={uploadingPhoto}
              loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
              className="px-6 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold"
            >
              {lang === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
            </LoadingButton>
          </form>
        </>
      )}

      <SupportBanner
        compact
        whatsappMessage={`مرحباً دعم ريفيرا، أحتاج مساعدة بخصوص بيانات ملف عيادة ${name || clinic?.name || ''}.`}
      />
    </div>
  );
}
