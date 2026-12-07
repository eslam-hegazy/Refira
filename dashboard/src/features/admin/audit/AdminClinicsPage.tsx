import { useEffect, useState } from 'react';
import { AlertTriangle, History, Settings2, ShieldAlert, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tSpecialty, tStatus } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, Clinic, ClinicRiskAlert, ClinicViolation, PageResponse } from '../../../services/api/types';

export function AdminClinicsPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [alerts, setAlerts] = useState<ClinicRiskAlert[]>([]);

  // Strike modal
  const [strikeClinic, setStrikeClinic] = useState<Clinic | null>(null);
  const [strikeReason, setStrikeReason] = useState('');
  const [strikeBookingId, setStrikeBookingId] = useState('');
  const [forceComplete, setForceComplete] = useState(false);

  // Edit / Verify clinic modal
  const [editClinic, setEditClinic] = useState<Clinic | null>(null);
  const [licenseNumber, setLicenseNumber] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [verifyClinic, setVerifyClinic] = useState(false);

  // Violations history modal
  const [historyClinic, setHistoryClinic] = useState<Clinic | null>(null);
  const [violations, setViolations] = useState<ClinicViolation[]>([]);

  const [err, setErr] = useState('');

  const load = () => {
    api.get<ApiResponse<PageResponse<Clinic>>>('/api/v1/admin/clinics').then((r) => setClinics(r.data.data.content));
    api.get<ApiResponse<ClinicRiskAlert[]>>('/api/v1/admin/clinics/risk-alerts').then((r) => setAlerts(r.data.data)).catch(() => {});
  };

  useEffect(load, []);

  const submitStrike = async (e: React.FormEvent) => {
    e.preventDefault();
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
      load();
    } catch (ex) {
      setErr(extractErrorMessage(ex));
    }
  };

  const submitEditClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editClinic) return;
    setErr('');
    try {
      await api.patch(`/api/v1/admin/clinics/${editClinic.id}`, {
        licenseNumber: licenseNumber || undefined,
        creditLimit: creditLimit ? Number(creditLimit) : undefined,
        verify: verifyClinic || undefined,
      });
      setEditClinic(null);
      load();
    } catch (ex) {
      setErr(extractErrorMessage(ex));
    }
  };

  const openHistory = async (c: Clinic) => {
    setHistoryClinic(c);
    const res = await api.get<ApiResponse<ClinicViolation[]>>(`/api/v1/admin/clinics/${c.id}/violations`);
    setViolations(res.data.data);
  };

  const toggleStatus = async (clinic: Clinic) => {
    const next = clinic.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    await api.patch(`/api/v1/admin/clinics/${clinic.id}`, { status: next });
    load();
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
              <button
                type="button"
                onClick={() => {
                  setEditClinic(c);
                  setLicenseNumber(c.licenseNumber ?? '');
                  setCreditLimit(String(c.creditLimit));
                  setVerifyClinic(false);
                  setErr('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold"
              >
                <Settings2 className="w-4 h-4" />
                <span>{lang === 'ar' ? 'توثيق / حد ائتماني' : 'Verify / Limit'}</span>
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
              <button
                type="button"
                onClick={() => toggleStatus(c)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold"
              >
                {c.status === 'SUSPENDED' ? (lang === 'ar' ? 'إعادة تفعيل' : 'Reactivate') : (lang === 'ar' ? 'إيقاف' : 'Suspend')}
              </button>
            </div>
          </div>
        ))}
      </div>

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
              <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-extrabold">
                {lang === 'ar' ? 'تأكيد تسجيل المخالفة' : 'Confirm Strike'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Verify / Credit Limit Modal */}
      {editClinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C]">{editClinic.name}</h3>
              <button type="button" onClick={() => setEditClinic(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitEditClinic} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'رقم الترخيص الطبي' : 'License Number'}
                </label>
                <input value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'ar' ? 'الحد الائتماني (EGP)' : 'Credit Limit (EGP)'}
                </label>
                <input type="number" min="0" value={creditLimit} onChange={(e) => setCreditLimit(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 p-3 rounded-xl">
                <input type="checkbox" checked={verifyClinic} onChange={(e) => setVerifyClinic(e.target.checked)} className="w-4 h-4 accent-emerald-600" />
                <span>{lang === 'ar' ? 'توثيق العيادة وتفعيلها الآن' : 'Mark clinic verified & activate'}</span>
              </label>
              {err && <p className="text-xs font-bold text-rose-600">{err}</p>}
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#0F4C5C] text-white font-extrabold">
                {lang === 'ar' ? 'حفظ' : 'Save'}
              </button>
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
            <div className="space-y-2">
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
          </div>
        </div>
      )}
    </div>
  );
}
