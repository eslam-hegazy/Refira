import { useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileText,
  KeyRound,
  Layers,
  MapPin,
  Megaphone,
  MessageCircle,
  Stethoscope,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthContext';
import { AuthImage } from '../../../components/common/AuthImage';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { LoadingButton } from '../../../components/ui/Spinner';
import {
  parseDoctors,
  tCity,
  tCurrency,
  tExpectedBookings,
  tPlatform,
  tSpecialty,
  type Lang,
} from '../../../lib/i18n/labels';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type { ApiResponse, BloggerPerformanceRow, DoctorPerformanceRow } from '../../../services/api/types';

function SoftDeleteUserSection({
  userId,
  fullName,
  lang,
  onDeleted,
}: {
  userId: number;
  fullName: string;
  lang: Lang;
  onDeleted: () => void;
}) {
  const { user } = useAuth();
  const ar = lang === 'ar';
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState('');

  if (user?.role !== 'SUPER_ADMIN') return null;

  const handleDelete = async () => {
    if (deleting) return;
    const ok = window.confirm(
      ar
        ? `هل أنت متأكد من حذف/إخفاء "${fullName}" من لوحة التحكم؟ ستظل بياناته محفوظة في قاعدة البيانات للأرشفة.`
        : `Hide "${fullName}" from the dashboard? All records remain preserved in the database.`
    );
    if (!ok) return;
    setDeleting(true);
    setErr('');
    try {
      await api.delete(`/api/v1/admin/users/${userId}`);
      onDeleted();
      window.location.reload();
    } catch (e) {
      setErr(extractErrorMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5">
        <p className="text-xs font-extrabold text-rose-900">
          {ar ? 'حذف / إخفاء الحساب من لوحة التحكم (سوبر أدمن فقط)' : 'Hide / Soft-Delete Account (Super Admin Only)'}
        </p>
        <p className="text-[11px] text-rose-800/80">
          {ar
            ? 'يُخفي الحساب والعيادة من قدامك ويوقف دخوله، مع بقاء كل السجلات محفوظة في قاعدة البيانات.'
            : 'Hides the user from the dashboard and disables login while keeping all database records intact.'}
        </p>
        {err && <p className="text-xs font-bold text-rose-700">{err}</p>}
      </div>
      <LoadingButton
        type="button"
        loading={deleting}
        loadingText={ar ? 'جاري الإخفاء...' : 'Hiding...'}
        onClick={() => void handleDelete()}
        className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shrink-0"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>{ar ? 'حذف / إخفاء الحساب' : 'Hide Account'}</span>
      </LoadingButton>
    </section>
  );
}

function BloggerTierControlSection({
  userId,
  initialTier,
  lang,
}: {
  userId: number;
  initialTier: number;
  lang: Lang;
}) {
  const ar = lang === 'ar';
  const [tier, setTier] = useState<number>(initialTier || 1);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const changeTier = async (nextTier: number) => {
    if (saving || nextTier === tier) return;
    setSaving(true);
    setNotice(null);
    try {
      await api.patch(`/api/v1/admin/users/${userId}/tier`, { commissionTier: nextTier });
      setTier(nextTier);
      setNotice({
        type: 'ok',
        text: ar ? `تم تحديث مستوى البلوجر إلى Level ${nextTier} بنجاح ✓` : `Updated blogger tier to Level ${nextTier} ✓`,
      });
    } catch (e) {
      setNotice({ type: 'err', text: extractErrorMessage(e) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-indigo-900">
          <Layers className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold">
            {ar ? 'مستوى عمولة البلوجر (تحكم الأدمن فقط)' : 'Blogger Commission Tier (Admin Only)'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((lvl) => (
            <button
              key={lvl}
              type="button"
              disabled={saving}
              onClick={() => void changeTier(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                tier === lvl
                  ? 'bg-indigo-700 text-white shadow-sm'
                  : 'bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              {ar ? `ليفل ${lvl}` : `Level ${lvl}`}
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-indigo-800/80">
        {ar
          ? 'ليفل 1 = كامل العمولة (مؤسسين) • ليفل 2 = أقل بدرجة صامتة • ليفل 3 = أقل بدرجتين صامتتين'
          : 'L1 = Full rate (Founding) • L2 = -1 silent step • L3 = -2 silent steps'}
      </p>
      {notice && (
        <p className={`text-xs font-bold ${notice.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
          {notice.text}
        </p>
      )}
    </section>
  );
}

function TempPasswordResetSection({
  userId,
  fullName,
  email,
  whatsappPhone,
  lang,
}: {
  userId: number;
  fullName: string;
  email: string;
  whatsappPhone?: string | null;
  lang: Lang;
}) {
  const ar = lang === 'ar';
  const [resetting, setResetting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');
  const [newEmail, setNewEmail] = useState(email);
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingEmail || !newEmail.trim()) return;
    setSavingEmail(true);
    setEmailMsg(null);
    try {
      await api.patch(`/api/v1/admin/users/${userId}/email`, { email: newEmail.trim() });
      setEmailMsg({
        type: 'ok',
        text: ar ? 'تم تحديث البريد الإلكتروني بنجاح ✓' : 'Email updated successfully ✓',
      });
    } catch (ex) {
      setEmailMsg({ type: 'err', text: extractErrorMessage(ex) });
    } finally {
      setSavingEmail(false);
    }
  };

  const handleReset = async () => {
    if (resetting) return;
    setErr('');
    setResetting(true);
    try {
      const res = await api.post<ApiResponse<{ temporaryPassword: string }>>(
        `/api/v1/admin/users/${userId}/reset-temp-password`
      );
      setTempPassword(res.data.data.temporaryPassword);
    } catch (e) {
      setErr(extractErrorMessage(e));
    } finally {
      setResetting(false);
    }
  };

  const loginUrl = `${window.location.origin}/login`;
  const waDigits = (whatsappPhone || '').replace(/[^0-9]/g, '');
  const waPhone = waDigits.startsWith('20') ? waDigits : waDigits.startsWith('0') ? `2${waDigits}` : waDigits;
  const waMsg = tempPassword
    ? `مرحباً ${fullName}،\nتم تعيين كلمة مرور مؤقتة لحسابك في ريفيرا:\n- البريد الإلكتروني: ${email}\n- كلمة المرور المؤقتة: ${tempPassword}\n\nسجّل الدخول من هنا وسيُطلب منك اختيار كلمة مرور جديدة فور الدخول:\n${loginUrl}`
    : '';

  return (
    <div className="space-y-3">
      {/* Admin Edit Email */}
      <form onSubmit={handleChangeEmail} className="p-4 rounded-xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/20 space-y-2">
        <p className="text-xs font-extrabold text-[#0F4C5C]">
          {ar ? 'تغيير البريد الإلكتروني للحساب (Email)' : 'Change Account Email'}
        </p>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="email"
            required
            dir="ltr"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
            placeholder="clinic@example.com"
          />
          <LoadingButton
            type="submit"
            loading={savingEmail}
            loadingText={ar ? 'جاري الحفظ...' : 'Saving...'}
            className="px-3.5 py-2 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold shrink-0"
          >
            {ar ? 'حفظ الإيميل الجديد' : 'Update Email'}
          </LoadingButton>
        </div>
        {emailMsg && (
          <p className={`text-xs font-bold ${emailMsg.type === 'ok' ? 'text-emerald-700' : 'text-rose-600'}`}>
            {emailMsg.text}
          </p>
        )}
      </form>

      <section className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-900">
          <KeyRound className="w-4 h-4 shrink-0" />
          <span className="text-xs font-extrabold">
            {ar ? 'إصدار كلمة مرور مؤقتة (في حالة نسيان كلمة المرور)' : 'Issue Temporary Password (Forgot Password)'}
          </span>
        </div>
        <LoadingButton
          type="button"
          loading={resetting}
          loadingText={ar ? 'جاري الإصدار...' : 'Generating...'}
          onClick={() => void handleReset()}
          className="px-3 py-1.5 rounded-lg bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>{ar ? 'تعيين باسورد مؤقت' : 'Generate Temp Password'}</span>
        </LoadingButton>
      </div>

      {err && <p className="text-xs font-bold text-rose-600">{err}</p>}

      {tempPassword && (
        <div className="p-3 rounded-xl bg-white border border-amber-300 space-y-2 rf-fade-in">
          <p className="text-xs font-bold text-emerald-800">
            {ar
              ? 'تم تعيين كلمة مرور مؤقتة بنجاح — سيُطلب من المستخدم تغييرها فور تسجيل الدخول:'
              : 'Temporary password issued — user will be forced to change it on login:'}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm font-black bg-amber-100 text-amber-950 px-3 py-1 rounded-lg select-all">
              {tempPassword}
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`Email: ${email}\nTemporary Password: ${tempPassword}\nLogin: ${loginUrl}`);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (ar ? 'تم النسخ' : 'Copied') : ar ? 'نسخ البيانات' : 'Copy'}</span>
              </button>
              {waPhone && (
                <a
                  href={`https://wa.me/${waPhone}?text=${encodeURIComponent(waMsg)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{ar ? 'إرسال على واتساب' : 'Send via WhatsApp'}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
      </section>
    </div>
  );
}

function MetricBox({ label, value, tone = 'slate' }: { label: string; value: string; tone?: 'slate' | 'emerald' | 'teal' | 'rose' | 'amber' }) {
  const toneClass = {
    slate: 'bg-slate-50 border-slate-200 text-slate-900',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    teal: 'bg-[#EAF4F6] border-[#0F4C5C]/20 text-[#0F4C5C]',
    rose: 'bg-rose-50 border-rose-200 text-rose-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
  }[tone];

  return (
    <div className={`p-3 rounded-xl border ${toneClass}`}>
      <p className="text-[11px] font-bold opacity-80">{label}</p>
      <p className="text-sm font-black mt-1">{value}</p>
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value?: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-b-0">
      <span className="text-xs font-bold text-slate-500 shrink-0">{label}</span>
      <span className={`text-xs font-bold text-slate-900 text-end break-all ${mono ? 'font-mono' : ''}`}>
        {value !== undefined && value !== null && value !== '' ? value : '—'}
      </span>
    </div>
  );
}

export function DoctorDetailsModal({
  doctor,
  lang,
  onClose,
}: {
  doctor: DoctorPerformanceRow;
  lang: Lang;
  onClose: () => void;
}) {
  const ar = lang === 'ar';
  const cur = tCurrency(lang);
  const [openingPdf, setOpeningPdf] = useState(false);
  const clinicDocs = parseDoctors(doctor.clinicDoctorsJson ?? undefined);
  const waUrl = doctor.whatsappPhone ? `https://wa.me/2${doctor.whatsappPhone.replace(/^\+?2/, '')}` : null;

  const openVerificationPdf = async () => {
    if (!doctor.verificationDocUrl || openingPdf) return;
    setOpeningPdf(true);
    try {
      const res = await api.get<Blob>(doctor.verificationDocUrl, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // handled silently
    } finally {
      setOpeningPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white z-10 flex items-center justify-between gap-3 p-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            {doctor.imageUrl ? (
              <img src={resolveMediaUrl(doctor.imageUrl)} alt={doctor.clinicName || doctor.doctorName} className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0" />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center shrink-0">
                <Building2 className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-[#0F4C5C] text-base truncate">{doctor.clinicName || doctor.doctorName}</h3>
                <StatusBadge status={doctor.clinicStatus || doctor.userStatus} />
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>{doctor.doctorName}</span>
                {doctor.specialty && <span>• {tSpecialty(doctor.specialty, lang)}</span>}
                {doctor.city && <span>• {tCity(doctor.city, lang)}</span>}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Performance & Financial Stats */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold text-[#0F4C5C]">
              {ar ? 'الإحصائيات والدخل والتسويات' : 'Performance, Revenue & Billing'}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <MetricBox
                label={ar ? 'إجمالي الإيراد' : 'Gross Revenue'}
                value={`${Number(doctor.grossRevenue || 0).toLocaleString()} ${cur}`}
                tone="emerald"
              />
              <MetricBox
                label={ar ? 'ربح المنصة' : 'Platform Fees'}
                value={`${Number(doctor.platformFeesGenerated || 0).toLocaleString()} ${cur}`}
                tone="teal"
              />
              <MetricBox
                label={ar ? 'إجمالي المسدد' : 'Total Settled'}
                value={`${Number(doctor.totalSettled || 0).toLocaleString()} ${cur}`}
                tone="slate"
              />
              <MetricBox
                label={ar ? 'المديونية الحالية' : 'Current Debt'}
                value={`${Number(doctor.currentDebt || 0).toLocaleString()} / ${Number(doctor.creditLimit || 0).toLocaleString()} ${cur}`}
                tone={Number(doctor.currentDebt || 0) > 0 ? 'rose' : 'slate'}
              />
              <MetricBox
                label={ar ? 'إجمالي الحجوزات' : 'Total Bookings'}
                value={`${doctor.totalBookings}`}
                tone="teal"
              />
              <MetricBox
                label={ar ? 'الزيارات المكتملة' : 'Completed Visits'}
                value={`${doctor.completedVisits}`}
                tone="emerald"
              />
              <MetricBox
                label={ar ? 'العروض النشطة' : 'Active Offers'}
                value={`${doctor.activeOffersCount}`}
                tone="amber"
              />
              <MetricBox
                label={ar ? 'المخالفات (Strikes)' : 'Strikes'}
                value={`${doctor.strikesCount}`}
                tone={doctor.strikesCount > 0 ? 'rose' : 'slate'}
              />
            </div>
          </section>

          {/* Profile Details */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold text-[#0F4C5C]">
              {ar ? 'بيانات الدكتور والعيادة' : 'Doctor & Clinic Details'}
            </h4>
            <div className="rounded-xl border border-slate-200 px-4">
              <InfoRow label={ar ? 'اسم الدكتور' : 'Doctor Name'} value={doctor.doctorName} />
              <InfoRow label={ar ? 'اسم العيادة' : 'Clinic Name'} value={doctor.clinicName} />
              <InfoRow label={ar ? 'البريد الإلكتروني' : 'Email'} value={doctor.email} mono />
              <InfoRow
                label={ar ? 'رقم الواتساب' : 'WhatsApp'}
                mono
                value={
                  waUrl ? (
                    <a href={waUrl} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                      {doctor.whatsappPhone}
                    </a>
                  ) : (
                    doctor.whatsappPhone
                  )
                }
              />
              <InfoRow label={ar ? 'التخصص' : 'Specialty'} value={doctor.specialty ? tSpecialty(doctor.specialty, lang) : undefined} />
              <InfoRow label={ar ? 'المدينة' : 'City'} value={doctor.city ? tCity(doctor.city, lang) : undefined} />
              <InfoRow label={ar ? 'العنوان' : 'Address'} value={doctor.address} />
              <InfoRow
                label={ar ? 'الموقع على الخريطة' : 'Google Maps'}
                value={
                  doctor.locationUrl ? (
                    <a
                      href={doctor.locationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#0F4C5C] hover:underline"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{ar ? 'فتح الخريطة' : 'Open Map'}</span>
                    </a>
                  ) : undefined
                }
              />
              <InfoRow label={ar ? 'رقم الترخيص الطبي / النقابة' : 'License / Syndicate No.'} value={doctor.licenseNumber} mono />
              <InfoRow label={ar ? 'كود الدعوة' : 'Invite Code'} value={doctor.inviteCode} mono />
            </div>
          </section>

          <TempPasswordResetSection
            userId={doctor.userId}
            fullName={doctor.doctorName}
            email={doctor.email}
            whatsappPhone={doctor.whatsappPhone}
            lang={lang}
          />

          <SoftDeleteUserSection
            userId={doctor.userId}
            fullName={doctor.doctorName}
            lang={lang}
            onDeleted={onClose}
          />

          {/* Multi-Doctor Roster (with each added doctor's National ID card) */}
          {clinicDocs.length > 0 && (
            <section className="space-y-2.5">
              <h4 className="text-xs font-extrabold text-[#0F4C5C] flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                <span>{ar ? `أطباء العيادة المضافين (${clinicDocs.length})` : `Added Clinic Doctors (${clinicDocs.length})`}</span>
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {clinicDocs.map((d, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/15 space-y-2">
                    <div className="flex items-center gap-2.5">
                      {d.photoUrl && (
                        <img
                          src={resolveMediaUrl(d.photoUrl)}
                          alt={d.name}
                          className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <p className="text-xs font-black text-[#0F4C5C]">{d.name}</p>
                        {d.title && <p className="text-[11px] text-slate-600">{d.title}</p>}
                      </div>
                    </div>
                    {(d.idCardUrl || d.idCardBackUrl) && (
                      <div className="grid grid-cols-2 gap-2">
                        {d.idCardUrl && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500">{ar ? 'وش البطاقة' : 'ID Front'}</span>
                            <AuthImage
                              src={d.idCardUrl}
                              alt={`${d.name} ID Front`}
                              className="w-full h-28 object-contain rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                        )}
                        {d.idCardBackUrl && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500">{ar ? 'ضهر البطاقة' : 'ID Back'}</span>
                            <AuthImage
                              src={d.idCardBackUrl}
                              alt={`${d.name} ID Back`}
                              className="w-full h-28 object-contain rounded-lg border border-slate-200 bg-white"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Clinic Owner National ID Card (Front & Back) */}
          {(doctor.idCardFrontUrl || doctor.idCardBackUrl || doctor.ownerIdCardUrl) && (
            <section className="space-y-2">
              <h4 className="text-xs font-extrabold text-amber-900">
                {ar ? 'البطاقة الشخصية لصاحب العيادة (وش وضهر)' : 'Clinic Owner National ID Card (Front & Back)'}
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {(doctor.idCardFrontUrl || doctor.ownerIdCardUrl) && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-800">{ar ? 'وش البطاقة (Front)' : 'ID Front'}</span>
                    <AuthImage
                      src={(doctor.idCardFrontUrl || doctor.ownerIdCardUrl)!}
                      alt={`${doctor.doctorName} ID Front`}
                      className="w-full max-h-56 object-contain rounded-xl border border-amber-200 bg-amber-50/30"
                    />
                  </div>
                )}
                {doctor.idCardBackUrl && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-800">{ar ? 'ضهر البطاقة (Back)' : 'ID Back'}</span>
                    <AuthImage
                      src={doctor.idCardBackUrl}
                      alt={`${doctor.doctorName} ID Back`}
                      className="w-full max-h-56 object-contain rounded-xl border border-amber-200 bg-amber-50/30"
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Clinic Verification Document */}
          {doctor.verificationDocUrl && (
            <section className="space-y-2">
              <h4 className="text-xs font-extrabold text-[#0F4C5C]">
                {ar ? 'أوراق إثبات العيادة (الترخيص / الكارنيه)' : 'Clinic Verification Document'}
              </h4>
              {doctor.verificationDocUrl.endsWith('.pdf') ? (
                <LoadingButton
                  loading={openingPdf}
                  loadingText={ar ? 'جاري فتح الملف...' : 'Opening PDF...'}
                  onClick={() => void openVerificationPdf()}
                  className="px-4 py-2.5 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-extrabold"
                >
                  <FileText className="w-4 h-4" />
                  <span>{ar ? 'فتح ملف PDF لإثبات العيادة' : 'Open Verification PDF'}</span>
                </LoadingButton>
              ) : (
                <AuthImage
                  src={doctor.verificationDocUrl}
                  alt={doctor.clinicName || doctor.doctorName}
                  className="w-full max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-50"
                />
              )}
            </section>
          )}
        </div>

        <div className="sticky bottom-0 bg-white flex flex-wrap justify-between gap-2 p-4 border-t border-slate-100">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{ar ? 'تواصل واتساب' : 'WhatsApp'}</span>
            </a>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold"
          >
            {ar ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BloggerDetailsModal({
  blogger,
  lang,
  onClose,
}: {
  blogger: BloggerPerformanceRow;
  lang: Lang;
  onClose: () => void;
}) {
  const ar = lang === 'ar';
  const cur = tCurrency(lang);
  const waUrl = blogger.whatsappPhone ? `https://wa.me/2${blogger.whatsappPhone.replace(/^\+?2/, '')}` : null;

  let socials: { platform: string; url: string; followers: number }[] = [];
  if (blogger.socialAccounts) {
    try {
      const parsed = JSON.parse(blogger.socialAccounts);
      if (Array.isArray(parsed)) socials = parsed;
    } catch {
      // ignore malformed json
    }
  }

  const conversionRate =
    blogger.totalClicks > 0 ? ((blogger.completedVisits / blogger.totalClicks) * 100).toFixed(1) : '0.0';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white z-10 flex items-center justify-between gap-3 p-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <Megaphone className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-[#0F4C5C] text-base truncate">{blogger.fullName}</h3>
                <StatusBadge status={blogger.userStatus} />
              </div>
              <p className="text-xs text-slate-500 font-mono truncate">{blogger.email}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Performance & Earnings Stats */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold text-[#0F4C5C]">
              {ar ? 'التفاعلات والإحصائيات والدخل' : 'Interactions, Performance & Income'}
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <MetricBox
                label={ar ? 'إجمالي الدخل' : 'Total Earned'}
                value={`${Number(blogger.totalEarned || 0).toLocaleString()} ${cur}`}
                tone="emerald"
              />
              <MetricBox
                label={ar ? 'الرصيد المتاح' : 'Available Balance'}
                value={`${Number(blogger.availableBalance || 0).toLocaleString()} ${cur}`}
                tone="teal"
              />
              <MetricBox
                label={ar ? 'رصيد معلق / محجوز' : 'Pending / Locked'}
                value={`${(Number(blogger.pendingBalance || 0) + Number(blogger.lockedBalance || 0)).toLocaleString()} ${cur}`}
                tone="amber"
              />
              <MetricBox
                label={ar ? 'إجمالي المسحوبات' : 'Total Withdrawn'}
                value={`${Number(blogger.totalWithdrawn || 0).toLocaleString()} ${cur}`}
                tone="slate"
              />
              <MetricBox
                label={ar ? 'التفاعلات (النقرات)' : 'Total Clicks'}
                value={`${blogger.totalClicks.toLocaleString()}`}
                tone="teal"
              />
              <MetricBox
                label={ar ? 'روابط التسويق' : 'Affiliate Links'}
                value={`${blogger.activeLinksCount}`}
                tone="slate"
              />
              <MetricBox
                label={ar ? 'الحجوزات / المكتملة' : 'Bookings / Visits'}
                value={`${blogger.totalBookings} / ${blogger.completedVisits}`}
                tone="emerald"
              />
              <MetricBox
                label={ar ? 'نسبة التحويل' : 'Conversion Rate'}
                value={`${conversionRate}%`}
                tone="amber"
              />
            </div>
          </section>

          {/* Profile Details */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold text-[#0F4C5C]">
              {ar ? 'بيانات البلوجر' : 'Blogger Profile Details'}
            </h4>
            <div className="rounded-xl border border-slate-200 px-4">
              <InfoRow label={ar ? 'الاسم بالكامل' : 'Full Name'} value={blogger.fullName} />
              <InfoRow label={ar ? 'البريد الإلكتروني' : 'Email'} value={blogger.email} mono />
              <InfoRow
                label={ar ? 'رقم الواتساب' : 'WhatsApp'}
                mono
                value={
                  waUrl ? (
                    <a href={waUrl} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                      {blogger.whatsappPhone}
                    </a>
                  ) : (
                    blogger.whatsappPhone
                  )
                }
              />
              <InfoRow
                label={ar ? 'إجمالي المتابعين' : 'Total Followers'}
                value={blogger.totalFollowers > 0 ? blogger.totalFollowers.toLocaleString() : '0'}
              />
              <InfoRow
                label={ar ? 'توقع الحجوزات الشهرية' : 'Expected Monthly Bookings'}
                value={blogger.expectedMonthlyBookings ? tExpectedBookings(blogger.expectedMonthlyBookings, lang) : undefined}
              />
              <InfoRow label={ar ? 'كود الدعوة' : 'Invite Code'} value={blogger.inviteCode} mono />
              {blogger.contentBio && <InfoRow label={ar ? 'نبذة عن المحتوى' : 'Content Bio'} value={blogger.contentBio} />}
            </div>
          </section>

          <BloggerTierControlSection
            userId={blogger.userId}
            initialTier={blogger.commissionTier ?? 1}
            lang={lang}
          />

          <TempPasswordResetSection
            userId={blogger.userId}
            fullName={blogger.fullName}
            email={blogger.email}
            whatsappPhone={blogger.whatsappPhone}
            lang={lang}
          />

          <SoftDeleteUserSection
            userId={blogger.userId}
            fullName={blogger.fullName}
            lang={lang}
            onDeleted={onClose}
          />

          {/* Blogger National ID Card (Front & Back) */}
          {(blogger.idCardFrontUrl || blogger.idCardBackUrl) && (
            <section className="space-y-2">
              <h4 className="text-xs font-extrabold text-amber-900">
                {ar ? 'البطاقة الشخصية للبلوجر (وش وضهر)' : 'Blogger National ID Card (Front & Back)'}
              </h4>
              <div className="grid sm:grid-cols-2 gap-3">
                {blogger.idCardFrontUrl && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-800">{ar ? 'وش البطاقة (Front)' : 'ID Front'}</span>
                    <AuthImage
                      src={blogger.idCardFrontUrl}
                      alt={`${blogger.fullName} ID Front`}
                      className="w-full max-h-56 object-contain rounded-xl border border-amber-200 bg-amber-50/30"
                    />
                  </div>
                )}
                {blogger.idCardBackUrl && (
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-800">{ar ? 'ضهر البطاقة (Back)' : 'ID Back'}</span>
                    <AuthImage
                      src={blogger.idCardBackUrl}
                      alt={`${blogger.fullName} ID Back`}
                      className="w-full max-h-56 object-contain rounded-xl border border-amber-200 bg-amber-50/30"
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Social Accounts */}
          <section className="space-y-2">
            <h4 className="text-xs font-extrabold text-[#0F4C5C]">
              {ar ? 'حسابات السوشيال ميديا' : 'Social Media Accounts'}
            </h4>
            {socials.length > 0 ? (
              <div className="space-y-2">
                {socials.map((sa, idx) => (
                  <a
                    key={idx}
                    href={sa.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#0F4C5C] hover:bg-[#F5FAFB]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900">{tPlatform(sa.platform, lang)}</p>
                      <p className="text-[11px] text-slate-500 font-mono truncate" dir="ltr">
                        {sa.url}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-extrabold text-[#0F4C5C]">
                        {Number(sa.followers || 0).toLocaleString()} {ar ? 'متابع' : 'followers'}
                      </span>
                      <ExternalLink className="w-4 h-4 text-slate-400" />
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">
                {ar ? 'لم يتم إضافة حسابات سوشيال ميديا' : 'No social accounts linked'}
              </p>
            )}
          </section>
        </div>

        <div className="sticky bottom-0 bg-white flex flex-wrap justify-between gap-2 p-4 border-t border-slate-100">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{ar ? 'تواصل واتساب' : 'WhatsApp'}</span>
            </a>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold"
          >
            {ar ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
