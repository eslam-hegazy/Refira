import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Clock,
  Coins,
  Megaphone,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { SkeletonChart, SkeletonStatGrid } from '../../../components/ui/Skeleton';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type { AdminFinanceSummary, ApiResponse } from '../../../services/api/types';

interface AdminOverview {
  totalDoctors: number;
  totalBloggers: number;
  pendingUsers: number;
  activeClinics: number;
  suspendedClinics: number;
  totalBookings: number;
}

type RangeKey = 'today' | 'week' | 'month' | 'quarter' | 'all' | 'custom';

export function AdminOverviewPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [finance, setFinance] = useState<AdminFinanceSummary | null>(null);
  const [loadingFinance, setLoadingFinance] = useState(true);
  const [range, setRange] = useState<RangeKey>('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingOverview(true);
    api
      .get<ApiResponse<AdminOverview>>('/api/v1/admin/analytics/overview')
      .then((r) => {
        if (active) setData(r.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const params: Record<string, string> = {};
    if (range === 'custom') {
      if (!fromDate) return;
      params.from = fromDate;
      if (toDate) params.to = toDate;
    } else {
      params.range = range;
    }
    let active = true;
    setLoadingFinance(true);
    api
      .get<ApiResponse<AdminFinanceSummary>>('/api/v1/admin/analytics/finance', { params })
      .then((r) => {
        if (active) setFinance(r.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingFinance(false);
      });
    return () => {
      active = false;
    };
  }, [range, fromDate, toDate]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'لوحة تحكم الإدارة والماليات' : 'Admin Overview & Financials'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {lang === 'ar'
            ? 'متابعة أرباح المنصة، الفلوس الداخلة والخارجة، التسجيلات، والعيادات'
            : 'Monitor platform profit, cashflow (in vs out), clinics, and growth'}
        </p>
      </div>

      {/* Platform Profit & Cashflow Filter + Summary */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">
            {lang === 'ar' ? 'ملخص الأرباح والتدفق المالي (الداخل والخارج)' : 'Platform Profit & Cashflow Summary'}
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1 bg-white p-1 rounded-xl border border-slate-200">
              {(
                [
                  ['today', 'اليوم', 'Today'],
                  ['week', '7 أيام', '7 Days'],
                  ['month', '30 يوم', '30 Days'],
                  ['quarter', '3 شهور', '3 Months'],
                  ['all', 'الكل', 'All Time'],
                  ['custom', 'فترة مخصصة', 'Custom'],
                ] as const
              ).map(([key, ar, en]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    range === key ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'ar' ? ar : en}
                </button>
              ))}
            </div>

            {range === 'custom' && (
              <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 text-xs">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200"
                />
                <span className="text-slate-400">→</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-slate-200"
                />
              </div>
            )}
          </div>
        </div>

        {loadingFinance ? (
          <>
            <SkeletonStatGrid count={4} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" />
            <SkeletonChart height={256} />
          </>
        ) : (
          <div className="space-y-4 rf-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                label={lang === 'ar' ? 'أرباح المنصة (عمولة ريفيرا)' : 'Platform Profit (Refira Fee)'}
                value={finance ? `${finance.platformProfit} ${cur}` : '—'}
                sub={
                  finance
                    ? `${finance.completedBookingsCount} ${lang === 'ar' ? 'حجز مكتمل' : 'completed'} • ${lang === 'ar' ? 'حجم الحجوزات:' : 'GMV:'} ${finance.grossBookingsVolume} ${cur}`
                    : undefined
                }
                icon={<Coins className="w-5 h-5" />}
                accent="emerald"
              />
              <StatCard
                label={lang === 'ar' ? 'الفلوس الداخلة (من العيادات)' : 'Money In (Clinic Settlements)'}
                value={finance ? `${finance.moneyInFromClinics} ${cur}` : '—'}
                sub={
                  finance
                    ? `${lang === 'ar' ? 'مستحقات لم تُحصّل بعد:' : 'Receivables:'} ${finance.pendingClinicReceivables} ${cur}`
                    : undefined
                }
                icon={<ArrowDownLeft className="w-5 h-5" />}
                accent="teal"
              />
              <StatCard
                label={lang === 'ar' ? 'الفلوس الخارجة (للبلوجرز)' : 'Money Out (Blogger Payouts)'}
                value={finance ? `${finance.moneyOutToBloggers} ${cur}` : '—'}
                sub={
                  finance
                    ? `${lang === 'ar' ? 'أرصدة البلوجرز الحالية:' : 'Blogger Payables:'} ${finance.pendingBloggerPayables} ${cur}`
                    : undefined
                }
                icon={<ArrowUpRight className="w-5 h-5" />}
                accent="rose"
              />
              <StatCard
                label={lang === 'ar' ? 'صافي التدفق النقدي (الداخل − الخارج)' : 'Net Cashflow (In − Out)'}
                value={finance ? `${finance.netCashflow} ${cur}` : '—'}
                sub={
                  finance
                    ? `${lang === 'ar' ? 'عمولات البلوجرز بالفترة:' : 'Blogger Commissions:'} ${finance.bloggerCommissionsTotal} ${cur}`
                    : undefined
                }
                icon={<TrendingUp className="w-5 h-5" />}
                accent="gold"
              />
            </div>

            {/* Cashflow & Profit Chart */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-sm font-extrabold text-[#0F4C5C] flex items-center gap-2">
                  <Wallet className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'حركة الفلوس الداخلة والخارجة وأرباح المنصة'
                      : 'Money In, Money Out & Platform Profit Trend'}
                  </span>
                </h3>
              </div>
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={finance?.chart ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="moneyIn"
                      name={lang === 'ar' ? 'الفلوس الداخلة (عيادات)' : 'Money In (Clinics)'}
                      fill="#0F4C5C"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="moneyOut"
                      name={lang === 'ar' ? 'الفلوس الخارجة (بلوجرز)' : 'Money Out (Bloggers)'}
                      fill="#E11D48"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="platformProfit"
                      name={lang === 'ar' ? 'أرباح المنصة' : 'Platform Profit'}
                      fill="#F59E0B"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Platform Growth Counts */}
      <section className="space-y-3">
        <h2 className="text-lg font-extrabold text-slate-900">
          {lang === 'ar' ? 'إحصائيات المنصة العامة' : 'Platform Operations Overview'}
        </h2>
        {loadingOverview ? (
          <SkeletonStatGrid count={6} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 rf-fade-in">
            <StatCard label={lang === 'ar' ? 'إجمالي الأطباء' : 'Total Doctors'} value={data?.totalDoctors ?? '—'} icon={<Stethoscope className="w-5 h-5" />} accent="teal" />
            <StatCard label={lang === 'ar' ? 'إجمالي البلوجرز' : 'Total Bloggers'} value={data?.totalBloggers ?? '—'} icon={<Megaphone className="w-5 h-5" />} accent="gold" />
            <StatCard label={lang === 'ar' ? 'حسابات بانتظار الموافقة' : 'Pending Approvals'} value={data?.pendingUsers ?? '—'} icon={<Clock className="w-5 h-5" />} accent="gold" />
            <StatCard label={lang === 'ar' ? 'العيادات النشطة' : 'Active Clinics'} value={data?.activeClinics ?? '—'} icon={<Building2 className="w-5 h-5" />} accent="emerald" />
            <StatCard label={lang === 'ar' ? 'عيادات موقوفة' : 'Suspended Clinics'} value={data?.suspendedClinics ?? '—'} icon={<ShieldAlert className="w-5 h-5" />} accent="rose" />
            <StatCard label={lang === 'ar' ? 'إجمالي الحجوزات' : 'Total Bookings'} value={data?.totalBookings ?? '—'} icon={<CalendarCheck className="w-5 h-5" />} accent="teal" />
          </div>
        )}
      </section>
    </div>
  );
}
