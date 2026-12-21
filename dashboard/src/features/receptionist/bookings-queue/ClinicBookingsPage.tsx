import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Banknote, Camera, CheckCircle2, Keyboard, MessageCircle, Phone, QrCode, Stethoscope, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Pagination } from '../../../components/ui/Pagination';
import { SkeletonList } from '../../../components/ui/Skeleton';
import { LoadingButton, Spinner } from '../../../components/ui/Spinner';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency, tStatus } from '../../../lib/i18n/labels';
import { api, extractErrorMessage } from '../../../services/api/client';
import type { ApiResponse, BookingStatus, BookingView, PageResponse } from '../../../services/api/types';

function buildWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('20')) return `https://wa.me/${digits}`;
  if (digits.startsWith('0')) return `https://wa.me/2${digits}`;
  return `https://wa.me/20${digits}`;
}

export function ClinicBookingsPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [bookings, setBookings] = useState<BookingView[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [doctorFilter, setDoctorFilter] = useState<string>('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInMode, setCheckInMode] = useState<'MANUAL' | 'QR'>('MANUAL');
  const [bookingCode, setBookingCode] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [checkInAmount, setCheckInAmount] = useState<number | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [checkInMsg, setCheckInMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [pageBanner, setPageBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const load = () => {
    setLoading(true);
    api
      .get<ApiResponse<PageResponse<BookingView>>>('/api/v1/bookings/clinic', {
        params: { ...(statusFilter ? { status: statusFilter } : {}), page, size: 15 },
      })
      .then((r) => {
        const data = r.data.data;
        setBookings(data.content);
        setTotalPages(data.totalPages);
        setTotalElements(data.totalElements);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, [statusFilter, page]);

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // ignore cleanup errors
      }
      scannerRef.current = null;
    }
  };

  useEffect(() => {
    if (!checkInOpen || checkInMode !== 'QR') {
      void stopScanner();
      return;
    }
    const scanner = new Html5Qrcode('refira-qr-reader');
    scannerRef.current = scanner;
    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          await stopScanner();
          await submitCheckIn({ qrToken: decodedText.trim() });
        },
        () => {}
      )
      .catch(() => {
        setCheckInMsg({
          type: 'err',
          text: lang === 'ar' ? 'تعذر فتح الكاميرا — يمكنك استخدام الإدخال اليدوي.' : 'Camera unavailable — use manual code entry.',
        });
      });

    return () => {
      void stopScanner();
    };
  }, [checkInOpen, checkInMode]);

  const submitCheckIn = async (payload: { qrToken?: string; bookingCode?: string; otpCode?: string }) => {
    if (checkingIn) return;
    setCheckInMsg(null);
    setCheckingIn(true);
    try {
      const res = await api.post<ApiResponse<BookingView>>('/api/v1/bookings/check-in', payload);
      const checkedCode = res.data.data?.bookingCode;
      await stopScanner();
      setBookingCode('');
      setOtpCode('');
      setCheckInOpen(false); // Auto-close QR / Check-In popup immediately on success
      setPageBanner({
        type: 'ok',
        text:
          lang === 'ar'
            ? `تم تأكيد حضور المريض بنجاح!${checkedCode ? ` (${checkedCode})` : ''}`
            : `Patient checked in successfully!${checkedCode ? ` (${checkedCode})` : ''}`,
      });
      load();
      window.setTimeout(() => setPageBanner(null), 6000);
    } catch (err) {
      setCheckInMsg({ type: 'err', text: extractErrorMessage(err) });
    } finally {
      setCheckingIn(false);
    }
  };

  const updateFollowUp = async (b: BookingView, status: BookingStatus) => {
    const actionKey = `${b.id}-${status}`;
    if (busyAction !== null) return;
    const notes = window.prompt(
      lang === 'ar' ? 'ملاحظات المكالمة / المتابعة (اختياري):' : 'Follow-up notes (optional):',
      b.receptionNotes ?? ''
    );
    if (notes === null) return;
    setBusyAction(actionKey);
    try {
      await api.patch(`/api/v1/bookings/${b.id}/follow-up`, { status, receptionNotes: notes });
      load();
    } catch {
      // ignore error
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'طابور الحجوزات والمتابعة' : 'Bookings Queue & Follow-up'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar'
              ? 'تواصل مع المرضى لتأكيد الميعاد وأكّد الحضور بمسح الرمز أو الكود اليدوي'
              : 'Follow up with patients and confirm arrival via QR scan or manual code'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setBookingCode('');
            setOtpCode('');
            setCheckInAmount(null);
            setCheckInMsg(null);
            setCheckInOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold shadow-sm"
        >
          <QrCode className="w-5 h-5" />
          <span>{lang === 'ar' ? 'تأكيد حضور مريض (مسح الرمز / كود)' : 'Check-In Patient (QR / Code)'}</span>
        </button>
      </div>

      {/* Auto-close Check-In Success Banner */}
      {pageBanner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-bold border ${
            pageBanner.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{pageBanner.text}</span>
          </span>
          <button type="button" onClick={() => setPageBanner(null)} className="p-1 opacity-70 hover:opacity-100 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {['', 'NEW', 'CONTACTED', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'].map((st) => (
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

      {/* Per-Doctor Tabs (Reception sees all doctors + can filter by any doctor) */}
      {(() => {
        const docNames = Array.from(
          new Set(bookings.map((b) => (b.assignedDoctorName ?? '').trim()).filter(Boolean))
        );
        if (docNames.length === 0) return null;
        return (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-[#EAF4F6]/60 border border-[#0F4C5C]/15">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F4C5C]">
              <Stethoscope className="w-4 h-4" />
              <span>{lang === 'ar' ? 'حجوزات حسب الدكتور:' : 'Filter by Doctor:'}</span>
            </span>
            <button
              type="button"
              onClick={() => setDoctorFilter('')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                doctorFilter === '' ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {lang === 'ar' ? `كل الأطباء (${bookings.length})` : `All Doctors (${bookings.length})`}
            </button>
            {docNames.map((dn) => {
              const cnt = bookings.filter((b) => (b.assignedDoctorName ?? '').trim() === dn).length;
              return (
                <button
                  key={dn}
                  type="button"
                  onClick={() => setDoctorFilter(dn)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
                    doctorFilter === dn ? 'bg-[#0F4C5C] text-white border-[#0F4C5C]' : 'bg-white text-[#0F4C5C] border-slate-200'
                  }`}
                >
                  {dn} ({cnt})
                </button>
              );
            })}
          </div>
        );
      })()}

      {/* Responsive Cards */}
      {loading ? (
        <SkeletonList rows={4} withAction />
      ) : (
      <div className="grid gap-3 rf-fade-in">
        {(doctorFilter ? bookings.filter((b) => (b.assignedDoctorName ?? '').trim() === doctorFilter) : bookings).map((b) => (
          <div key={b.id} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C]">
                  {b.bookingCode}
                </span>
                <h3 className="font-extrabold text-slate-900">{b.patientName}</h3>
                <StatusBadge status={b.status} />
                {b.assignedDoctorName && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF4F6] text-[#0F4C5C] text-xs font-extrabold">
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>{b.assignedDoctorName}</span>
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black border ${
                    b.status === 'COMPLETED' || b.status === 'FORCE_COMPLETED'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-300'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>
                    {b.status === 'COMPLETED' || b.status === 'FORCE_COMPLETED'
                      ? lang === 'ar'
                        ? `تم تحصيل: ${b.priceSnapshot} ${cur}`
                        : `Collected: ${b.priceSnapshot} ${cur}`
                      : lang === 'ar'
                        ? `المطلوب تحصيله من المريض: ${b.priceSnapshot} ${cur}`
                        : `Amount to Collect: ${b.priceSnapshot} ${cur}`}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-600">
                <span dir="ltr" className="inline-block">{b.patientPhone}</span>
                {b.preferredDate ? ` • ${lang === 'ar' ? 'الميعاد:' : 'Date:'} ${b.preferredDate}` : ''}
              </p>
              {b.receptionNotes && (
                <p className="text-xs text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                  {b.receptionNotes}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${b.patientPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold"
              >
                <Phone className="w-4 h-4" />
                <span>{lang === 'ar' ? 'اتصال' : 'Call'}</span>
              </a>
              <a
                href={buildWhatsAppUrl(b.patientPhone)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
              </a>
              {b.status !== 'COMPLETED' && b.status !== 'FORCE_COMPLETED' && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingCode(b.bookingCode);
                      setOtpCode('');
                      setCheckInAmount(b.priceSnapshot);
                      setCheckInMsg(null);
                      setCheckInMode('MANUAL');
                      setCheckInOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#F59E0B]/20 text-amber-900 text-xs font-extrabold"
                  >
                    {lang === 'ar' ? 'تحقق حضور' : 'Check-In'}
                  </button>
                  <LoadingButton
                    type="button"
                    loading={busyAction === `${b.id}-CONTACTED`}
                    disabled={busyAction !== null && busyAction.startsWith(`${b.id}-`)}
                    loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                    onClick={() => void updateFollowUp(b, 'CONTACTED')}
                    className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold"
                  >
                    {lang === 'ar' ? 'تم التواصل' : 'Contacted'}
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    loading={busyAction === `${b.id}-CONFIRMED`}
                    disabled={busyAction !== null && busyAction.startsWith(`${b.id}-`)}
                    loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                    onClick={() => void updateFollowUp(b, 'CONFIRMED')}
                    className="px-3 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-bold"
                  >
                    {lang === 'ar' ? 'ميعاد مؤكد' : 'Confirmed'}
                  </LoadingButton>
                  <LoadingButton
                    type="button"
                    loading={busyAction === `${b.id}-NO_SHOW`}
                    disabled={busyAction !== null && busyAction.startsWith(`${b.id}-`)}
                    loadingText={lang === 'ar' ? 'جاري التحديث...' : 'Updating...'}
                    onClick={() => void updateFollowUp(b, 'NO_SHOW')}
                    className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                  >
                    {lang === 'ar' ? 'لم يحضر' : 'No-Show'}
                  </LoadingButton>
                </>
              )}
            </div>
          </div>
        ))}
        {bookings.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لا توجد حجوزات حالياً' : 'No bookings yet'}
          </div>
        )}
      </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
        loading={loading}
      />

      {/* Dual Check-in Modal (QR Scanner + Manual Code) */}
      {checkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'تأكيد حضور المريض' : 'Patient Check-In'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  void stopScanner();
                  setCheckInOpen(false);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkInAmount != null && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-900">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Banknote className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'المبلغ المطلوب تحصيله من المريض:' : 'Amount to Collect from Patient:'}</span>
                </span>
                <span className="text-base font-black">{checkInAmount} {cur}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 p-1 bg-[#EAF4F6] rounded-xl mb-5">
              <button
                type="button"
                onClick={() => setCheckInMode('MANUAL')}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold ${
                  checkInMode === 'MANUAL' ? 'bg-[#0F4C5C] text-white' : 'text-[#0F4C5C]'
                }`}
              >
                <Keyboard className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إدخال الكود يدوياً' : 'Manual Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckInMode('QR')}
                className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold ${
                  checkInMode === 'QR' ? 'bg-[#0F4C5C] text-white' : 'text-[#0F4C5C]'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{lang === 'ar' ? 'مسح الرمز بالكاميرا' : 'Scan QR'}</span>
              </button>
            </div>

            {checkInMode === 'MANUAL' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitCheckIn({ bookingCode, otpCode });
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'رقم الحجز' : 'Booking Code'}
                  </label>
                  <input
                    required
                    value={bookingCode}
                    onChange={(e) => setBookingCode(e.target.value)}
                    placeholder="REF-482910"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'ar' ? 'كود التحقق السري' : 'OTP Code'}
                  </label>
                  <input
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="654321"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono"
                  />
                </div>
                <LoadingButton
                  type="submit"
                  loading={checkingIn}
                  loadingText={lang === 'ar' ? 'جاري التأكيد...' : 'Confirming...'}
                  className="w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 font-extrabold"
                >
                  {lang === 'ar' ? 'تأكيد الحضور' : 'Confirm Check-In'}
                </LoadingButton>
              </form>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <div id="refira-qr-reader" className="w-full rounded-2xl overflow-hidden border border-slate-200 min-h-[240px]" />
                  {checkingIn && (
                    <div className="absolute inset-0 rounded-2xl bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-xs font-extrabold text-[#0F4C5C]">
                      <Spinner className="w-6 h-6" />
                      <span>{lang === 'ar' ? 'جاري تأكيد الحضور...' : 'Confirming check-in...'}</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-center text-slate-500">
                  {lang === 'ar' ? 'وجّه الكاميرا نحو الـ QR Code الخاص بالمريض' : 'Point camera at the patient QR code'}
                </p>
              </div>
            )}

            {checkInMsg && (
              <div
                className={`mt-4 p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  checkInMsg.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {checkInMsg.type === 'ok' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{checkInMsg.text}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
