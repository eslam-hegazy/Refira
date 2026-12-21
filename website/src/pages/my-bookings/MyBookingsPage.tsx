import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, ExternalLink, LogOut, MapPin, Phone, QrCode, Search, Stethoscope } from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useLanguage } from '../../app/providers/LanguageContext';
import { tCurrency } from '../../lib/utils/labels';
import { api, extractErrorMessage } from '../../services/api/client';
import type { ApiResponse } from '../../services/api/types';

export const PATIENT_PHONE_KEY = 'refira_patient_phone';
export const PATIENT_NAME_KEY = 'refira_patient_name';

interface PatientBookingItem {
  bookingCode: string;
  otpCode: string;
  qrToken: string;
  status: string;
  serviceTitle: string;
  clinicName: string;
  clinicAddress?: string;
  clinicLocationUrl?: string;
  clinicPhone?: string;
  assignedDoctorName?: string;
  amountToPayAtClinic: number;
  preferredDate?: string;
  receptionNotes?: string;
  createdAt?: string;
}

const STATUS_AR: Record<string, string> = {
  NEW: 'حجز جديد',
  CONTACTED: 'تم التواصل',
  CONFIRMED: 'ميعاد مؤكد',
  COMPLETED: 'تمت الزيارة ✓',
  FORCE_COMPLETED: 'مكتمل ✓',
  NO_SHOW: 'لم يحضر',
  CANCELLED: 'ملغي',
};

export function MyBookingsPage() {
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const cur = tCurrency(lang);

  const [savedPhone, setSavedPhone] = useState<string>(() => localStorage.getItem(PATIENT_PHONE_KEY) || '');
  const [phoneInput, setPhoneInput] = useState<string>(() => localStorage.getItem(PATIENT_PHONE_KEY) || '');
  const [bookings, setBookings] = useState<PatientBookingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchBookings = useCallback(async (phone: string) => {
    const clean = phone.trim();
    if (!/^01[0125][0-9]{8}$/.test(clean)) {
      setError(lang === 'ar' ? 'يرجى إدخال رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)' : 'Please enter a valid 11-digit Egyptian mobile number');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get<ApiResponse<PatientBookingItem[]>>('/api/v1/public/bookings/by-phone', {
        params: { phone: clean },
      });
      localStorage.setItem(PATIENT_PHONE_KEY, clean);
      setSavedPhone(clean);
      setBookings(res.data.data ?? []);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    if (savedPhone) {
      void fetchBookings(savedPhone);
    }
  }, [savedPhone, fetchBookings]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchBookings(phoneInput);
  };

  const handleSignOut = () => {
    localStorage.removeItem(PATIENT_PHONE_KEY);
    localStorage.removeItem(PATIENT_NAME_KEY);
    setSavedPhone('');
    setPhoneInput('');
    setBookings([]);
    setError('');
  };

  const openQrTicket = (b: PatientBookingItem) => {
    const confirmation = {
      bookingCode: b.bookingCode,
      otpCode: b.otpCode,
      qrToken: b.qrToken,
      serviceTitle: b.serviceTitle,
      clinicName: b.clinicName,
      clinicAddress: b.clinicAddress,
      clinicLocationUrl: b.clinicLocationUrl,
      clinicPhone: b.clinicPhone,
      amountToPayAtClinic: b.amountToPayAtClinic,
      preferredDate: b.preferredDate,
      preferredSlot: b.receptionNotes?.replace(/^Preferred slot:\s*/i, ''),
      referralApplied: false,
    };
    sessionStorage.setItem('refira_last_booking', JSON.stringify(confirmation));
    navigate('/booking-success', { state: confirmation });
  };

  return (
    <WebsiteLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 rf-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#0F4C5C]">
              {lang === 'ar' ? 'حجوزاتي ومواعيدي' : 'My Bookings & Appointments'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {lang === 'ar'
                ? 'تابع كل حجوزاتك السابقة والقادمة وكود الـ QR في أي وقت برقم موبايلك'
                : 'View all your past and upcoming appointments & QR codes anytime with your mobile number'}
            </p>
          </div>
          {savedPhone && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-extrabold text-slate-700"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'ar' ? `تغيير الرقم (${savedPhone})` : `Switch Phone (${savedPhone})`}</span>
            </button>
          )}
        </div>

        {!savedPhone ? (
          <form
            onSubmit={handleLoginSubmit}
            className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 max-w-lg mx-auto space-y-4 shadow-xs"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#EAF4F6] text-[#0F4C5C] flex items-center justify-center">
              <Phone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F4C5C]">
                {lang === 'ar' ? 'الدخول السريع برقم الموبايل' : 'Quick Access by Mobile Number'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {lang === 'ar'
                  ? 'أدخل رقم الموبايل الذي حجزت به لعرض جميع حجوزاتك وكود الـ QR الخاص بكل ميعاد.'
                  : 'Enter the mobile number you used when booking to view all your appointments and QR codes.'}
              </p>
            </div>
            <input
              type="tel"
              required
              pattern="^01[0125][0-9]{8}$"
              dir="ltr"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="01xxxxxxxxx"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-sm"
            />
            {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <Search className="w-4 h-4" />
              <span>{lang === 'ar' ? 'عرض حجوزاتي' : 'Show My Bookings'}</span>
            </button>
          </form>
        ) : loading ? (
          <SkeletonList rows={3} />
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center space-y-4">
            <p className="text-sm font-bold text-slate-600">
              {lang === 'ar'
                ? `لا توجد حجوزات مسجلة لرقم ${savedPhone} حتى الآن.`
                : `No bookings found for ${savedPhone} yet.`}
            </p>
            <Link
              to="/offers"
              className="inline-block px-6 py-2.5 rounded-xl bg-[#F59E0B] text-slate-950 font-extrabold text-sm"
            >
              {lang === 'ar' ? 'تصفح العروض واحجز الآن' : 'Browse Offers & Book Now'}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => (
              <div
                key={b.bookingCode}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-lg bg-[#EAF4F6] text-[#0F4C5C]">
                      {b.bookingCode}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                        b.status === 'COMPLETED' || b.status === 'FORCE_COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : b.status === 'CANCELLED' || b.status === 'NO_SHOW'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {lang === 'ar' ? (STATUS_AR[b.status] ?? b.status) : b.status}
                    </span>
                    {b.assignedDoctorName && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                        <Stethoscope className="w-3 h-3 text-[#0F4C5C]" />
                        {b.assignedDoctorName}
                      </span>
                    )}
                  </div>

                  <h3 className="font-black text-base text-slate-900">{b.serviceTitle}</h3>
                  <p className="text-xs font-bold text-[#0F4C5C] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{b.clinicName}</span>
                    <span>•</span>
                    <span>
                      {b.amountToPayAtClinic} {cur}
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-0.5">
                    {b.preferredDate && (
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-[#0F4C5C]" />
                        {b.preferredDate}
                      </span>
                    )}
                    {b.clinicAddress && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {b.clinicAddress}
                      </span>
                    )}
                    {b.clinicLocationUrl && (
                      <a
                        href={b.clinicLocationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#0F4C5C] font-extrabold hover:underline"
                      >
                        <span>{lang === 'ar' ? 'خرائط جوجل' : 'Google Maps'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openQrTicket(b)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold shadow-xs"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'عرض كود QR و OTP' : 'View QR & OTP'}</span>
                  </button>
                  <span className="text-[11px] font-mono text-slate-500">
                    OTP: <strong className="text-slate-900">{b.otpCode}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WebsiteLayout>
  );
}
