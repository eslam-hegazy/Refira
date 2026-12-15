import { useCallback, useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, Copy, Eye, ExternalLink, MessageCircle, PhoneCall, Trash2, UserCheck, X } from 'lucide-react';
import { useAuth } from '../../../app/providers/AuthContext';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { useAction } from '../../../lib/hooks/useAction';
import { tCity, tPlatform, tRole, tSpecialty, tStatus, type Lang } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, LandingLead } from '../../../services/api/types';

export function AdminLeadsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const [leads, setLeads] = useState<LandingLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('');
  const [contactFilter, setContactFilter] = useState<'ALL' | 'UNCONTACTED' | 'CONTACTED'>('ALL');
  const [togglingContactId, setTogglingContactId] = useState<number | null>(null);
  const [deletingLeadId, setDeletingLeadId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [selectedLead, setSelectedLead] = useState<LandingLead | null>(null);
  const [detailsLead, setDetailsLead] = useState<LandingLead | null>(null);
  const [email, setEmail] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [creditLimit, setCreditLimit] = useState('5000');
  const [error, setError] = useState('');
  const [convertedCreds, setConvertedCreds] = useState<{ email: string; temporaryPassword: string; phone: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(
    (showSkeleton = true) => {
      if (showSkeleton) setLoading(true);
      api
        .get<ApiResponse<LandingLead[]>>('/api/v1/admin/leads', { params: filter ? { type: filter } : {} })
        .then((r) => setLeads(r.data.data ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    },
    [filter]
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const [runConvert, converting] = useAction(async () => {
    if (!selectedLead) return;
    setError('');
    try {
      const res = await api.post<ApiResponse<{ email: string; temporaryPassword: string }>>(
        `/api/v1/admin/leads/${selectedLead.id}/convert`,
        {
          email,
          licenseNumber: selectedLead.leadType === 'DOCTOR' ? licenseNumber : undefined,
          creditLimit: selectedLead.leadType === 'DOCTOR' ? Number(creditLimit) : undefined,
        }
      );
      setConvertedCreds({
        email: res.data.data.email,
        temporaryPassword: res.data.data.temporaryPassword,
        phone: selectedLead.whatsappPhone,
      });
      setSelectedLead(null);
      setEmail('');
      setLicenseNumber('');
      load(false);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  });

  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    void runConvert();
  };

  const softDeleteLead = async (lead: LandingLead) => {
    if (deletingLeadId !== null) return;
    const ok = window.confirm(
      lang === 'ar'
        ? `هل تريد حذف/إخفاء طلب "${lead.fullName}" من القائمة؟ (سيظل محفوظاً في قاعدة البيانات)`
        : `Hide lead "${lead.fullName}" from dashboard? (Preserved in database)`
    );
    if (!ok) return;
    setDeletingLeadId(lead.id);
    try {
      await api.delete(`/api/v1/admin/leads/${lead.id}`);
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
    } finally {
      setDeletingLeadId(null);
    }
  };

  const toggleContacted = async (lead: LandingLead) => {
    if (togglingContactId !== null) return;
    setTogglingContactId(lead.id);
    try {
      const next = !lead.contacted;
      await api.patch(`/api/v1/admin/leads/${lead.id}/contact`, { contacted: next });
      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id ? { ...l, contacted: next, contactedAt: next ? new Date().toISOString() : null } : l
        )
      );
    } finally {
      setTogglingContactId(null);
    }
  };

  const filteredLeads = leads.filter((l) => {
    if (contactFilter === 'CONTACTED') return Boolean(l.contacted);
    if (contactFilter === 'UNCONTACTED') return !l.contacted;
    return true;
  });
  const uncontactedCount = leads.filter((l) => !l.contacted).length;
  const contactedCount = leads.filter((l) => l.contacted).length;
  const paged = paginateSlice(filteredLeads, page, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'تسجيلات صفحة الهبوط' : 'Landing Pre-Launch Leads'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar' ? 'حوّل الدكاترة والبلوجرز المسجلين إلى حسابات مفعّلة بضغطة زر' : 'Convert registered doctors & bloggers into active accounts'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {(
              [
                ['ALL', `الكل (${leads.length})`, `All (${leads.length})`],
                ['UNCONTACTED', `لم يتم التواصل (${uncontactedCount})`, `Not Contacted (${uncontactedCount})`],
                ['CONTACTED', `تم التواصل (${contactedCount})`, `Contacted (${contactedCount})`],
              ] as const
            ).map(([key, arLabel, enLabel]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setContactFilter(key);
                  setPage(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  contactFilter === key ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lang === 'ar' ? arLabel : enLabel}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            {['', 'DOCTOR', 'BLOGGER'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilter(f);
                  setPage(0);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  filter === f ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {f === '' ? (lang === 'ar' ? 'الكل' : 'All') : tRole(f, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {convertedCreds && (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-extrabold text-emerald-800">
              {lang === 'ar' ? 'تم إنشاء الحساب بنجاح! ابعت بيانات الدخول على واتساب:' : 'Account created! Send credentials via WhatsApp:'}
            </p>
            <p className="text-sm text-emerald-900 mt-1 font-mono">
              {lang === 'ar' ? 'البريد:' : 'Email:'} {convertedCreds.email} | {lang === 'ar' ? 'كلمة المرور المؤقتة:' : 'Temp Password:'} {convertedCreds.temporaryPassword}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`Email: ${convertedCreds.email}\nPassword: ${convertedCreds.temporaryPassword}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-bold text-emerald-800"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}</span>
            </button>
            <a
              href={`https://wa.me/2${convertedCreds.phone}?text=${encodeURIComponent(
                `مرحباً بك في ريفيرا!\nبيانات الدخول للوحة التحكم:\nEmail: ${convertedCreds.email}\nPassword: ${convertedCreds.temporaryPassword}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonList rows={4} withAction />
      ) : (
        <div className="space-y-4 rf-fade-in">
          <div className="grid gap-3">
            {paged.slice.map((lead) => (
            <div key={lead.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${lead.leadType === 'DOCTOR' ? 'bg-[#EAF4F6] text-[#0F4C5C]' : 'bg-[#FEF3C7] text-[#B45309]'}`}>
                    {tRole(lead.leadType, lang)}
                  </span>
                  {lead.contacted ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {lang === 'ar' ? 'تم التواصل' : 'Contacted'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                      <Clock className="w-3.5 h-3.5" />
                      {lang === 'ar' ? 'لم يتم التواصل' : 'Not Contacted'}
                    </span>
                  )}
                  <h3 className="font-extrabold text-slate-900">{lead.fullName}</h3>
                  {lead.entityName && <span className="text-xs text-slate-500">({lead.entityName})</span>}
                </div>
                <p className="text-xs text-slate-600">
                  {lang === 'ar' ? 'واتساب:' : 'WhatsApp:'} <span className="font-mono font-bold">{lead.whatsappPhone}</span>
                  {lead.city ? ` • ${tCity(lead.city, lang)}` : ''}
                  {lead.specialtyOrNiche ? ` • ${tSpecialty(lead.specialtyOrNiche, lang)}` : ''}
                </p>
                {lead.socialAccounts?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {lead.socialAccounts.map((sa, idx) => (
                      <a
                        key={idx}
                        href={sa.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F4C5C] hover:bg-[#EAF4F6]"
                      >
                        {tPlatform(sa.platform, lang)} ({sa.followersCount.toLocaleString()})
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/2${lead.whatsappPhone.replace(/^\+?2/, '')}?text=${encodeURIComponent(
                    `مرحباً ${lead.fullName}، معك فريق ريفيرا (Refira) بخصوص تسجيلك معنا.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  title={lang === 'ar' ? 'تواصل عبر واتساب' : 'WhatsApp'}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                </a>
                <a
                  href={`tel:${lead.whatsappPhone}`}
                  title={lang === 'ar' ? 'اتصال هاتفي' : 'Call'}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#EAF4F6] hover:bg-[#0F4C5C] text-[#0F4C5C] hover:text-white text-xs font-extrabold transition-colors"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'اتصال' : 'Call'}</span>
                </a>
                <LoadingButton
                  type="button"
                  loading={togglingContactId === lead.id}
                  onClick={() => void toggleContacted(lead)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-extrabold border ${
                    lead.contacted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500 hover:text-emerald-700'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {lead.contacted
                      ? lang === 'ar' ? 'تم التواصل ✓' : 'Contacted ✓'
                      : lang === 'ar' ? 'تحديد كـ تم التواصل' : 'Mark Contacted'}
                  </span>
                </LoadingButton>
                {user?.role === 'SUPER_ADMIN' && (
                  <LoadingButton
                    type="button"
                    loading={deletingLeadId === lead.id}
                    onClick={() => void softDeleteLead(lead)}
                    className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-700 hover:text-rose-700 text-xs font-extrabold"
                    title={lang === 'ar' ? 'حذف / إخفاء الطلب (يبقى في قاعدة البيانات)' : 'Hide lead (preserved in DB)'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </LoadingButton>
                )}
                <button
                  type="button"
                  onClick={() => setDetailsLead(lead)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-300 hover:border-[#0F4C5C] text-[#0F4C5C] text-xs font-extrabold"
                >
                  <Eye className="w-4 h-4" />
                  {lang === 'ar' ? 'التفاصيل' : 'Details'}
                </button>
                {lead.converted ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">
                    <UserCheck className="w-4 h-4" />
                    {lang === 'ar' ? 'تم التحويل لحساب' : 'Converted'}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLead(lead);
                      setError('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-extrabold"
                  >
                    {lang === 'ar' ? 'تفعيل وتحويل لحساب' : 'Approve & Convert'}
                  </button>
                )}
              </div>
            </div>
          ))}
            {leads.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد تسجيلات حالياً' : 'No leads found'}
              </div>
            )}
          </div>
          <Pagination
            page={paged.page}
            totalPages={paged.totalPages}
            totalElements={paged.totalElements}
            onPageChange={setPage}
            loading={loading}
          />
        </div>
      )}

      {/* Details Modal */}
      {detailsLead && (
        <LeadDetailsModal
          lead={detailsLead}
          lang={lang}
          onClose={() => setDetailsLead(null)}
          onApprove={() => {
            setSelectedLead(detailsLead);
            setDetailsLead(null);
            setError('');
          }}
        />
      )}

      {/* Convert Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-extrabold text-[#0F4C5C]">
                {lang === 'ar' ? `تحويل ${selectedLead.fullName}` : `Convert ${selectedLead.fullName}`}
              </h3>
              <button type="button" onClick={() => setSelectedLead(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConvert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'البريد الإلكتروني للحساب' : 'Account Email'}
                </label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
              </div>
              {selectedLead.leadType === 'DOCTOR' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'رقم الترخيص / الكارنيه' : 'License Number'}
                    </label>
                    <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {lang === 'ar' ? 'الحد الائتماني (جنيه)' : 'Credit Limit (EGP)'}
                    </label>
                    <input type="number" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300" />
                  </div>
                </>
              )}
              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
              <LoadingButton
                type="submit"
                loading={converting}
                loadingText={lang === 'ar' ? 'جاري إنشاء الحساب...' : 'Creating Account...'}
                className="w-full py-3 rounded-xl bg-[#0F4C5C] text-white font-bold"
              >
                {lang === 'ar' ? 'إنشاء الحساب وتوليد كلمة مرور مؤقتة' : 'Create Account'}
              </LoadingButton>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value, mono }: { label: string; value?: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 last:border-b-0">
      <span className="text-xs font-bold text-slate-500 shrink-0">{label}</span>
      <span className={`text-sm font-bold text-slate-900 text-end break-all ${mono ? 'font-mono' : ''}`}>
        {value !== undefined && value !== null && value !== '' ? value : '—'}
      </span>
    </div>
  );
}

function LeadDetailsModal({
  lead,
  lang,
  onClose,
  onApprove,
}: {
  lead: LandingLead;
  lang: Lang;
  onClose: () => void;
  onApprove: () => void;
}) {
  const ar = lang === 'ar';
  const isDoctor = lead.leadType === 'DOCTOR';
  const registeredAt = lead.createdAt
    ? new Date(lead.createdAt).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })
    : undefined;
  const totalFollowers =
    lead.totalFollowers ?? lead.socialAccounts?.reduce((sum, s) => sum + (s.followersCount || 0), 0) ?? 0;
  const waLink = `https://wa.me/2${lead.whatsappPhone}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={onClose}>
      <div
        className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white flex items-center justify-between gap-3 p-5 border-b border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                isDoctor ? 'bg-[#EAF4F6] text-[#0F4C5C]' : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {tRole(lead.leadType, lang)}
            </span>
            <h3 className="font-extrabold text-[#0F4C5C] text-lg">{lead.fullName}</h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <section>
            <h4 className="text-xs font-extrabold text-[#0F4C5C] mb-1">
              {isDoctor ? (ar ? 'بيانات الدكتور والعيادة' : 'Doctor & Clinic Info') : ar ? 'بيانات صانع المحتوى' : 'Creator Info'}
            </h4>
            <div className="rounded-xl border border-slate-200 px-4">
              <DetailRow label={ar ? 'الاسم بالكامل' : 'Full Name'} value={lead.fullName} />
              <DetailRow
                label={isDoctor ? (ar ? 'اسم العيادة / المركز' : 'Clinic / Center Name') : ar ? 'اسم البراند / الصفحة' : 'Brand / Page Name'}
                value={lead.entityName}
              />
              <DetailRow
                label={isDoctor ? (ar ? 'التخصص' : 'Specialty') : ar ? 'مجال المحتوى' : 'Content Niche'}
                value={lead.specialtyOrNiche ? tSpecialty(lead.specialtyOrNiche, lang) : undefined}
              />
              <DetailRow label={ar ? 'المدينة' : 'City'} value={lead.city ? tCity(lead.city, lang) : undefined} />
              <DetailRow
                label={ar ? 'رقم الواتساب' : 'WhatsApp'}
                mono
                value={
                  <a href={waLink} target="_blank" rel="noreferrer" className="text-emerald-700 hover:underline">
                    {lead.whatsappPhone}
                  </a>
                }
              />
              <DetailRow label={ar ? 'تاريخ التسجيل' : 'Registered At'} value={registeredAt} />
              <DetailRow
                label={ar ? 'الموافقة على الشروط' : 'Terms Accepted'}
                value={lead.termsAccepted === false ? (ar ? 'لا' : 'No') : ar ? 'نعم' : 'Yes'}
              />
              <DetailRow label={ar ? 'رقم الطلب' : 'Request ID'} mono value={`#${lead.id}`} />
            </div>
          </section>

          {!isDoctor && (
            <section>
              <div className="flex items-center justify-between mb-1">
                <h4 className="text-xs font-extrabold text-[#0F4C5C]">{ar ? 'حسابات السوشيال ميديا' : 'Social Accounts'}</h4>
                <span className="text-xs font-extrabold text-[#B45309]">
                  {ar ? 'إجمالي المتابعين:' : 'Total followers:'} {totalFollowers.toLocaleString()}
                </span>
              </div>
              {lead.socialAccounts?.length ? (
                <div className="space-y-2">
                  {lead.socialAccounts.map((sa, idx) => (
                    <a
                      key={idx}
                      href={sa.profileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#0F4C5C] hover:bg-[#F5FAFB]"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900">{tPlatform(sa.platform, lang)}</p>
                        <p className="text-[11px] text-slate-500 font-mono truncate" dir="ltr">
                          {sa.profileUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-extrabold text-[#0F4C5C]">
                          {sa.followersCount.toLocaleString()} {ar ? 'متابع' : 'followers'}
                        </span>
                        <ExternalLink className="w-4 h-4 text-slate-400" />
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 p-3 rounded-xl bg-slate-50">
                  {ar ? 'لم يتم إضافة حسابات سوشيال' : 'No social accounts provided'}
                </p>
              )}
            </section>
          )}

          {lead.converted && (
            <section className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
              <p className="text-sm font-extrabold text-emerald-800 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4" />
                {ar ? 'تم تحويل الطلب لحساب مفعّل' : 'Converted to an active account'}
              </p>
              {lead.convertedEmail && (
                <p className="text-xs text-emerald-900 font-mono">
                  {ar ? 'البريد:' : 'Email:'} {lead.convertedEmail}
                  {lead.convertedStatus ? ` • ${tStatus(lead.convertedStatus, lang)}` : ''}
                </p>
              )}
            </section>
          )}
        </div>

        <div className="sticky bottom-0 bg-white flex flex-wrap gap-2 p-5 border-t border-slate-100">
          <a
            href={waLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
          >
            <MessageCircle className="w-4 h-4" />
            {ar ? 'تواصل واتساب' : 'WhatsApp'}
          </a>
          {!lead.converted && (
            <button
              type="button"
              onClick={onApprove}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-extrabold"
            >
              {ar ? 'تفعيل وتحويل لحساب' : 'Approve & Convert'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-extrabold"
          >
            {ar ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
