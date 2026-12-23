import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, FileCheck2, Gift, Globe, Megaphone, MessageCircle, Plus, Stethoscope, Trash2, Upload, X } from 'lucide-react';
import { RefiraLogo } from '../../components/common/RefiraLogo';
import { SupportBanner } from '../../components/common/SupportBanner';
import { LoadingButton, Spinner } from '../../components/ui/Spinner';
import { PasswordInput } from '../../components/ui/PasswordInput';
import { useLanguage } from '../../app/providers/LanguageContext';
import { tPlatform } from '../../lib/i18n/labels';
import { compressImageForUpload } from '../../lib/utils/imageCompress';
import { buildSupportWhatsappUrl, usePublicPlatformConfig } from '../../lib/utils/supportWhatsapp';
import { api, extractErrorMessage, resolveMediaUrl } from '../../services/api/client';
import type { ApiResponse } from '../../services/api/types';

interface SocialAccountRow {
  platform: 'INSTAGRAM' | 'TIKTOK' | 'YOUTUBE' | 'FACEBOOK';
  url: string;
  followers: string;
}

export function RegisterPage() {
  const { lang, toggleLang } = useLanguage();
  const [searchParams] = useSearchParams();
  const { supportWhatsappPhone, partnerReferralPercent } = usePublicPlatformConfig();

  const [accountType, setAccountType] = useState<'DOCTOR' | 'BLOGGER'>(() =>
    searchParams.get('role')?.toUpperCase() === 'BLOGGER' ? 'BLOGGER' : 'DOCTOR'
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [inviteCode, setInviteCode] = useState(() => searchParams.get('invite') || '');

  // Doctor fields
  const [clinicName, setClinicName] = useState('');
  const [specialty, setSpecialty] = useState('DERMATOLOGY');
  const [city, setCity] = useState('القاهرة');
  const [address, setAddress] = useState('');
  const [locationUrl, setLocationUrl] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [clinicImageUrl, setClinicImageUrl] = useState('');
  const [clinicLogoPreviewUrl, setClinicLogoPreviewUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [verificationDocUrl, setVerificationDocUrl] = useState('');
  const [docPreviewUrl, setDocPreviewUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [idCardFrontUrl, setIdCardFrontUrl] = useState('');
  const [idFrontPreviewUrl, setIdFrontPreviewUrl] = useState('');
  const [idCardBackUrl, setIdCardBackUrl] = useState('');
  const [idBackPreviewUrl, setIdBackPreviewUrl] = useState('');
  const [uploadingIdSide, setUploadingIdSide] = useState<'front' | 'back' | null>(null);

  // Blogger fields
  const [socials, setSocials] = useState<SocialAccountRow[]>([{ platform: 'INSTAGRAM', url: '', followers: '' }]);
  const [expectedMonthlyBookings, setExpectedMonthlyBookings] = useState('25_60');
  const [contentBio, setContentBio] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const handleLogoUpload = async (file: File | undefined) => {
    if (!file || uploadingLogo) return;
    if (file.type.startsWith('image/')) {
      setClinicLogoPreviewUrl(URL.createObjectURL(file));
    }
    setUploadingLogo(true);
    setError('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos/public-logo', form);
      setClinicImageUrl(res.data.data.url);
    } catch (err) {
      setClinicLogoPreviewUrl('');
      setError(extractErrorMessage(err));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleDocUpload = async (file: File | undefined) => {
    if (!file || uploadingDoc) return;
    if (file.type.startsWith('image/')) {
      setDocPreviewUrl(URL.createObjectURL(file));
    } else {
      setDocPreviewUrl('');
    }
    setUploadingDoc(true);
    setError('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/verification-docs', form);
      setVerificationDocUrl(res.data.data.url);
    } catch (err) {
      setDocPreviewUrl('');
      setError(extractErrorMessage(err));
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleIdCardUpload = async (side: 'front' | 'back', file: File | undefined) => {
    if (!file || uploadingIdSide !== null) return;
    const localUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
    if (side === 'front') setIdFrontPreviewUrl(localUrl);
    else setIdBackPreviewUrl(localUrl);
    setUploadingIdSide(side);
    setError('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/verification-docs', form);
      if (side === 'front') setIdCardFrontUrl(res.data.data.url);
      else setIdCardBackUrl(res.data.data.url);
    } catch (err) {
      if (side === 'front') setIdFrontPreviewUrl('');
      else setIdBackPreviewUrl('');
      setError(extractErrorMessage(err));
    } finally {
      setUploadingIdSide(null);
    }
  };

  const addSocialRow = () => setSocials((prev) => [...prev, { platform: 'TIKTOK', url: '', followers: '' }]);
  const removeSocialRow = (idx: number) => setSocials((prev) => prev.filter((_, i) => i !== idx));
  const updateSocial = (idx: number, patch: Partial<SocialAccountRow>) =>
    setSocials((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingDoc || uploadingLogo) return;
    setError('');

    if (accountType === 'DOCTOR' && (!address.trim() || !locationUrl.trim())) {
      setError(
        lang === 'ar'
          ? 'يرجى إدخال عنوان العيادة بالتفصيل ورابط اللوكيشن على خرائط جوجل قبل التسجيل'
          : 'Please enter the clinic full address and Google Maps location link before registering'
      );
      return;
    }

    if (accountType === 'DOCTOR' && !clinicImageUrl) {
      setError(
        lang === 'ar'
          ? 'يرجى رفع لوجو أو صورة العيادة قبل التسجيل'
          : 'Please upload your clinic logo or photo before registering'
      );
      return;
    }

    if (accountType === 'DOCTOR' && !verificationDocUrl) {
      setError(
        lang === 'ar'
          ? 'يرجى رفع صورة أو ملف PDF لإثبات العيادة (الترخيص الطبي أو كارنيه النقابة) قبل التسجيل'
          : 'Please upload a clinic verification document (license or syndicate ID) before registering'
      );
      return;
    }

    if (!idCardFrontUrl || !idCardBackUrl) {
      setError(
        lang === 'ar'
          ? 'يرجى رفع صورة البطاقة الشخصية (وش وضهر) قبل التسجيل'
          : 'Please upload both front and back photos of your National ID card before registering'
      );
      return;
    }

    const cleanedSocials = socials
      .map((s) => ({ platform: s.platform, url: s.url.trim(), followers: Math.max(0, Number(s.followers) || 0) }))
      .filter((s) => s.url.length > 0);

    if (accountType === 'BLOGGER' && cleanedSocials.length === 0) {
      setError(
        lang === 'ar'
          ? 'يرجى إضافة رابط حساب سوشيال ميديا واحد على الأقل مع عدد المتابعين'
          : 'Please add at least one social media profile link with follower count'
      );
      return;
    }

    const totalFollowers = cleanedSocials.reduce((sum, s) => sum + s.followers, 0);

    setSubmitting(true);
    try {
      await api.post('/api/v1/auth/register', {
        accountType,
        fullName,
        email,
        password,
        whatsappPhone,
        inviteCode: inviteCode.trim() || undefined,
        idCardFrontUrl,
        idCardBackUrl,
        ...(accountType === 'DOCTOR'
          ? {
              clinicName,
              specialty,
              city,
              address: address.trim() || undefined,
              locationUrl: locationUrl.trim() || undefined,
              clinicImageUrl: clinicImageUrl || undefined,
              licenseNumber,
              verificationDocUrl,
              ownerIdCardUrl: idCardFrontUrl,
            }
          : {
              socialAccounts: JSON.stringify(cleanedSocials),
              totalFollowers,
              expectedMonthlyBookings,
              contentBio: contentBio.trim() || undefined,
            }),
      });
      setSuccess(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const totalFollowersPreview = socials.reduce((sum, s) => sum + (Number(s.followers) || 0), 0);
  const registrationWaMessage =
    accountType === 'DOCTOR'
      ? `مرحباً دعم ريفيرا، قمت بتسجيل حساب دكتور/عيادة جديد:\n- الاسم: ${fullName}\n- العيادة: ${clinicName}\n- التخصص: ${specialty} (${city})\n- رقم الواتساب: ${whatsappPhone}\n- تم رفع أوراق إثبات العيادة ومنتظر مراجعة وتفعيل الحساب.`
      : `مرحباً دعم ريفيرا، قمت بتسجيل حساب بلوجر جديد:\n- الاسم: ${fullName}\n- رقم الواتساب: ${whatsappPhone}\n- إجمالي المتابعين: ${totalFollowersPreview.toLocaleString()}\n- توقع الحجوزات الشهرية: ${expectedMonthlyBookings.replace('_', '-')}\n- منتظر مراجعة البروفايل وتفعيل الحساب.`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="h-16 px-4 sm:px-8 flex items-center justify-between max-w-4xl w-full mx-auto">
        <Link to="/" className="inline-flex items-center hover:opacity-90 transition">
          <RefiraLogo size="md" showSub />
        </Link>
        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0F4C5C] hover:bg-[#EAF4F6]"
        >
          <Globe className="w-4 h-4" />
          <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 pb-10">
        <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-8 space-y-6">
          {success ? (
            <div className="text-center py-6 space-y-5">
              <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
              <h2 className="text-2xl font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'تم استلام طلب التسجيل بنجاح!' : 'Registration Submitted!'}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {lang === 'ar'
                  ? 'حسابك الآن قيد مراجعة الإدارة لتوثيق البيانات. اضغط على الزر أدناه لإبلاغ فريق الدعم فوراً على واتساب لتسريع التفعيل!'
                  : 'Your account is pending admin verification. Click below to notify our support team on WhatsApp for faster activation!'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={buildSupportWhatsappUrl(supportWhatsappPhone, registrationWaMessage)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-sm"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{lang === 'ar' ? 'إرسال تأكيد الطلب للدعم على واتساب' : 'Notify Support on WhatsApp'}</span>
                </a>
                <Link
                  to="/login"
                  className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm"
                >
                  {lang === 'ar' ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h1 className="text-2xl font-black text-[#0F4C5C]">
                  {lang === 'ar' ? 'إنشاء حساب جديد في ريفيرا' : 'Create Your Refira Account'}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                  {lang === 'ar'
                    ? 'اختر نوع الحساب (موظفو الاستقبال يتم إنشاؤهم من داخل حساب الدكتور)'
                    : 'Choose your account type (Receptionists are created inside the Doctor portal)'}
                </p>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-3 p-1.5 bg-[#EAF4F6] rounded-2xl">
                <button
                  type="button"
                  onClick={() => setAccountType('DOCTOR')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                    accountType === 'DOCTOR' ? 'bg-[#0F4C5C] text-white shadow-sm' : 'text-[#0F4C5C]'
                  }`}
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'دكتور / عيادة' : 'Doctor / Clinic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('BLOGGER')}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-extrabold transition-all ${
                    accountType === 'BLOGGER' ? 'bg-[#0F4C5C] text-white shadow-sm' : 'text-[#0F4C5C]'
                  }`}
                >
                  <Megaphone className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'بلوجر / صانع محتوى' : 'Blogger / Creator'}</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'الاسم الكامل *' : 'Full Name *'}</label>
                    <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'رقم الواتساب *' : 'WhatsApp Phone *'}</label>
                    <input type="tel" required value={whatsappPhone} onChange={(e) => setWhatsappPhone(e.target.value)} placeholder="01xxxxxxxxx" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'البريد الإلكتروني *' : 'Email *'}</label>
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'كلمة المرور (8 أحرف فأكثر) *' : 'Password (min 8 chars) *'}</label>
                    <PasswordInput required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full ps-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                  </div>
                </div>

                {/* Partner Invite Code */}
                <div className="p-3.5 rounded-2xl bg-[#FEF3C7]/40 border border-[#F59E0B]/30 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#92400E] shrink-0">
                    <Gift className="w-4 h-4 text-[#F59E0B]" />
                    <span>{lang === 'ar' ? 'كود دعوة شريك (اختياري):' : 'Partner Invite Code (optional):'}</span>
                  </div>
                  <input
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder={lang === 'ar' ? `مثال: RFXXXXXX (عمولة دعوة ${partnerReferralPercent}%)` : `e.g. RFXXXXXX (${partnerReferralPercent}% referral)`}
                    className="flex-1 px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs"
                    dir={lang === 'ar' ? 'rtl' : 'ltr'}
                  />
                </div>

                {/* DOCTOR FIELDS */}
                {accountType === 'DOCTOR' && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'اسم العيادة / المركز *' : 'Clinic / Center Name *'}</label>
                        <input required value={clinicName} onChange={(e) => setClinicName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'التخصص الرئيسي *' : 'Main Specialty *'}</label>
                        <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none bg-white">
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
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">{lang === 'ar' ? 'المدينة / المحافظة *' : 'City *'}</label>
                        <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {lang === 'ar' ? 'رقم الترخيص الطبي / النقابة *' : 'Medical License / Syndicate Number *'}
                        </label>
                        <input
                          required
                          value={licenseNumber}
                          onChange={(e) => setLicenseNumber(e.target.value)}
                          placeholder={lang === 'ar' ? 'مثال: EG-MED-12345' : 'e.g. EG-MED-12345'}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {lang === 'ar' ? 'عنوان العيادة بالتفصيل *' : 'Clinic Full Address *'}
                        </label>
                        <input
                          required
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder={lang === 'ar' ? 'مثال: 15 شارع عباس العقاد، مدينة نصر' : 'e.g. 15 Abbas El Akkad St, Nasr City'}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {lang === 'ar' ? 'رابط لوكيشن العيادة على خرائط جوجل (Google Maps) *' : 'Clinic Google Maps Location Link *'}
                        </label>
                        <input
                          required
                          type="url"
                          value={locationUrl}
                          onChange={(e) => setLocationUrl(e.target.value)}
                          placeholder="https://maps.google.com/..."
                          dir="ltr"
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0F4C5C] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Clinic Logo Upload */}
                    <div className="p-4 rounded-2xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/20 space-y-2.5">
                      <p className="text-xs font-extrabold text-[#0F4C5C]">
                        {lang === 'ar' ? 'لوجو / صورة العيادة (مطلوب — يظهر للمرضى والبلوجرز) *' : 'Clinic Logo / Photo (Required — Shown to Patients & Bloggers) *'}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        {lang === 'ar'
                          ? 'ارفع لوجو العيادة أو صورة واضحة للعيادة بصيغة JPG أو PNG أو WebP.'
                          : 'Upload your clinic logo or main photo (JPG, PNG, or WebP).'}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        {clinicLogoPreviewUrl && (
                          <button
                            type="button"
                            onClick={() => setLightboxSrc(clinicLogoPreviewUrl)}
                            className="group relative w-20 h-20 rounded-2xl overflow-hidden border border-[#0F4C5C]/30 bg-white shrink-0"
                          >
                            <img src={clinicLogoPreviewUrl} alt="Clinic logo preview" className="w-full h-full object-cover" />
                            <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Eye className="w-4 h-4" />
                            </span>
                          </button>
                        )}
                        <label
                          aria-busy={uploadingLogo || undefined}
                          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F4C5C]/50 bg-white hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] ${
                            uploadingLogo ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                          }`}
                        >
                          {uploadingLogo ? (
                            <Spinner className="w-4 h-4" />
                          ) : clinicImageUrl ? (
                            <FileCheck2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Upload className="w-4 h-4" />
                          )}
                          <span>
                            {uploadingLogo
                              ? lang === 'ar' ? 'جاري رفع لوجو العيادة...' : 'Uploading logo...'
                              : clinicImageUrl
                                ? lang === 'ar' ? 'تم رفع لوجو العيادة بنجاح ✓ (اضغط للتغيير)' : 'Clinic logo uploaded ✓ (Click to replace)'
                                : lang === 'ar' ? 'اختيار لوجو / صورة العيادة *' : 'Choose Clinic Logo / Photo *'}
                          </span>
                          <input
                            type="file"
                            disabled={uploadingLogo}
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => void handleLogoUpload(e.target.files?.[0])}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Clinic Verification Document Upload */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <p className="text-xs font-extrabold text-[#0F4C5C]">
                        {lang === 'ar' ? 'أوراق إثبات العيادة (مطلوب للتوثيق) *' : 'Clinic Verification Document (Required) *'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {lang === 'ar'
                          ? 'ارفع صورة واضحة من ترخيص العيادة أو كارنيه نقابة الأطباء أو السجل التجاري (صورة من الموبايل أو ملف PDF).'
                          : 'Upload a clear photo of your clinic license, medical syndicate ID, or commercial register (photo or PDF).'}
                      </p>
                      <label
                        aria-busy={uploadingDoc || undefined}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#0F4C5C]/50 bg-white hover:bg-[#EAF4F6] text-xs font-bold text-[#0F4C5C] ${
                          uploadingDoc ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        {uploadingDoc ? (
                          <Spinner className="w-4 h-4" />
                        ) : verificationDocUrl ? (
                          <FileCheck2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        <span>
                          {uploadingDoc
                            ? lang === 'ar' ? 'جاري رفع المستند...' : 'Uploading document...'
                            : verificationDocUrl
                              ? lang === 'ar' ? 'تم رفع أوراق إثبات العيادة بنجاح ✓ (اضغط للتغيير)' : 'Verification document uploaded ✓ (Click to replace)'
                              : lang === 'ar' ? 'اختيار صورة أو ملف PDF لإثبات العيادة *' : 'Choose Image or PDF Document *'}
                        </span>
                        <input
                          type="file"
                          disabled={uploadingDoc}
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => void handleDocUpload(e.target.files?.[0])}
                        />
                      </label>
                      {docPreviewUrl ? (
                        <button
                          type="button"
                          onClick={() => setLightboxSrc(docPreviewUrl)}
                          className="group relative block mt-2 rounded-xl overflow-hidden border border-slate-200 bg-white w-48 h-32 text-start"
                        >
                          <img
                            src={docPreviewUrl}
                            alt="Clinic verification preview"
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                            <Eye className="w-4 h-4" />
                            <span>{lang === 'ar' ? 'معاينة الصورة' : 'View Image'}</span>
                          </span>
                        </button>
                      ) : verificationDocUrl ? (
                        <a
                          href={resolveMediaUrl(verificationDocUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F4C5C] hover:underline mt-2"
                        >
                          <Eye className="w-4 h-4" />
                          <span>{lang === 'ar' ? 'عرض الملف المرفوع' : 'View uploaded document'}</span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* BLOGGER FIELDS */}
                {accountType === 'BLOGGER' && (
                  <div className="space-y-4 pt-3 border-t border-slate-100">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-extrabold text-[#0F4C5C]">
                          {lang === 'ar' ? 'حسابات السوشيال ميديا وعدد المتابعين (رابط واحد على الأقل) *' : 'Social Media Profiles & Followers (at least 1 required) *'}
                        </label>
                        {totalFollowersPreview > 0 && (
                          <span className="text-[11px] font-extrabold text-emerald-700">
                            {lang === 'ar' ? `الإجمالي: ${totalFollowersPreview.toLocaleString()} متابع` : `Total: ${totalFollowersPreview.toLocaleString()}`}
                          </span>
                        )}
                      </div>

                      {socials.map((s, idx) => (
                        <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center">
                          <select
                            value={s.platform}
                            onChange={(e) => updateSocial(idx, { platform: e.target.value as SocialAccountRow['platform'] })}
                            className="sm:col-span-3 px-2.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                          >
                            <option value="INSTAGRAM">{tPlatform('INSTAGRAM', lang)}</option>
                            <option value="TIKTOK">{tPlatform('TIKTOK', lang)}</option>
                            <option value="YOUTUBE">{tPlatform('YOUTUBE', lang)}</option>
                            <option value="FACEBOOK">{tPlatform('FACEBOOK', lang)}</option>
                          </select>
                          <input
                            required={idx === 0}
                            type="url"
                            value={s.url}
                            onChange={(e) => updateSocial(idx, { url: e.target.value })}
                            placeholder={lang === 'ar' ? 'رابط الحساب (https://...)' : 'https://instagram.com/username'}
                            className="sm:col-span-5 px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
                            dir={lang === 'ar' ? 'rtl' : 'ltr'}
                          />
                          <input
                            required={idx === 0}
                            type="number"
                            min="0"
                            value={s.followers}
                            onChange={(e) => updateSocial(idx, { followers: e.target.value })}
                            placeholder={lang === 'ar' ? 'عدد المتابعين' : 'Followers'}
                            className="sm:col-span-3 px-3 py-2.5 rounded-xl border border-slate-300 text-xs"
                          />
                          <div className="sm:col-span-1 flex justify-end">
                            {socials.length > 1 && (
                              <button type="button" onClick={() => removeSocialRow(idx)} className="p-2 rounded-xl text-rose-600 hover:bg-rose-50">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      <button type="button" onClick={addSocialRow} className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C] hover:underline">
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'إضافة منصة سوشيال أخرى' : 'Add Another Social Platform'}</span>
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {lang === 'ar' ? 'متوسط الحجوزات المتوقع شهرياً من جمهورك *' : 'Expected Monthly Bookings from Your Audience *'}
                        </label>
                        <select
                          value={expectedMonthlyBookings}
                          onChange={(e) => setExpectedMonthlyBookings(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                        >
                          <option value="10_25">{lang === 'ar' ? '10 – 25 حجز شهرياً (مؤثر صاعد)' : '10 – 25 bookings / month'}</option>
                          <option value="25_60">{lang === 'ar' ? '25 – 60 حجز شهرياً (متوسط قوي)' : '25 – 60 bookings / month'}</option>
                          <option value="60_150">{lang === 'ar' ? '60 – 150 حجز شهرياً (مرتفع)' : '60 – 150 bookings / month'}</option>
                          <option value="150_PLUS">{lang === 'ar' ? 'أكثر من 150 حجز شهرياً (كبير)' : '150+ bookings / month'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {lang === 'ar' ? 'نبذة عن نوع محتواك وجمهورك (اختياري)' : 'Brief Bio about Your Content & Audience (optional)'}
                        </label>
                        <input
                          value={contentBio}
                          onChange={(e) => setContentBio(e.target.value)}
                          placeholder={lang === 'ar' ? 'مثال: عناية بالبشرة، لايف ستايل، جمهور من القاهرة...' : 'e.g. Skincare, beauty, Cairo audience...'}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* SHARED REQUIRED: National ID Card (Front & Back) for BOTH Doctor & Blogger */}
                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-3">
                  <div>
                    <p className="text-xs font-extrabold text-amber-950">
                      {lang === 'ar'
                        ? 'صورة البطاقة الشخصية — وش وضهر (مطلوب للتوثيق والاعتماد) *'
                        : 'National ID Card — Front & Back (Required for Verification) *'}
                    </p>
                    <p className="text-[11px] text-amber-900/80 mt-0.5">
                      {lang === 'ar'
                        ? 'ارفع صورة واضحة لوش البطاقة وصورة واضحة لضهر البطاقة لمراجعة وتفعيل الحساب.'
                        : 'Upload clear photos of both the front and back of your National ID card.'}
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <label
                        aria-busy={uploadingIdSide === 'front' || undefined}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-amber-500/70 bg-white hover:bg-amber-50 text-xs font-bold text-amber-950 ${
                          uploadingIdSide !== null ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        {uploadingIdSide === 'front' ? (
                          <Spinner className="w-4 h-4" />
                        ) : idCardFrontUrl ? (
                          <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {uploadingIdSide === 'front'
                            ? lang === 'ar' ? 'جاري رفع وش البطاقة...' : 'Uploading front...'
                            : idCardFrontUrl
                              ? lang === 'ar' ? '✓ تم رفع وش البطاقة (تغيير)' : '✓ Front uploaded (Replace)'
                              : lang === 'ar' ? 'رفع وش البطاقة (Front) *' : 'Upload ID Front *'}
                        </span>
                        <input
                          type="file"
                          disabled={uploadingIdSide !== null}
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => void handleIdCardUpload('front', e.target.files?.[0])}
                        />
                      </label>
                      {idFrontPreviewUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxSrc(idFrontPreviewUrl)}
                          className="group relative block w-full h-32 rounded-xl overflow-hidden border border-amber-200 bg-white"
                        >
                          <img src={idFrontPreviewUrl} alt="ID Front Preview" className="w-full h-full object-cover" />
                          <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                            <Eye className="w-4 h-4" />
                            <span>{lang === 'ar' ? 'تكبير الصورة' : 'View Full Size'}</span>
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <label
                        aria-busy={uploadingIdSide === 'back' || undefined}
                        className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-amber-500/70 bg-white hover:bg-amber-50 text-xs font-bold text-amber-950 ${
                          uploadingIdSide !== null ? 'opacity-70 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
                        }`}
                      >
                        {uploadingIdSide === 'back' ? (
                          <Spinner className="w-4 h-4" />
                        ) : idCardBackUrl ? (
                          <FileCheck2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Upload className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {uploadingIdSide === 'back'
                            ? lang === 'ar' ? 'جاري رفع ضهر البطاقة...' : 'Uploading back...'
                            : idCardBackUrl
                              ? lang === 'ar' ? '✓ تم رفع ضهر البطاقة (تغيير)' : '✓ Back uploaded (Replace)'
                              : lang === 'ar' ? 'رفع ضهر البطاقة (Back) *' : 'Upload ID Back *'}
                        </span>
                        <input
                          type="file"
                          disabled={uploadingIdSide !== null}
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => void handleIdCardUpload('back', e.target.files?.[0])}
                        />
                      </label>
                      {idBackPreviewUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxSrc(idBackPreviewUrl)}
                          className="group relative block w-full h-32 rounded-xl overflow-hidden border border-amber-200 bg-white"
                        >
                          <img src={idBackPreviewUrl} alt="ID Back Preview" className="w-full h-full object-cover" />
                          <span className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                            <Eye className="w-4 h-4" />
                            <span>{lang === 'ar' ? 'تكبير الصورة' : 'View Full Size'}</span>
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {error && <p className="text-xs font-bold text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-200">{error}</p>}

                <LoadingButton
                  type="submit"
                  loading={submitting}
                  disabled={uploadingDoc || uploadingLogo || uploadingIdSide !== null}
                  loadingText={lang === 'ar' ? 'جاري إنشاء الحساب...' : 'Submitting...'}
                  className="w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold text-sm shadow-sm transition-colors min-h-[46px]"
                >
                  {lang === 'ar' ? 'إرسال طلب التسجيل للمراجعة' : 'Submit Registration for Review'}
                </LoadingButton>
              </form>

              <SupportBanner
                compact
                titleAr="تحتاج مساعدة أثناء التسجيل؟"
                titleEn="Need help signing up?"
                subtitleAr="تواصل مع دعم ريفيرا مباشرة على واتساب أو هاتفياً وسنساعدك فوراً."
                subtitleEn="Message or call Refira Support directly for instant onboarding help."
                whatsappMessage={`مرحباً دعم ريفيرا، أحتاج مساعدة أثناء التسجيل في المنصة كـ ${accountType === 'DOCTOR' ? 'دكتور / عيادة' : 'بلوجر / صانع محتوى'}.`}
              />

              <p className="text-center text-xs text-slate-500">
                {lang === 'ar' ? 'لديك حساب بالفعل؟ ' : 'Already registered? '}
                <Link to="/login" className="font-bold text-[#0F4C5C] hover:underline">
                  {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] w-full flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxSrc(null)}
              className="self-end mb-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-xs font-bold shadow"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إغلاق' : 'Close'}</span>
            </button>
            <img
              src={lightboxSrc}
              alt="Full size preview"
              className="max-h-[80vh] max-w-full rounded-2xl border border-white/20 shadow-2xl object-contain bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
