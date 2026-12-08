import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Check, Copy, Eye, MousePointerClick, Tag, TrendingUp, Wallet, X } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SkeletonChart, SkeletonList, SkeletonStatGrid } from '../../../components/ui/Skeleton';
import { LoadingButton } from '../../../components/ui/Spinner';
import { Pagination, paginateSlice } from '../../../components/ui/Pagination';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type { AffiliateLinkDetails, AffiliateLinkSummary, ApiResponse, BloggerAnalytics } from '../../../services/api/types';

export function BloggerReferralsPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [links, setLinks] = useState<AffiliateLinkSummary[]>([]);
  const [page, setPage] = useState(0);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [analytics, setAnalytics] = useState<BloggerAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [range, setRange] = useState<'week' | 'month'>('month');
  const [details, setDetails] = useState<AffiliateLinkDetails | null>(null);
  const [loadingDetailsId, setLoadingDetailsId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setLoadingLinks(true);
    api
      .get<ApiResponse<AffiliateLinkSummary[]>>('/api/v1/blogger/links')
      .then((r) => setLinks(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingLinks(false));
  }, []);

  useEffect(() => {
    setLoadingAnalytics(true);
    api
      .get<ApiResponse<BloggerAnalytics>>('/api/v1/blogger/analytics', { params: { range } })
      .then((r) => setAnalytics(r.data.data))
      .catch(() => {})
      .finally(() => setLoadingAnalytics(false));
  }, [range]);

  const openDetails = async (id: number) => {
    if (loadingDetailsId !== null) return;
    setLoadingDetailsId(id);
    try {
      const res = await api.get<ApiResponse<AffiliateLinkDetails>>(`/api/v1/blogger/links/${id}/details`);
      setDetails(res.data.data);
    } catch {
      // ignore error
    } finally {
      setLoadingDetailsId(null);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const pagedLinks = paginateSlice(links, page, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'لينكات الحجز وتفاصيل الأداء' : 'My Referral Links & Performance'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar' ? 'تابع الكليكات، الحجوزات، الزيارات المؤكدة، والعمولة لكل لينك' : 'Track clicks, bookings, confirmed visits, and commissions per link'}
          </p>
        </div>

        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {(
            [
              ['week', 'الأسبوع', 'Week'],
              ['month', 'الشهر', 'Month'],
            ] as const
          ).map(([val, ar, en]) => (
            <button
              key={val}
              type="button"
              onClick={() => setRange(val)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                range === val ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {lang === 'ar' ? ar : en}
            </button>
          ))}
        </div>
      </div>

      {/* Blogger KPIs + Chart */}
      {loadingAnalytics && !analytics ? (
        <div className="space-y-6">
          <SkeletonStatGrid count={4} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" />
          <SkeletonChart height={240} />
        </div>
      ) : analytics ? (
        <div className={`space-y-6 rf-fade-in transition-opacity ${loadingAnalytics ? 'opacity-60' : ''}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label={lang === 'ar' ? 'إجمالي الكليكات' : 'Total Clicks'}
              value={analytics.totalClicks}
              icon={<MousePointerClick className="w-5 h-5" />}
              accent="teal"
            />
            <StatCard
              label={lang === 'ar' ? 'الزيارات المكتملة' : 'Completed Visits'}
              value={analytics.completedVisits}
              sub={`${analytics.totalBookings} ${lang === 'ar' ? 'إجمالي الحجوزات' : 'total bookings'}`}
              icon={<TrendingUp className="w-5 h-5" />}
              accent="emerald"
            />
            <StatCard
              label={lang === 'ar' ? 'نسبة التحويل' : 'Conversion Rate'}
              value={`${analytics.conversionRatePercent}%`}
              icon={<Tag className="w-5 h-5" />}
              accent="gold"
            />
            <StatCard
              label={lang === 'ar' ? 'إجمالي العمولات المكتسبة' : 'Total Earned'}
              value={`${analytics.totalEarned} ${cur}`}
              icon={<Wallet className="w-5 h-5" />}
              accent="emerald"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="text-sm font-extrabold text-[#0F4C5C] mb-3">
              {lang === 'ar' ? 'جراف الحجوزات والزيارات المكتملة' : 'Bookings & Completed Visits Trend'}
            </h2>
            <div className="h-60 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.chart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="totalBookings" name={lang === 'ar' ? 'الحجوزات' : 'Bookings'} stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.2} strokeWidth={2} />
                  <Area type="monotone" dataKey="completedPatients" name={lang === 'ar' ? 'زيارات مكتملة' : 'Completed'} stroke="#0F4C5C" fill="#0F4C5C" fillOpacity={0.25} strokeWidth={2.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : null}

      {loadingLinks ? (
        <SkeletonList rows={3} withAction />
      ) : (
      <div className="grid gap-3 rf-fade-in">
        {pagedLinks.slice.map((l) => (
          <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-900">
                {l.serviceTitle} <span className="text-xs font-normal text-slate-500">({l.clinicName})</span>
              </h3>
              <p className="font-mono text-xs text-[#0F4C5C] break-all">{l.shareUrl}</p>
              {l.promoCode && (
                <div className="inline-flex items-center gap-2 text-xs">
                  <span className="text-slate-500">{lang === 'ar' ? 'كود الخصم:' : 'Promo Code:'}</span>
                  <span className="font-mono font-extrabold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200">
                    {l.promoCode}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap gap-3 text-xs text-slate-600 pt-1">
                <span>{lang === 'ar' ? 'الضغطات:' : 'Clicks:'} <strong>{l.clicksCount}</strong></span>
                <span>{lang === 'ar' ? 'الحجوزات:' : 'Bookings:'} <strong>{l.totalBookings}</strong></span>
                <span>{lang === 'ar' ? 'معلق:' : 'Pending:'} <strong className="text-amber-700">{l.pendingBookings}</strong></span>
                <span>{lang === 'ar' ? 'مكتمل:' : 'Completed:'} <strong className="text-emerald-700">{l.completedBookings}</strong></span>
                <span>{lang === 'ar' ? 'التحويل:' : 'Conv:'} <strong>{l.conversionRatePercent}%</strong></span>
                <span>{lang === 'ar' ? 'الأرباح:' : 'Earned:'} <strong className="text-[#D97706]">{l.totalCommissionEarned} {cur}</strong></span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyText(`url-${l.id}`, l.shareUrl)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EAF4F6] text-[#0F4C5C] text-xs font-bold"
              >
                {copiedKey === `url-${l.id}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === `url-${l.id}` ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ اللينك' : 'Copy Link')}</span>
              </button>
              {l.promoCode && (
                <button
                  type="button"
                  onClick={() => copyText(`promo-${l.id}`, l.promoCode)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold"
                >
                  {copiedKey === `promo-${l.id}` ? <Check className="w-4 h-4" /> : <Tag className="w-4 h-4" />}
                  <span>{copiedKey === `promo-${l.id}` ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ الكود' : 'Copy Promo')}</span>
                </button>
              )}
              <LoadingButton
                type="button"
                loading={loadingDetailsId === l.id}
                disabled={loadingDetailsId !== null}
                loadingText={lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}
                onClick={() => void openDetails(l.id)}
                className="px-3.5 py-2 rounded-xl bg-[#0F4C5C] text-white text-xs font-bold"
              >
                <Eye className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تفاصيل الحجوزات' : 'Details'}</span>
              </LoadingButton>
            </div>
          </div>
        ))}
        {links.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'لم تقم بتوليد أي لينك حجز بعد — افتح سوق العروض للبدء' : 'No referral links yet — visit Marketplace to create one'}
          </div>
        )}
      </div>
      )}

      {!loadingLinks && (
        <Pagination
          page={pagedLinks.page}
          totalPages={pagedLinks.totalPages}
          totalElements={pagedLinks.totalElements}
          onPageChange={setPage}
        />
      )}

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
                      {b.commissionAmount} {cur} • {b.settledWithClinic ? (lang === 'ar' ? 'تم التحصيل' : 'Settled') : (lang === 'ar' ? 'بانتظار تحصيل العيادة' : 'Pending Clinic')}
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
