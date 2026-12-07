import { useEffect, useState } from 'react';
import { Check, Copy, Eye, X } from 'lucide-react';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { AffiliateLinkDetails, AffiliateLinkSummary, ApiResponse } from '../../../services/api/types';

export function BloggerReferralsPage() {
  const { lang } = useLanguage();
  const [links, setLinks] = useState<AffiliateLinkSummary[]>([]);
  const [details, setDetails] = useState<AffiliateLinkDetails | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    api.get<ApiResponse<AffiliateLinkSummary[]>>('/api/v1/blogger/links').then((r) => setLinks(r.data.data));
  }, []);

  const openDetails = async (id: number) => {
    const res = await api.get<ApiResponse<AffiliateLinkDetails>>(`/api/v1/blogger/links/${id}/details`);
    setDetails(res.data.data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'لينكات الحجز وتفاصيل الأداء' : 'My Referral Links & Performance'}
        </h1>
        <p className="text-sm text-slate-500">
          {lang === 'ar' ? 'تابع الكليكات، الحجوزات، الزيارات المؤكدة، والعمولة لكل لينك' : 'Track clicks, bookings, confirmed visits, and commissions per link'}
        </p>
      </div>

      <div className="grid gap-3">
        {links.map((l) => (
          <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-extrabold text-slate-900">{l.serviceTitle} <span className="text-xs font-normal text-slate-500">({l.clinicName})</span></h3>
              <p className="font-mono text-xs text-[#0F4C5C] break-all">{l.shareUrl}</p>
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                <span>Clicks: <strong>{l.clicksCount}</strong></span>
                <span>Bookings: <strong>{l.totalBookings}</strong></span>
                <span>Completed: <strong className="text-emerald-700">{l.completedBookings}</strong></span>
                <span>Conv: <strong>{l.conversionRatePercent}%</strong></span>
                <span>Earned: <strong className="text-[#D97706]">{l.totalCommissionEarned} EGP</strong></span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(l.shareUrl);
                  setCopiedId(l.id);
                  setTimeout(() => setCopiedId(null), 1500);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold"
              >
                {copiedId === l.id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId === l.id ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}</span>
              </button>
              <button
                type="button"
                onClick={() => openDetails(l.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
              >
                <Eye className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تفاصيل الحجوزات' : 'Details'}</span>
              </button>
            </div>
          </div>
        ))}
        {links.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لم تقم بتوليد أي لينك حجز بعد — افتح سوق العروض للبدء' : 'No referral links yet — visit Marketplace to create one'}
          </div>
        )}
      </div>

      {/* Link Details Modal */}
      {details && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-[#0F4C5C]">{details.summary.serviceTitle}</h3>
                <p className="text-xs text-slate-500 font-mono">{details.summary.shareUrl}</p>
              </div>
              <button type="button" onClick={() => setDetails(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {details.bookings.map((b, i) => (
                <div key={i} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-extrabold text-[#0F4C5C]">{b.bookingCode}</span>
                    <p className="text-xs text-slate-500">
                      {b.commissionAmount} EGP • {b.settledWithClinic ? (lang === 'ar' ? 'تم التحصيل' : 'Settled') : (lang === 'ar' ? 'بانتظار تحصيل العيادة' : 'Pending Clinic')}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))}
              {details.bookings.length === 0 && (
                <p className="text-sm text-slate-500 text-center py-6">
                  {lang === 'ar' ? 'لا توجد حجوزات على هذا اللينك بعد' : 'No bookings on this link yet'}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
