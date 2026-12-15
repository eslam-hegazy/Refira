import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Eye, History, ImagePlus, Settings2, ShieldAlert, X } from 'lucide-react';
import { Pagination } from '../../../components/ui/Pagination';
import { Skeleton, SkeletonGroup, SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { DoctorDetailsModal } from '../overview/PartnerDetailsModals';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { useAction } from '../../../lib/hooks/useAction';
import { tCurrency, tSpecialty, tStatus } from '../../../lib/i18n/labels';
import { compressImageForUpload } from '../../../lib/utils/imageCompress';
import { api, extractErrorMessage, resolveMediaUrl } from '../../../services/api/client';
import type { ApiResponse, Clinic, ClinicRiskAlert, ClinicViolation, DoctorPerformanceRow, PageResponse } from '../../../services/api/types';

export function AdminClinicsPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<ClinicRiskAlert[]>([]);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Strike modal
  const [strikeClinic, setStrikeClinic] = useState<Clinic | null>(null);
  const [strikeReason, setStrikeReason] = useState('');
  const [strikeBookingId, setStrikeBookingId] = useState('');
  const [forceComplete, setForceComplete] = useState(false);

  // Full Admin Edit / Verify clinic modal
  const [editClinic, setEditClinic] = useState<Clinic | null>(null);
  const [editName, setEditName] = useState('');
  const [editSpecialty, setEditSpecialty] = useState('DERMATOLOGY');
  const [editCity, setEditCity] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editLocationUrl, setEditLocationUrl] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAdditionalPhones, setEditAdditionalPhones] = useState('');
  const [editStatus, setEditStatus] = useState<Clinic['status']>('ACTIVE');
  const [editAcceptingBookings, setEditAcceptingBookings] = useState(true);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [verifyClinic, setVerifyClinic] = useState(false);
  const [uploadingClinicImg, setUploadingClinicImg] = useState(false);

  // Violations history modal
  const [historyClinic, setHistoryClinic] = useState<Clinic | null>(null);
  const [violations, setViolations] = useState<ClinicViolation[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Full Clinic Details + Performance modal
  const [detailsDoctor, setDetailsDoctor] = useState<DoctorPerformanceRow | null>(null);
  const [loadingDetailsId, setLoadingDetailsId] = useState<number | null>(null);

  const openClinicDetails = async (c: Clinic) => {
    if (loadingDetailsId !== null) return;
    setLoadingDetailsId(c.id);
    try {
      const res = await api.get<ApiResponse<DoctorPerformanceRow>>(`/api/v1/admin/analytics/doctors/by-clinic/${c.id}`);
      if (res.data.data) {
        setDetailsDoctor(res.data.data);
        return;
      }
    } catch {
      // fall back to basic clinic fields below
    } finally {
      setLoadingDetailsId(null);
    }
    setDetailsDoctor({
      userId: c.ownerUserId,
      clinicId: c.id,
      doctorName: c.name,
      email: '',
      whatsappPhone: c.phone ?? null,
      clinicName: c.name,
      specialty: c.specialty,
      city: c.city,
      address: c.address ?? null,
      locationUrl: c.locationUrl ?? null,
      imageUrl: c.imageUrl ?? null,
      licenseNumber: c.licenseNumber ?? null,
      verificationDocUrl: c.verificationDocUrl ?? null,
      multiDoctor: Boolean(c.multiDoctor),
      clinicDoctorsJson: c.clinicDoctorsJson ?? null,
      clinicStatus: c.status,
      userStatus: c.status,
      activeOffersCount: 0,
      totalBookings: 0,
      completedVisits: 0,
      grossRevenue: 0,
      platformFeesGenerated: 0,
      totalSettled: 0,
      currentDebt: c.currentDebt,
      creditLimit: c.creditLimit,
      strikesCount: c.strikesCount,
    });
  };

  const [err, setErr] = useState('');

  const load = useCallback(
    (showSkeleton = false) => {
      if (showSkeleton) setLoading(true);
      api
        .get<ApiResponse<PageResponse<Clinic>>>('/api/v1/admin/clinics', {
          params: { page, size: 10 },
        })
        .then((r) => {
          const data = r.data.data;
          setClinics(data.content);
          setTotalPages(data.totalPages);
          setTotalElements(data.totalElements);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
      api.get<ApiResponse<ClinicRiskAlert[]>>('/api/v1/admin/clinics/risk-alerts').then((r) => setAlerts(r.data.data)).catch(() => {});
    },
    [page]
  );

  useEffect(() => {
    load(true);
  }, [load]);

  const [runSubmitStrike, submittingStrike] = useAction(async () => {
    if (!strikeClinic) return;
    setErr('');
    try {
      await api.post(`/api/v1/admin/clinics/${strikeClinic.id}/violations`, {
        reason: strikeReason,
        bookingId: strikeBookingId ? Number(strikeBookingId) : undefined,
        forceCompleteBooking: Boolean(strikeBookingId) && forceComplete,
      });
      setStrikeClinic(null);
      setStrikeReason('');
      setStrikeBookingId('');
      setForceComplete(false);
      load(false);
    } catch (ex) {
      setErr(extractErrorMessage(ex));
    }
  });

  const submitStrike = (e: React.FormEvent) => {
    e.preventDefault();
    void runSubmitStrike();
  };

  const uploadAdminClinicPhoto = async (file: File | undefined) => {
    if (!file || uploadingClinicImg) return;
    setUploadingClinicImg(true);
    setErr('');
    try {
      const prepared = await compressImageForUpload(file);
      const form = new FormData();
      form.append('file', prepared);
      const res = await api.post<ApiResponse<{ url: string }>>('/api/v1/uploads/clinic-photos', form);
      setEditImageUrl(res.data.data.url);
    } catch (ex) {
      setErr(extractErrorMessage(ex));
    } finally {
      setUploadingClinicImg(false);
    }
  };

  const [runSubmitEdit, submittingEdit] = useAction(async () => {
    if (!editClinic) return;
    setErr('');
    try {
      await api.patch(`/api/v1/admin/clinics/${editClinic.id}`, {
        name: editName.trim() || undefined,
        specialty: editSpecialty || undefined,
        city: editCity.trim() || undefined,
        address: editAddress,
        locationUrl: editLocationUrl,
        imageUrl: editImageUrl.trim() || undefined,
        phone: editPhone,
        additionalPhones: editAdditionalPhones,
        status: editStatus,
        acceptingBookings: editAcceptingBookings,
        licenseNumber: licenseNumber,
        creditLimit: creditLimit !== '' ? Number(creditLimit) : undefined,
        verify: verifyClinic || undefined,
      });
      setEditClinic(null);
      load(false);
    } catch (ex) {
      setErr(extractErrorMessage(ex));
    }
  });

  const submitEditClinic = (e: React.FormEvent) => {
    e.preventDefault();
    void runSubmitEdit();
  };

  const openHistory = async (c: Clinic) => {
    setHistoryClinic(c);
    setViolations([]);
    setLoadingHistory(true);
    try {
      const res = await api.get<ApiResponse<ClinicViolation[]>>(`/api/v1/admin/clinics/${c.id}/violations`);
      setViolations(res.data.data ?? []);
    } catch {
      setViolations([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const toggleStatus = async (clinic: Clinic) => {
    if (togglingId === clinic.id) return;
    setTogglingId(clinic.id);
    try {
      const next = clinic.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
      await api.patch(`/api/v1/admin/clinics/${clinic.id}`, { status: next });
      load(false);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-[#0F4C5C]">
        {lang === 'ar' ? 'العيادات ونظام المخالفات (Strikes)' : 'Clinics & Anti-Bypass Strikes'}
      </h1>

      {/* Anti-Bypass Risk Alerts */}
      {alerts.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-rose-800 font-extrabold text-sm">
            <AlertTriangle className="w-5 h-5" />
            <span>
              {lang === 'ar'
                ? `تنبيهات Anti-Bypass (${alerts.length} عيادة تجاوزت نسبة الإلغاء/عدم الحضور)`
                : `Anti-Bypass Risk Alerts (${alerts.length} clinic(s) above threshold)`}
            </span>
          </div>
          <div className="grid gap-2">
            {alerts.map((a) => (
              <div key={a.clinicId} className="bg-white rounded-xl p-3 border border-rose-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <strong className="text-slate-900">{a.clinicName}</strong> (#{a.clinicId}) —{' '}
                  <span className="text-rose-700 font-bold">{a.riskRatePercent}%</span> ({a.noShowOrCancelledCount}/{a.totalBookings} NO_SHOW/CANCELLED, threshold {a.thresholdPercent}%)
                </div>
                <span className="font-bold text-slate-600">Strikes: {a.strikesCount}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonList rows={4} withAction />
      ) : (
        <div className="space-y-4 rf-fade-in">
          <div className="grid gap-3">
            {clinics.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-extrabold text-slate-900">{c.name}</h3>
                  <StatusBadge status={c.status} />
                  {c.strikesCount > 0 && (
                    <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">
                      {lang === 'ar' ? `مخالفات: ${c.strikesCount}` : `Strikes: ${c.strikesCount}`}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  {tSpecialty(c.specialty, lang)} • {c.city} • {lang === 'ar' ? 'المديونية:' : 'Debt:'} <strong>{c.currentDebt}</strong> / {c.creditLimit} {cur}
                  {c.licenseNumber ? ` • ${lang === 'ar' ? 'ترخيص:' : 'License:'} ${c.licenseNumber}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <LoadingButton
                  type="button"
                  loading={loadingDetailsId === c.id}
                  onClick={() => void openClinicDetails(c)}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#0F4C5C] text-[#0F4C5C] text-xs font-extrabold"
                >
                  <Eye className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'التفاصيل والإحصائيات' : 'Details & Stats'}</span>
                </LoadingButton>
                <button
                  type="button"
                  onClick={() => {
                    setEditClinic(c);
                    setEditName(c.name);
                    setEditSpecialty(c.specialty || 'DERMATOLOGY');
                    setEditCity(c.city || '');
                    setEditAddress(c.address ?? '');
                    setEditLocationUrl(c.locationUrl ?? '');
                    setEditImageUrl(c.imageUrl ?? '');
                    setEditPhone(c.phone ?? '');
                    setEditAdditionalPhones(c.additionalPhones ?? '');
                    setEditStatus(c.status);
                    setEditAcceptingBookings(c.acceptingBookings);
                    setLicenseNumber(c.licenseNumber ?? '');
                    setCreditLimit(String(c.creditLimit));
                    setVerifyClinic(false);
                    setErr('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold"
                >
                  <Settings2 className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تعديل كل بيانات العيادة' : 'Edit All Clinic Data'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStrikeClinic(c);
                    setStrikeReason('');
                    setStrikeBookingId('');
                    setForceComplete(false);
                    setErr('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold"
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تسجيل مخالفة' : 'Issue Strike'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openHistory(c)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  <History className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'السجل' : 'History'}</span>
                </button>
                <LoadingButton
                  type="button"
                  loading={togglingId === c.id}
                  loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                  onClick={() => void toggleStatus(c)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
                >
                  {c.status === 'SUSPENDED' ? (lang === 'ar' ? 'إعادة تفعيل' : 'Reactivate') : (lang === 'ar' ? 'إيقاف' : 'Suspend')}
                </LoadingButton>
              </div>
            </div>
          ))}
            {clinics.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                {lang === 'ar' ? 'لا توجد عيادات مسجلة حالياً' : 'No clinics found'}
              </div>
            )}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            onPageChange={setPage}
            loading={loading}
          />
        </div>
      )}

      {/* Issue Strike Modal */}
      {strikeClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C]">
                {lang === 'ar' ? `تسجيل مخالفة — ${strikeClinic.name}` : `Issue Strike — ${strikeClinic.name}`}
              </h3>
              <button type="button" onClick={() => setStrikeClinic(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitStrike} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'سبب المخالفة' : 'Violation Reason'}
                </label>
                <textarea required rows={2} value={strikeReason} onChange={(e) => setStrikeReason(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'رقم الحجز (Booking ID — اختياري)' : 'Booking ID (optional)'}
                </label>
                <input type="number" value={strikeBookingId} onChange={(e) => setStrikeBookingId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              {strikeBookingId && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input type="checkbox" checked={forceComplete} onChange={(e) => setForceComplete(e.target.checked)} className="w-4 h-4 accent-[#0F4C5C]" />
                  <span>{lang === 'ar' ? 'تحويل الحجز إلى FORCE_COMPLETED لحماية عمولة البلوجر' : 'Force-complete booking to protect blogger commission'}</span>
                </label>
              )}
              {err && <p className="text-xs font-bold text-rose-600">{err}</p>}
              <LoadingButton
                type="submit"
                loading={submittingStrike}
                loadingText={lang === 'ar' ? 'جاري التسجيل...' : 'Submitting...'}
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-extrabold"
              >
                {lang === 'ar' ? 'تأكيد تسجيل المخالفة' : 'Confirm Strike'}
              </LoadingButton>
            </form>
          </div>
        </div>
      )}

      {/* Full Admin Edit Clinic Modal */}
      {editClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60" onClick={() => setEditClinic(null)}>
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-[#0F4C5C]">
                  {lang === 'ar' ? `تعديل بيانات العيادة — ${editClinic.name}` : `Edit Clinic — ${editClinic.name}`}
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'ar' ? 'يمكنك تصحيح أو تعديل جميع بيانات العيادة وحالتها والحد الائتماني' : 'Update any clinic field, status, photo, or credit limit'}
                </p>
              </div>
              <button type="button" onClick={() => setEditClinic(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitEditClinic} className="space-y-4 text-xs">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'اسم العيادة *' : 'Clinic Name *'}</label>
                  <input required value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'التخصص' : 'Specialty'}</label>
                  <select value={editSpecialty} onChange={(e) => setEditSpecialty(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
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
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'المدينة / المحافظة' : 'City'}</label>
                  <input value={editCity} onChange={(e) => setEditCity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'العنوان بالتفصيل' : 'Address'}</label>
                  <input value={editAddress} onChange={(e) => setEditAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'رقم الهاتف الأساسي' : 'Primary Phone'}</label>
                  <input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'أرقام إضافية (مفصولة بفاصلة)' : 'Additional Phones (comma-separated)'}</label>
                  <input value={editAdditionalPhones} onChange={(e) => setEditAdditionalPhones(e.target.value)} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'رابط خرائط جوجل (Google Maps URL)' : 'Google Maps URL'}</label>
                  <input value={editLocationUrl} onChange={(e) => setEditLocationUrl(e.target.value)} dir="ltr" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'رقم الترخيص الطبي' : 'License Number'}</label>
                  <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'الحد الائتماني (EGP)' : 'Credit Limit (EGP)'}</label>
                  <input type="number" min="0" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{lang === 'ar' ? 'حالة العيادة' : 'Clinic Status'}</label>
                  <select value={editStatus} onChange={(e) => setEditStatus(e.target.value as Clinic['status'])} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-bold">
                    <option value="ACTIVE">{lang === 'ar' ? 'نشطة ومفعّلة (ACTIVE)' : 'ACTIVE'}</option>
                    <option value="PENDING_APPROVAL">{lang === 'ar' ? 'بانتظار التفعيل (PENDING_APPROVAL)' : 'PENDING_APPROVAL'}</option>
                    <option value="RESTRICTED">{lang === 'ar' ? 'مقيّدة (RESTRICTED)' : 'RESTRICTED'}</option>
                    <option value="SUSPENDED">{lang === 'ar' ? 'موقوفة (SUSPENDED)' : 'SUSPENDED'}</option>
                    <option value="ARCHIVED">{lang === 'ar' ? 'مؤرشفة (ARCHIVED)' : 'ARCHIVED'}</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <label className="flex items-center gap-2 font-bold text-slate-800 bg-slate-50 border border-slate-200 px-3 py-2.5 rounded-xl w-full cursor-pointer">
                    <input type="checkbox" checked={editAcceptingBookings} onChange={(e) => setEditAcceptingBookings(e.target.checked)} className="w-4 h-4 accent-[#0F4C5C]" />
                    <span>{lang === 'ar' ? 'تستقبل حجوزات جديدة حالياً' : 'Accepting New Bookings'}</span>
                  </label>
                </div>
              </div>

              {/* Clinic Photo Upload / URL */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-3">
                {editImageUrl && (
                  <img src={resolveMediaUrl(editImageUrl)} alt={editName} className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white" />
                )}
                <div className="flex-1 min-w-[200px] space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C] font-extrabold cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    <span>{uploadingClinicImg ? (lang === 'ar' ? 'جاري رفع الصورة...' : 'Uploading...') : (lang === 'ar' ? 'رفع صورة جديدة للعيادة' : 'Upload New Clinic Photo')}</span>
                    <input type="file" accept="image/*" disabled={uploadingClinicImg} className="hidden" onChange={(e) => void uploadAdminClinicPhoto(e.target.files?.[0])} />
                  </label>
                  <input
                    value={editImageUrl}
                    onChange={(e) => setEditImageUrl(e.target.value)}
                    placeholder="https://... or /api/v1/uploads/..."
                    dir="ltr"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px] font-mono"
                  />
                </div>
              </div>

              {editClinic.status === 'PENDING_APPROVAL' && (
                <label className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 p-3 rounded-xl cursor-pointer">
                  <input type="checkbox" checked={verifyClinic} onChange={(e) => setVerifyClinic(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                  <span>{lang === 'ar' ? 'توثيق العيادة وتفعيلها الآن' : 'Mark clinic verified & activate'}</span>
                </label>
              )}
              {err && <p className="text-xs font-bold text-rose-600">{err}</p>}
              <LoadingButton
                type="submit"
                loading={submittingEdit}
                loadingText={lang === 'ar' ? 'جاري الحفظ...' : 'Saving...'}
                className="w-full py-2.5 rounded-xl bg-[#0F4C5C] text-white font-extrabold"
              >
                {lang === 'ar' ? 'حفظ' : 'Save'}
              </LoadingButton>
            </form>
          </div>
        </div>
      )}

      {/* Violations History Modal */}
      {historyClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C]">
                {lang === 'ar' ? `سجل المخالفات — ${historyClinic.name}` : `Violations — ${historyClinic.name}`}
              </h3>
              <button type="button" onClick={() => setHistoryClinic(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {loadingHistory ? (
              <SkeletonGroup className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton className="h-3.5 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                ))}
              </SkeletonGroup>
            ) : (
              <div className="space-y-2 rf-fade-in">
                {violations.map((v) => (
                  <div key={v.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-rose-700">
                        {lang === 'ar' ? `مخالفة #${v.strikeNumber} — ${tStatus(v.actionTaken, lang)}` : `Strike #${v.strikeNumber} — ${tStatus(v.actionTaken, lang)}`}
                      </span>
                      <span className="text-slate-400">{new Date(v.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}</span>
                    </div>
                    <p className="text-slate-700">{v.reason}</p>
                    {v.bookingId && <p className="text-slate-500">Booking ID: #{v.bookingId}</p>}
                  </div>
                ))}
                {violations.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-6">
                    {lang === 'ar' ? 'لا توجد مخالفات مسجلة على هذه العيادة' : 'No violations recorded'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {detailsDoctor && (
        <DoctorDetailsModal doctor={detailsDoctor} lang={lang} onClose={() => setDetailsDoctor(null)} />
      )}
    </div>
  );
}
