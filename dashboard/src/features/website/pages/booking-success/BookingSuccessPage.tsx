import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { Banknote, Check, CheckCircle2, Copy, Download, ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { WebsiteLayout } from '../../components/layout/WebsiteLayout';
import { useLanguage } from '../../app/providers/LanguageContext';
import { tCurrency } from '../../lib/utils/labels';
import type { BookingConfirmation } from '../../services/api/types';

export function BookingSuccessPage() {
  const location = useLocation();
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const qrWrapRef = useRef<HTMLDivElement | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const booking: BookingConfirmation | null =
    (location.state as BookingConfirmation | null) ??
    (() => {
      try {
        const raw = sessionStorage.getItem('refira_last_booking');
        return raw ? (JSON.parse(raw) as BookingConfirmation) : null;
      } catch {
        return null;
      }
    })();

  if (!booking) {
    return (
      <WebsiteLayout>
        <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'لا يوجد حجز حالي لعرضه' : 'No Recent Booking Found'}
          </h1>
          <Link to="/offers" className="inline-block px-6 py-3 rounded-xl bg-[#0F4C5C] text-white font-bold text-sm">
            {lang === 'ar' ? 'تصفح العروض' : 'Browse Offers'}
          </Link>
        </div>
      </WebsiteLayout>
    );
  }

  const copy = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const downloadQr = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `refira-${booking.bookingCode}.png`;
    a.click();
  };

  return (
    <WebsiteLayout>
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6 text-center">
          <div className="space-y-2">
            <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto" />
            <h1 className="text-2xl font-black text-[#0F4C5C]">
              {lang === 'ar' ? 'تم تأكيد حجزك بنجاح!' : 'Booking Confirmed!'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {lang === 'ar'
                ? 'احتفظ بصورة الـ QR أو كود الحجز وأظهره لموظف الاستقبال عند وصولك للعيادة.'
                : 'Save your QR code or booking code and show it to reception upon arrival.'}
            </p>
          </div>

          {/* QR Code (Zero PII — contains only qrToken) */}
          <div className="flex flex-col items-center gap-3 p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200">
            <div ref={qrWrapRef} className="p-3 bg-white rounded-2xl shadow-xs border border-slate-100">
              <QRCodeCanvas value={booking.qrToken} size={196} level="M" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={downloadQr}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F4C5C] hover:bg-[#0A3743] text-white text-xs font-extrabold"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تحميل صورة الـ QR' : 'Download QR Image'}</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `✅ تأكيد حجز ريفيرا (Refira)\n🏥 العيادة: ${booking.clinicName}\n✨ العرض: ${booking.serviceTitle}\n📅 الميعاد: ${booking.preferredDate ?? ''}${booking.preferredSlot ? ` (${booking.preferredSlot})` : ''}\n💵 المبلغ بالعيادة: ${booking.amountToPayAtClinic} ${cur}\n🔐 رقم الحجز: ${booking.bookingCode}\n🔑 كود التحقق (OTP): ${booking.otpCode}${booking.clinicAddress ? `\n📍 العنوان: ${booking.clinicAddress}` : ''}${booking.clinicLocationUrl ? `\n🗺️ الخريطة: ${booking.clinicLocationUrl}` : ''}${booking.clinicPhone ? `\n📞 الهاتف: ${booking.clinicPhone}` : ''}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{lang === 'ar' ? 'حفظ التفاصيل على واتساب' : 'Save Details on WhatsApp'}</span>
              </a>
            </div>
          </div>

          {/* Copyable Booking Code & OTP */}
          <div className="grid grid-cols-2 gap-3 text-start">
            <div className="p-3.5 rounded-2xl bg-[#EAF4F6] border border-[#0F4C5C]/15">
              <span className="text-[11px] font-bold text-[#0F4C5C] block">
                {lang === 'ar' ? 'رقم الحجز' : 'Booking Code'}
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-mono font-black text-base text-slate-900">{booking.bookingCode}</span>
                <button type="button" onClick={() => copy('code', booking.bookingCode)} className="p-1.5 rounded-lg bg-white text-[#0F4C5C]">
                  {copiedKey === 'code' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
              <span className="text-[11px] font-bold text-amber-900 block">
                {lang === 'ar' ? 'كود التحقق (OTP)' : 'Check-In OTP'}
              </span>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-mono font-black text-base text-slate-900">{booking.otpCode}</span>
                <button type="button" onClick={() => copy('otp', booking.otpCode)} className="p-1.5 rounded-lg bg-white text-amber-900">
                  {copiedKey === 'otp' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Summary Details */}
          <div className="text-start space-y-2.5 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
            <p className="font-extrabold text-slate-900 text-sm">{booking.serviceTitle}</p>
            <p className="font-bold text-[#0F4C5C]">{booking.clinicName}</p>
            {booking.preferredDate && (
              <p className="text-slate-600">
                {lang === 'ar' ? 'الميعاد المفضل:' : 'Preferred Date:'} <strong>{booking.preferredDate}</strong>
                {booking.preferredSlot ? ` (${booking.preferredSlot})` : ''}
              </p>
            )}
            <div className="flex items-center gap-1.5 font-black text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
              <Banknote className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? `المبلغ المطلوب دفعه في العيادة: ${booking.amountToPayAtClinic} ${cur}`
                  : `Amount to Pay at Clinic: ${booking.amountToPayAtClinic} ${cur}`}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {booking.clinicAddress && (
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  {booking.clinicAddress}
                </span>
              )}
              {booking.clinicLocationUrl && (
                <a href={booking.clinicLocationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-bold text-[#0F4C5C] hover:underline">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'خرائط جوجل' : 'Map'}</span>
                </a>
              )}
              {booking.clinicPhone && (
                <a href={`tel:${booking.clinicPhone}`} className="inline-flex items-center gap-1 font-mono font-bold text-slate-700" dir="ltr">
                  <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                  {booking.clinicPhone}
                </a>
              )}
            </div>
          </div>

          <Link to="/offers" className="inline-block w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-sm">
            {lang === 'ar' ? 'العودة لتصفح العروض' : 'Back to Offers'}
          </Link>
        </div>
      </div>
    </WebsiteLayout>
  );
}
