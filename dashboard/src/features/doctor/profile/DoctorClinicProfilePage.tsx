import { useEffect, useState } from 'react';
import { AlertCircle, Building2, CheckCircle2, ExternalLink, FileText, ImagePlus, Images, MapPin, Pencil, Phone, Plus, Share2, Sparkles, Trash2, Users, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Skeleton, SkeletonGroup } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { SupportBanner } from '../../../components/common/SupportBanner';
import { TelegramConnectCard } from '../../../components/common/TelegramConnectCard';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { CLINIC_SPECIALTIES, parseDoctors, tCurrency, tSpecialty, type ParsedDoctor } from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type { ApiResponse, Clinic, ClinicPostItem } from '../../../services/api/types';

interface SocialLinkItem {
  platform: string;
  url: string;
}

function parseSocialLinks(raw?: string): SocialLinkItem[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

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
  const [clinicDoctors, setClinicDoctors] = useState<ParsedDoctor[]>([]);
  const [uploadingDoctorId, setUploadingDoctorId] = useState<{ idx: number; side: 'front' | 'back' } | null>(null);
  const [doctorIdPreviews, setDoctorIdPreviews] = useState<Record<string, string>>({});
  const [uploadingDoctorPhotoIdx, setUploadingDoctorPhotoIdx] = useState<number | null>(null);
  const [uploadingDoctorCvIdx, setUploadingDoctorCvIdx] = useState<number | null>(null);
  const [doctorEntryModes, setDoctorEntryModes] = useState<Record<number, 'cv' | 'manual'>>({});
  const [doctorMissingAfterCv, setDoctorMissingAfterCv] = useState<Record<number, string[]>>({});
  const [editingPostId, setEditingPostId] = useState<number | null>(null);
  const [localClinicPreview, setLocalClinicPreview] = useState<string>('');
  const [socialLinks, setSocialLinks] = useState<SocialLinkItem[]>([{ platform: 'INSTAGRAM', url: '' }]);
  const [posts, setPosts] = useState<ClinicPostItem[]>([]);
  const [postTitle, setPostTitle] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postBeforeUrl, setPostBeforeUrl] = useState('');
  const [postAfterUrl, setPostAfterUrl] = useState('');
  const [uploadingPostImg, setUploadingPostImg] = useState<'before' | 'after' | null>(null);
  const [publishingPost, setPublishingPost] = useState(false);
  const [postMsg, setPostMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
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
        setClinicDoctors(
          parsedDocs.length > 0
            ? parsedDocs.map((d) => ({ name: d.name, title: d.title ?? '', photoUrl: d.photoUrl ?? '', idCardUrl: d.idCardUrl ?? '' }))
            : [{ name: '', title: '', photoUrl: '', idCardUrl: '' }]
        );
        const parsedSocials = parseSocialLinks(c.socialLinksJson);
        setSocialLinks(parsedSocials.length > 0 ? parsedSocials : [{ platform: 'INSTAGRAM', url: '' }]);
      })
      .catch((err) => {
        if (!cancelled) setMsg({ type: 'err', text: extractErrorMessage(err) });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    api
      .get<ApiResponse<ClinicPostItem[]>>('/api/v1/doctor/clinic/posts')
      .then((r) => {
        if (!cancelled) setPosts(r.data.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setLocalClinicPreview(URL.createObjectURL(file));
    setUploadingPhoto(true);
    setMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      setImageUrl(res.data.data.url);
      setLocalClinicPreview('');
      setMsg({
        type: 'ok',
        text: lang === 'ar' ? 'تم رفع صورة العيادة بنجاح — اضغط حفظ التغييرات لتأكيدها' : 'Clinic photo uploaded — click Save Changes to apply',
      });
    } catch (err) {
      setLocalClinicPreview('');
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const addPhoneRow = () => setExtraPhones((prev) => [...prev, '']);
  const updatePhoneRow = (idx: number, val: string) =>
    setExtraPhones((prev) => prev.map((p, i) => (i === idx ? val : p)));
  const removePhoneRow = (idx: number) => setExtraPhones((prev) => prev.filter((_, i) => i !== idx));

  const addDoctorRow = () =>
    setClinicDoctors((prev) => [
      ...prev,
      {
        id: `doc-${Date.now().toString(36)}`,
        name: '',
        title: '',
        specialty: clinic?.specialty || 'DERMATOLOGY',
        photoUrl: '',
        idCardUrl: '',
        idCardBackUrl: '',
        bio: '',
        experienceYears: undefined,
        qualifications: [],
        experienceHighlights: [],
        cvUrl: '',
      },
    ]);
  const updateDoctorRow = (idx: number, patch: Partial<ParsedDoctor>) =>
    setClinicDoctors((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  const removeDoctorRow = (idx: number) => setClinicDoctors((prev) => prev.filter((_, i) => i !== idx));

  const uploadDoctorPhoto = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setUploadingDoctorPhotoIdx(idx);
    setMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      updateDoctorRow(idx, { photoUrl: res.data.data.url });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingDoctorPhotoIdx(null);
    }
  };

  const uploadDoctorCv = async (idx: number, file: File | undefined) => {
    if (!file) return;
    setUploadingDoctorCvIdx(idx);
    setMsg(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.post<
        ApiResponse<{
          cvUrl: string;
          extractionSource: string;
          extracted: {
            name?: string;
            title?: string;
            specialty?: string;
            bio?: string;
            experienceYears?: number | null;
            qualifications?: string[];
            experienceHighlights?: string[];
          };
        }>
      >('/api/v1/doctor/clinic/parse-doctor-cv', form);

      const { cvUrl, extracted } = res.data.data;
      const current = clinicDoctors[idx];
      const mergedName = current?.name?.trim() ? current.name : extracted?.name || '';
      const mergedTitle = current?.title?.trim() ? current.title : extracted?.title || '';
      const mergedBio = extracted?.bio || current?.bio || '';
      const mergedYears = extracted?.experienceYears ?? current?.experienceYears;
      const mergedQuals =
        extracted?.qualifications && extracted.qualifications.length > 0
          ? extracted.qualifications
          : current?.qualifications ?? [];
      const mergedHighlights =
        extracted?.experienceHighlights && extracted.experienceHighlights.length > 0
          ? extracted.experienceHighlights
          : current?.experienceHighlights ?? [];

      setClinicDoctors((prev) =>
        prev.map((d, i) => {
          if (i !== idx) return d;
          return {
            ...d,
            cvUrl,
            name: mergedName,
            title: mergedTitle,
            specialty: extracted?.specialty || d.specialty || clinic?.specialty || 'DERMATOLOGY',
            bio: mergedBio,
            experienceYears: mergedYears,
            qualifications: mergedQuals,
            experienceHighlights: mergedHighlights,
          };
        })
      );

      // Compute missing fields so the clinic owner sees exactly what to fill/review
      const missing: string[] = [];
      if (!mergedName.trim()) missing.push(lang === 'ar' ? 'اسم الدكتور' : 'Doctor Name');
      if (!mergedTitle.trim()) missing.push(lang === 'ar' ? 'اللقب الطبي' : 'Medical Title');
      if (!mergedYears) missing.push(lang === 'ar' ? 'سنوات الخبرة' : 'Years of Experience');
      if (!mergedBio.trim()) missing.push(lang === 'ar' ? 'النبذة التعريفية' : 'Short Bio');
      if (mergedQuals.filter((q) => q.trim()).length === 0) missing.push(lang === 'ar' ? 'المؤهلات العلمية' : 'Qualifications');
      if (mergedHighlights.filter((h) => h.trim()).length === 0) missing.push(lang === 'ar' ? 'الخبرات السابقة' : 'Experience Highlights');
      if (!current?.photoUrl) missing.push(lang === 'ar' ? 'الصورة الشخصية للدكتور' : 'Doctor Photo');
      if (!current?.idCardUrl) missing.push(lang === 'ar' ? 'وش البطاقة الشخصية (مطلوب)' : 'ID Card Front (Required)');
      if (!current?.idCardBackUrl) missing.push(lang === 'ar' ? 'ضهر البطاقة الشخصية (مطلوب)' : 'ID Card Back (Required)');
      setDoctorMissingAfterCv((prev) => ({ ...prev, [idx]: missing }));

      setMsg({
        type: 'ok',
        text:
          lang === 'ar'
            ? 'تم رفع الـ CV وتجهيز بروفايل الدكتور التعريفي ✓ — راجع الحقول المحددة باللون البرتقالي أدناه لاستكمال أي بيانات ناقصة ثم اضغط حفظ.'
            : 'CV uploaded & parsed ✓ — review any highlighted missing fields below and click Save.',
      });
    } catch (err) {
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingDoctorCvIdx(null);
    }
  };

  const uploadDoctorIdCard = async (idx: number, side: 'front' | 'back', file: File | undefined) => {
    if (!file) return;
    const previewKey = `${idx}-${side}`;
    if (file.type.startsWith('image/')) {
      setDoctorIdPreviews((prev) => ({ ...prev, [previewKey]: URL.createObjectURL(file) }));
    }
    setUploadingDoctorId({ idx, side });
    setMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/verification-docs', form);
      if (side === 'front') updateDoctorRow(idx, { idCardUrl: res.data.data.url });
      else updateDoctorRow(idx, { idCardBackUrl: res.data.data.url });
    } catch (err) {
      setDoctorIdPreviews((prev) => {
        const next = { ...prev };
        delete next[previewKey];
        return next;
      });
      setMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingDoctorId(null);
    }
  };

  const addSocialRow = () => setSocialLinks((prev) => [...prev, { platform: 'FACEBOOK', url: '' }]);
  const updateSocialRow = (idx: number, patch: Partial<SocialLinkItem>) =>
    setSocialLinks((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const removeSocialRow = (idx: number) => setSocialLinks((prev) => prev.filter((_, i) => i !== idx));

  const uploadPostImage = async (which: 'before' | 'after', file: File | undefined) => {
    if (!file) return;
    setUploadingPostImg(which);
    setPostMsg(null);
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      if (which === 'before') setPostBeforeUrl(res.data.data.url);
      else setPostAfterUrl(res.data.data.url);
    } catch (err) {
      setPostMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setUploadingPostImg(null);
    }
  };

  const startEditPost = (p: ClinicPostItem) => {
    setEditingPostId(p.id);
    setPostTitle(p.title);
    setPostDesc(p.description ?? '');
    setPostBeforeUrl(p.beforeImageUrl ?? '');
    setPostAfterUrl(p.afterImageUrl);
    setPostMsg(null);
  };

  const cancelEditPost = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostDesc('');
    setPostBeforeUrl('');
    setPostAfterUrl('');
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishingPost || !postTitle.trim() || !postAfterUrl.trim()) return;
    setPublishingPost(true);
    setPostMsg(null);
    try {
      const payload = {
        title: postTitle.trim(),
        description: postDesc.trim() || undefined,
        specialty: clinic?.specialty,
        beforeImageUrl: postBeforeUrl.trim() || undefined,
        afterImageUrl: postAfterUrl.trim(),
      };
      if (editingPostId != null) {
        const res = await api.put<ApiResponse<ClinicPostItem>>(`/api/v1/doctor/clinic/posts/${editingPostId}`, payload);
        setPosts((prev) => prev.map((p) => (p.id === editingPostId ? res.data.data : p)));
        cancelEditPost();
        setPostMsg({ type: 'ok', text: lang === 'ar' ? 'تم تعديل الحالة في معرض العيادة بنجاح ✓' : 'Post updated ✓' });
      } else {
        const res = await api.post<ApiResponse<ClinicPostItem>>('/api/v1/doctor/clinic/posts', payload);
        setPosts((prev) => [res.data.data, ...prev]);
        cancelEditPost();
        setPostMsg({ type: 'ok', text: lang === 'ar' ? 'تم نشر الحالة في معرض العيادة بنجاح ✓' : 'Before/After post published ✓' });
      }
    } catch (err) {
      setPostMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setPublishingPost(false);
    }
  };

  const handleDeletePost = async (postId: number) => {
    try {
      await api.delete(`/api/v1/doctor/clinic/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setPostMsg({ type: 'err', text: extractErrorMessage(err) });
    }
  };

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
        .map((d, idx) => ({
          id: (d.id ?? '').trim() || `doc-${idx + 1}`,
          name: d.name.trim(),
          title: d.title.trim(),
          specialty: (d.specialty ?? '').trim() || clinic?.specialty || 'DERMATOLOGY',
          photoUrl: (d.photoUrl ?? '').trim() || undefined,
          idCardUrl: (d.idCardUrl ?? '').trim(),
          idCardBackUrl: (d.idCardBackUrl ?? '').trim(),
          bio: (d.bio ?? '').trim() || undefined,
          experienceYears: d.experienceYears != null && !Number.isNaN(Number(d.experienceYears)) ? Number(d.experienceYears) : undefined,
          qualifications: (d.qualifications ?? []).map((x) => x.trim()).filter(Boolean),
          experienceHighlights: (d.experienceHighlights ?? []).map((x) => x.trim()).filter(Boolean),
          cvUrl: (d.cvUrl ?? '').trim() || undefined,
        }))
        .filter((d) => d.name.length > 0);
      if (isMultiDoctor && cleanedDoctors.some((d) => !d.idCardUrl || !d.idCardBackUrl)) {
        setSaving(false);
        setMsg({
          type: 'err',
          text:
            lang === 'ar'
              ? 'يجب رفع صورة البطاقة الشخصية (وش وضهر) لكل دكتور يتم إضافته في العيادة قبل الحفظ'
              : 'National ID card photos (front & back) are required for every additional doctor before saving',
        });
        return;
      }
      const cleanedSocials = socialLinks
        .map((s) => ({ platform: s.platform, url: s.url.trim() }))
        .filter((s) => s.url.length > 0);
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
        socialLinksJson: cleanedSocials.length > 0 ? JSON.stringify(cleanedSocials) : '',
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

      <TelegramConnectCard
        subtitleAr="اربط تليجرام العيادة لتصلك إشعارات فورية ومجانية عند كل حجز مريض جديد أو اعتماد تسوية."
        subtitleEn="Link your clinic's Telegram to receive free instant alerts for every new booking or settlement."
      />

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
                  <img src={resolveMediaUrl(imageUrl)} alt={clinic.name} className="w-14 h-14 rounded-xl object-cover border border-slate-200" />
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
                {(localClinicPreview || imageUrl) ? (
                  <img src={localClinicPreview || resolveMediaUrl(imageUrl)} alt="Clinic" className="w-28 h-20 rounded-xl object-cover border border-slate-200 shadow-xs" />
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
                      ? 'أضف أسماء وتخصصات الأطباء العاملين في العيادة (بشرط رفع صورة البطاقة الشخصية وش وضهر لكل دكتور مضاف):'
                      : 'Add doctors working at your clinic (National ID card front & back photos are required for each added doctor):'}
                  </p>
                  {clinicDoctors.map((doc, idx) => {
                    const entryMode = doctorEntryModes[idx] ?? 'cv';
                    const missingFields = doctorMissingAfterCv[idx] ?? [];
                    return (
                    <div key={idx} className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-2xs">
                      {/* 2-Option Mode Switch: Upload CV (Auto-Extract) vs Manual Entry */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                          <button
                            type="button"
                            onClick={() => setDoctorEntryModes((prev) => ({ ...prev, [idx]: 'cv' }))}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 transition ${
                              entryMode === 'cv' ? 'bg-[#0F4C5C] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'رفع الـ CV (استخراج تلقائي)' : 'Upload CV (Auto-Extract)'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDoctorEntryModes((prev) => ({ ...prev, [idx]: 'manual' }))}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 transition ${
                              entryMode === 'manual' ? 'bg-[#0F4C5C] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'إدخال البيانات يدوياً' : 'Manual Entry'}</span>
                          </button>
                        </div>
                        {clinicDoctors.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDoctorRow(idx)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 shrink-0"
                            aria-label={lang === 'ar' ? 'حذف الطبيب' : 'Remove doctor'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {entryMode === 'cv' && (
                        <div className="p-3 rounded-xl bg-[#EAF4F6]/60 border border-dashed border-[#0F4C5C]/40 flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <p className="font-extrabold text-[#0F4C5C]">
                              {lang === 'ar'
                                ? 'ارفع CV الدكتور وسيتم استخراج الاسم والخبرات والمؤهلات تلقائياً'
                                : 'Upload Doctor CV to auto-extract name, bio, qualifications & experience'}
                            </p>
                            <p className="text-[11px] text-slate-600">
                              {lang === 'ar'
                                ? 'أي بيانات غير موجودة في الـ CV هتظهرلك فوراً لتكملتها أو تعديلها في أي وقت.'
                                : 'Any fields not found in the CV will be highlighted so you can complete or edit them anytime.'}
                            </p>
                          </div>
                          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold cursor-pointer shrink-0">
                            {uploadingDoctorCvIdx === idx ? <Spinner className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                            <span>
                              {uploadingDoctorCvIdx === idx
                                ? (lang === 'ar' ? 'جاري قراءة الـ CV...' : 'Parsing CV...')
                                : doc.cvUrl
                                  ? (lang === 'ar' ? '✓ تم رفع الـ CV (استبدال)' : '✓ CV Uploaded (Replace)')
                                  : (lang === 'ar' ? 'اختيار ملف CV (PDF / صورة)' : 'Choose CV File (PDF / Image)')}
                            </span>
                            <input
                              type="file"
                              accept="application/pdf,image/*"
                              disabled={uploadingDoctorCvIdx === idx}
                              className="hidden"
                              onChange={(e) => void uploadDoctorCv(idx, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                      )}

                      {missingFields.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-1">
                          <p className="font-extrabold flex items-center gap-1.5">
                            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>
                              {lang === 'ar'
                                ? 'البيانات التالية لم تُوجد في الـ CV وتحتاج استكمالها أو تعديلها:'
                                : 'The following fields were not found in the CV — please complete or edit them:'}
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {missingFields.map((f, fi) => (
                              <span key={fi} className="px-2 py-0.5 rounded-md bg-white border border-amber-300 text-[11px] font-bold text-amber-900">
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="grid sm:grid-cols-3 gap-2">
                        <input
                          value={doc.name}
                          onChange={(e) => updateDoctorRow(idx, { name: e.target.value })}
                          placeholder={lang === 'ar' ? 'اسم الطبيب (مثال: د. سلمى طارق) *' : 'Doctor name *'}
                          className={`px-3 py-2 rounded-xl border bg-white text-xs ${
                            missingFields.length > 0 && !doc.name.trim() ? 'border-amber-400 ring-1 ring-amber-300' : 'border-slate-300'
                          }`}
                        />
                        <input
                          value={doc.title}
                          onChange={(e) => updateDoctorRow(idx, { title: e.target.value })}
                          placeholder={lang === 'ar' ? 'اللقب (مثال: استشاري جلدية)' : 'Title (e.g. Consultant)'}
                          className={`px-3 py-2 rounded-xl border bg-white text-xs ${
                            missingFields.length > 0 && !doc.title.trim() ? 'border-amber-400 ring-1 ring-amber-300' : 'border-slate-300'
                          }`}
                        />
                        <select
                          value={doc.specialty || clinic?.specialty || 'DERMATOLOGY'}
                          onChange={(e) => updateDoctorRow(idx, { specialty: e.target.value })}
                          className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-700"
                        >
                          {CLINIC_SPECIALTIES.map((sp) => (
                            <option key={sp} value={sp}>
                              {tSpecialty(sp, lang)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {doc.photoUrl && (
                          <img
                            src={resolveMediaUrl(doc.photoUrl)}
                            alt={doc.name || 'Doctor'}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        )}
                        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#0F4C5C]/50 bg-[#EAF4F6]/50 hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] cursor-pointer">
                          <ImagePlus className="w-4 h-4 text-[#0F4C5C]" />
                          <span>
                            {uploadingDoctorPhotoIdx === idx
                              ? (lang === 'ar' ? 'جاري رفع صورة الدكتور...' : 'Uploading photo...')
                              : doc.photoUrl
                                ? (lang === 'ar' ? '✓ تم رفع صورة الدكتور (تغيير)' : '✓ Photo uploaded')
                                : (lang === 'ar' ? 'رفع صورة الدكتور' : 'Upload Doctor Photo')}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingDoctorPhotoIdx === idx}
                            className="hidden"
                            onChange={(e) => void uploadDoctorPhoto(idx, e.target.files?.[0])}
                          />
                        </label>

                        <div className="w-full grid sm:grid-cols-2 gap-2 pt-1">
                          <div className="space-y-1.5">
                            <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-amber-500/70 bg-amber-50/40 hover:bg-amber-50 text-xs font-bold text-amber-950 cursor-pointer">
                              <ImagePlus className="w-4 h-4 text-amber-700 shrink-0" />
                              <span>
                                {uploadingDoctorId?.idx === idx && uploadingDoctorId.side === 'front'
                                  ? (lang === 'ar' ? 'جاري رفع وش البطاقة...' : 'Uploading ID front...')
                                  : doc.idCardUrl
                                    ? (lang === 'ar' ? '✓ تم رفع وش البطاقة (تغيير)' : '✓ ID Front uploaded')
                                    : (lang === 'ar' ? 'رفع وش البطاقة للدكتور (مطلوب) *' : 'Upload Doctor ID Front *')}
                              </span>
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                disabled={uploadingDoctorId !== null}
                                className="hidden"
                                onChange={(e) => void uploadDoctorIdCard(idx, 'front', e.target.files?.[0])}
                              />
                            </label>
                            {doctorIdPreviews[`${idx}-front`] && (
                              <img
                                src={doctorIdPreviews[`${idx}-front`]}
                                alt="Doctor ID Front"
                                className="w-full h-24 object-cover rounded-lg border border-amber-200 bg-white"
                              />
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-amber-500/70 bg-amber-50/40 hover:bg-amber-50 text-xs font-bold text-amber-950 cursor-pointer">
                              <ImagePlus className="w-4 h-4 text-amber-700 shrink-0" />
                              <span>
                                {uploadingDoctorId?.idx === idx && uploadingDoctorId.side === 'back'
                                  ? (lang === 'ar' ? 'جاري رفع ضهر البطاقة...' : 'Uploading ID back...')
                                  : doc.idCardBackUrl
                                    ? (lang === 'ar' ? '✓ تم رفع ضهر البطاقة (تغيير)' : '✓ ID Back uploaded')
                                    : (lang === 'ar' ? 'رفع ضهر البطاقة للدكتور (مطلوب) *' : 'Upload Doctor ID Back *')}
                              </span>
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                disabled={uploadingDoctorId !== null}
                                className="hidden"
                                onChange={(e) => void uploadDoctorIdCard(idx, 'back', e.target.files?.[0])}
                              />
                            </label>
                            {doctorIdPreviews[`${idx}-back`] && (
                              <img
                                src={doctorIdPreviews[`${idx}-back`]}
                                alt="Doctor ID Back"
                                className="w-full h-24 object-cover rounded-lg border border-amber-200 bg-white"
                              />
                            )}
                          </div>
                        </div>

                        {/* Doctor CV Upload + Editable Public Profile Page Fields */}
                        <div className="w-full mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#0F4C5C] inline-flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                              <span>
                                {lang === 'ar'
                                  ? 'الـ CV والصفحة التعريفية للدكتور (تظهر للمرضى ويمكنك تعديلها في أي وقت)'
                                  : 'Doctor CV & Public Profile (Visible to Patients — Editable Anytime)'}
                              </span>
                            </span>
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-[11px] font-extrabold cursor-pointer">
                              {uploadingDoctorCvIdx === idx ? <Spinner className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                              <span>
                                {uploadingDoctorCvIdx === idx
                                  ? (lang === 'ar' ? 'جاري قراءة الـ CV...' : 'Parsing CV...')
                                  : doc.cvUrl
                                    ? (lang === 'ar' ? '✓ تم رفع الـ CV (استبدال)' : '✓ CV Uploaded (Replace)')
                                    : (lang === 'ar' ? 'رفع CV الدكتور (PDF / صورة)' : 'Upload Doctor CV (PDF / Image)')}
                              </span>
                              <input
                                type="file"
                                accept="application/pdf,image/*"
                                disabled={uploadingDoctorCvIdx === idx}
                                className="hidden"
                                onChange={(e) => void uploadDoctorCv(idx, e.target.files?.[0])}
                              />
                            </label>
                          </div>

                          <div className="grid sm:grid-cols-4 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                {lang === 'ar' ? 'سنوات الخبرة' : 'Years of Experience'}
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="60"
                                value={doc.experienceYears ?? ''}
                                onChange={(e) =>
                                  updateDoctorRow(idx, {
                                    experienceYears: e.target.value ? Number(e.target.value) : undefined,
                                  })
                                }
                                placeholder="10"
                                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                {lang === 'ar' ? 'نبذة تعريفية عن الدكتور' : 'Doctor Short Bio'}
                              </label>
                              <textarea
                                rows={2}
                                value={doc.bio ?? ''}
                                onChange={(e) => updateDoctorRow(idx, { bio: e.target.value })}
                                placeholder={
                                  lang === 'ar'
                                    ? 'استشاري متخصص في التجميل والليزر بخبرة تزيد عن 10 سنوات...'
                                    : 'Consultant with 10+ years of clinical experience...'
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                            </div>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                {lang === 'ar' ? 'المؤهلات العلمية والشهادات (كل شهادة في سطر)' : 'Qualifications & Degrees (one per line)'}
                              </label>
                              <textarea
                                rows={2}
                                value={(doc.qualifications ?? []).join('\n')}
                                onChange={(e) =>
                                  updateDoctorRow(idx, {
                                    qualifications: e.target.value.split('\n'),
                                  })
                                }
                                placeholder={
                                  lang === 'ar'
                                    ? 'ماجستير الأمراض الجلدية والتجميل - جامعة القاهرة\nزمالة الليزر الطبي'
                                    : 'MSc Dermatology - Cairo University\nMedical Laser Fellowship'
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                {lang === 'ar' ? 'الخبرات السابقة ومجالات التميز (كل خبرة في سطر)' : 'Experience Highlights (one per line)'}
                              </label>
                              <textarea
                                rows={2}
                                value={(doc.experienceHighlights ?? []).join('\n')}
                                onChange={(e) =>
                                  updateDoctorRow(idx, {
                                    experienceHighlights: e.target.value.split('\n'),
                                  })
                                }
                                placeholder={
                                  lang === 'ar'
                                    ? 'رئيس قسم التجميل سابقاً بمركز ...\nأكثر من 3000 حالة حقن فيلر وبوتوكس'
                                    : 'Former Head of Aesthetics...\n3000+ successful filler & botox cases'
                                }
                                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                  })}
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

            {/* Clinic Social Media Accounts */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F4C5C]">
                  <Share2 className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'حسابات السوشيال ميديا للعيادة (تظهر للمرضى لزيادة الثقة)' : 'Clinic Social Media Links'}</span>
                </div>
                <button
                  type="button"
                  onClick={addSocialRow}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إضافة حساب' : 'Add Account'}</span>
                </button>
              </div>
              <div className="space-y-2">
                {socialLinks.map((sl, idx) => (
                  <div key={idx} className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={sl.platform}
                      onChange={(e) => updateSocialRow(idx, { platform: e.target.value })}
                      className="sm:w-40 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                    >
                      <option value="INSTAGRAM">Instagram</option>
                      <option value="FACEBOOK">Facebook</option>
                      <option value="TIKTOK">TikTok</option>
                      <option value="YOUTUBE">YouTube</option>
                      <option value="WEBSITE">{lang === 'ar' ? 'موقع إلكتروني' : 'Website'}</option>
                    </select>
                    <input
                      value={sl.url}
                      onChange={(e) => updateSocialRow(idx, { url: e.target.value })}
                      placeholder="https://instagram.com/yourclinic"
                      dir="ltr"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                    />
                    {socialLinks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSocialRow(idx)}
                        className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 self-end sm:self-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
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

          {/* Clinic Before & After Posts / Showcase Gallery */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Images className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">
                  {lang === 'ar' ? 'بوستات وحالات قبل وبعد (معرض أعمال العيادة)' : 'Clinic Before & After Posts Gallery'}
                </h2>
                <p className="text-xs text-slate-500">
                  {lang === 'ar'
                    ? 'ارفع صور لحالاتك السابقة (قبل وبعد أو صورة النتيجة) لتظهر في صفحة عيادتك وتبني ثقة فورية مع المريض'
                    : 'Upload real before & after results to showcase on your public clinic page and boost patient trust'}
                </p>
              </div>
            </div>

            <form onSubmit={handlePublishPost} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={lang === 'ar' ? 'عنوان الحالة (مثلاً: نتيجة جلسة فراكشنال ليزر بعد 3 أسابيع)' : 'Case title'}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                />
                <input
                  value={postDesc}
                  onChange={(e) => setPostDesc(e.target.value)}
                  placeholder={lang === 'ar' ? 'وصف مختصر للحالة (اختياري)' : 'Short description (optional)'}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between gap-2 p-3 rounded-xl border border-dashed border-slate-300 bg-white cursor-pointer hover:border-[#0F4C5C]">
                  <span className="text-xs font-bold text-slate-700">
                    {uploadingPostImg === 'before'
                      ? (lang === 'ar' ? 'جاري رفع صورة قبل...' : 'Uploading before...')
                      : postBeforeUrl
                        ? (lang === 'ar' ? '✓ تم رفع صورة قبل (اضغط للتغيير)' : '✓ Before photo uploaded')
                        : (lang === 'ar' ? 'رفع صورة "قبل" (اختياري)' : 'Upload "Before" photo (optional)')}
                  </span>
                  <ImagePlus className="w-4 h-4 text-[#0F4C5C]" />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => void uploadPostImage('before', e.target.files?.[0])} />
                </label>

                <label className="flex items-center justify-between gap-2 p-3 rounded-xl border border-dashed border-amber-400 bg-amber-50/40 cursor-pointer hover:border-amber-600">
                  <span className="text-xs font-bold text-amber-950">
                    {uploadingPostImg === 'after'
                      ? (lang === 'ar' ? 'جاري رفع صورة النتيجة...' : 'Uploading after...')
                      : postAfterUrl
                        ? (lang === 'ar' ? '✓ تم رفع صورة "بعد" / النتيجة' : '✓ After photo uploaded')
                        : (lang === 'ar' ? 'رفع صورة "بعد" / النتيجة *' : 'Upload "After" / Result photo *')}
                  </span>
                  <ImagePlus className="w-4 h-4 text-amber-700" />
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => void uploadPostImage('after', e.target.files?.[0])} />
                </label>
              </div>

              {postMsg && (
                <p className={`text-xs font-bold ${postMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {postMsg.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <LoadingButton
                  type="submit"
                  loading={publishingPost}
                  disabled={!postTitle.trim() || !postAfterUrl.trim() || uploadingPostImg != null}
                  loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
                  className="px-5 py-2 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {editingPostId != null
                      ? (lang === 'ar' ? 'حفظ تعديلات الحالة' : 'Save Post Changes')
                      : (lang === 'ar' ? 'نشر الحالة في معرض العيادة' : 'Publish Before/After Post')}
                  </span>
                </LoadingButton>
                {editingPostId != null && (
                  <button
                    type="button"
                    onClick={cancelEditPost}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إلغاء التعديل' : 'Cancel Edit'}</span>
                  </button>
                )}
              </div>
            </form>

            {posts.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                {lang === 'ar' ? 'لم تقم بنشر أي حالات قبل وبعد حتى الآن.' : 'No before/after posts published yet.'}
              </p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {posts.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-white flex flex-col">
                    <div className={`grid ${p.beforeImageUrl ? 'grid-cols-2' : 'grid-cols-1'} gap-0.5 bg-slate-100 h-40`}>
                      {p.beforeImageUrl && (
                        <div className="relative h-full overflow-hidden">
                          <img src={resolveMediaUrl(p.beforeImageUrl)} alt="Before" className="w-full h-full object-cover" />
                          <span className="absolute top-1.5 start-1.5 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold">
                            {lang === 'ar' ? 'قبل' : 'Before'}
                          </span>
                        </div>
                      )}
                      <div className="relative h-full overflow-hidden">
                        <img src={resolveMediaUrl(p.afterImageUrl)} alt={p.title} className="w-full h-full object-cover" />
                        <span className="absolute top-1.5 start-1.5 px-2 py-0.5 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold">
                          {p.beforeImageUrl ? (lang === 'ar' ? 'بعد' : 'After') : (lang === 'ar' ? 'النتيجة' : 'Result')}
                        </span>
                      </div>
                    </div>
                    <div className="p-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 truncate">{p.title}</p>
                        {p.description && <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{p.description}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditPost(p)}
                          className="p-1.5 rounded-lg text-[#0F4C5C] hover:bg-[#EAF4F6]"
                          title={lang === 'ar' ? 'تعديل الحالة' : 'Edit post'}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePost(p.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title={lang === 'ar' ? 'حذف الحالة' : 'Delete post'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      <SupportBanner
        compact
        whatsappMessage={`مرحباً دعم ريفيرا، أحتاج مساعدة بخصوص بيانات ملف عيادة ${name || clinic?.name || ''}.`}
      />
    </div>
  );
}
