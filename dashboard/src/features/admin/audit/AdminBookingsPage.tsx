import { useEffect, useState } from 'react';
import { History, X } from 'lucide-react';
import { Pagination } from '../../../components/ui/Pagination';
import { Skeleton, SkeletonGroup, SkeletonList } from '../../../components/ui/Skeleton';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tStatus } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type { ApiResponse, BookingAuditLog, BookingView, PageResponse } from '../../../services/api/types';

export function AdminBookingsPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [auditBooking, setAuditBooking] = useState<BookingView | null>(null);
  const [logs, setLogs] = useState<BookingAuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get<ApiResponse<PageResponse<BookingView>>>('/api/v1/admin/bookings', {
        params: {
          ...(statusFilter ? { status: statusFilter } : {}),
          page,
          size: 15,
        },
      })
      .then((r) => {
        if (active) {
          const data = r.data.data;
          setBookings(data.content);
          setTotalPages(data.totalPages);
          setTotalElements(data.totalElements);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, page]);

  const openAudit = async (b: BookingView) => {
    setAuditBooking(b);
    setLogs([]);
    setLoadingAudit(true);
    try {
      const res = await api.get<ApiResponse<BookingAuditLog[]>>(`/api/v1/admin/bookings/${b.id}/audit`);
      setLogs(res.data.data ?? []);
    } catch {
      setLogs([]);
    } finally {
      setLoadingAudit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'الحجوزات وسجل التعديلات (Audit Logs)' : 'Platform Bookings & Audit Logs'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar' ? 'مراجعة جميع الحجوزات على المنصة وسجل تغييرات الحالة غير القابل للتعديل' : 'Inspect all platform bookings and immutable status history'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'NEW', 'CONTACTED', 'CONFIRMED', 'COMPLETED', 'FORCE_COMPLETED', 'NO_SHOW', 'CANCELLED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => {
              setStatusFilter(st);
              setPage(0);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              statusFilter === st ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            {st ? tStatus(st, lang) : lang === 'ar' ? 'الكل' : 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonList rows={5} withAction />
      ) : (
        <div className="space-y-4 rf-fade-in">
          <div className="grid gap-3">
            {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C]">
                    #{b.id} • {b.bookingCode}
                  </span>
                  <span className="font-extrabold text-slate-900">{b.patientName}</span>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-xs text-slate-600">
                  {lang === 'ar' ? `عيادة #${b.clinicId}` : `Clinic #${b.clinicId}`} • {b.priceSnapshot} {cur} • {lang === 'ar' ? 'عمولة البلوجر:' : 'Blogger Comm:'} <strong>{b.bloggerCommissionAmount} {cur}</strong> • {lang === 'ar' ? 'رسوم المنصة:' : 'Fee:'} {b.platformFeeAmount} {cur}
                  {b.settledWithClinic ? (lang === 'ar' ? ' • تم التحصيل ✓' : ' • Settled ✓') : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void openAudit(b)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
              >
                <History className="w-4 h-4" />
                <span>{lang === 'ar' ? 'سجل التعديلات' : 'Audit Log'}</span>
              </button>
            </div>
          ))}
            {bookings.length === 0 && (
              <p className="text-sm text-slate-500 bg-white rounded-2xl border border-slate-200 p-8 text-center">
                {lang === 'ar' ? 'لا توجد حجوزات' : 'No bookings found'}
              </p>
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

      {auditBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[#0F4C5C]">
                Audit — {auditBooking.bookingCode}
              </h3>
              <button type="button" onClick={() => setAuditBooking(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {loadingAudit ? (
              <SkeletonGroup className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                ))}
              </SkeletonGroup>
            ) : (
              <div className="space-y-2 rf-fade-in">
                {logs.map((l) => (
                  <div key={l.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0F4C5C]">
                        {l.fromStatus ? tStatus(l.fromStatus, lang) : lang === 'ar' ? 'إنشاء' : 'Created'} → {tStatus(l.toStatus, lang)}
                      </span>
                      <span className="text-slate-400">{new Date(l.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')}</span>
                    </div>
                    {l.note && <p className="text-slate-700">{l.note}</p>}
                    {l.changedByUserId && <p className="text-slate-400">User #{l.changedByUserId}</p>}
                  </div>
                ))}
                {logs.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-6">
                    {lang === 'ar' ? 'لا توجد تغييرات مسجلة بعد' : 'No audit entries yet'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
