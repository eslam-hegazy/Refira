import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Clock,
  Coins,
  Eye,
  Megaphone,
  Search,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Pagination } from '../../../components/ui/Pagination';
import { SkeletonChart, SkeletonStatGrid, SkeletonTable } from '../../../components/ui/Skeleton';
import { BloggerDetailsModal, DoctorDetailsModal } from './PartnerDetailsModals';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCity, tCurrency, tSpecialty } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type {
  AdminFinanceSummary,
  ApiResponse,
  BloggerPerformanceRow,
  DoctorPerformanceRow,
  PageResponse,
} from '../../../services/api/types';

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

  // Paginated Doctors & Bloggers Performance Directory (with 300ms debounced search)
  const [directoryTab, setDirectoryTab] = useState<'DOCTORS' | 'BLOGGERS'>('DOCTORS');
  const [searchText, setSearchText] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [doctorsPage, setDoctorsPage] = useState(0);
  const [doctorsData, setDoctorsData] = useState<PageResponse<DoctorPerformanceRow> | null>(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [bloggersPage, setBloggersPage] = useState(0);
  const [bloggersData, setBloggersData] = useState<PageResponse<BloggerPerformanceRow> | null>(null);
  const [loadingBloggers, setLoadingBloggers] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorPerformanceRow | null>(null);
  const [selectedBlogger, setSelectedBlogger] = useState<BloggerPerformanceRow | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let active = true;
    setLoadingDoctors(true);
    api
      .get<ApiResponse<PageResponse<DoctorPerformanceRow>>>('/api/v1/admin/analytics/doctors', {
        params: { page: doctorsPage, size: 10, q: debouncedSearch || undefined },
      })
      .then((r) => {
        if (active) setDoctorsData(r.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDoctors(false);
      });
    return () => {
      active = false;
    };
  }, [doctorsPage, debouncedSearch]);

  useEffect(() => {
    let active = true;
    setLoadingBloggers(true);
    api
      .get<ApiResponse<PageResponse<BloggerPerformanceRow>>>('/api/v1/admin/analytics/bloggers', {
        params: { page: bloggersPage, size: 10, q: debouncedSearch || undefined },
      })
      .then((r) => {
        if (active) setBloggersData(r.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingBloggers(false);
      });
    return () => {
      active = false;
    };
  }, [bloggersPage, debouncedSearch]);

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

      {/* Doctors & Bloggers Performance Directory (Paginated) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F4C5C]">
              {lang === 'ar' ? 'دليل وأداء الدكاترة والبلوجرز' : 'Doctors & Bloggers Performance Directory'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? 'متابعة التفاعلات والنقرات، الحجوزات، الزيارات المكتملة، والدخل والمديونيات لكل شريك'
                : 'Track interactions/clicks, bookings, completed visits, earnings, and clinic balances'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setDirectoryTab('DOCTORS')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                  directoryTab === 'DOCTORS' ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'الدكاترة والعيادات' : 'Doctors & Clinics'}
                  {doctorsData ? ` (${doctorsData.totalElements})` : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setDirectoryTab('BLOGGERS')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-colors ${
                  directoryTab === 'BLOGGERS' ? 'bg-[#0F4C5C] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'البلوجرز وصناع المحتوى' : 'Bloggers & Creators'}
                  {bloggersData ? ` (${bloggersData.totalElements})` : ''}
                </span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={searchText}
                onChange={(e) => {
                  setSearchText(e.target.value);
                  setDoctorsPage(0);
                  setBloggersPage(0);
                }}
                placeholder={lang === 'ar' ? 'بحث بالاسم أو الإيميل...' : 'Search name or email...'}
                className="ps-9 pe-3 py-1.5 rounded-xl border border-slate-200 text-xs w-52 focus:border-[#0F4C5C] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {directoryTab === 'DOCTORS' ? (
          loadingDoctors ? (
            <SkeletonTable rows={5} cols={6} />
          ) : (
            <div className="space-y-3 rf-fade-in">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'الدكتور / العيادة' : 'Doctor / Clinic'}</th>
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'التخصص والمدينة' : 'Specialty & City'}</th>
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'العروض والحجوزات' : 'Offers & Bookings'}</th>
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'إجمالي الإيراد / عمولة المنصة' : 'Revenue / Platform Fee'}</th>
                      <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'المسدد / المديونية' : 'Settled / Debt'}</th>
                      <th className="py-3 px-3 font-extrabold text-end">{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(doctorsData?.content ?? []).map((doc) => (
                      <tr
                        key={doc.userId}
                        onClick={() => setSelectedDoctor(doc)}
                        className="hover:bg-[#EAF4F6]/40 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-3">
                          <p className="font-extrabold text-slate-900">{doc.clinicName || doc.doctorName}</p>
                          <p className="text-[11px] text-slate-500">
                            {doc.doctorName} • <span className="font-mono">{doc.email}</span>
                          </p>
                          {doc.whatsappPhone && (
                            <p className="text-[11px] text-slate-400 font-mono">{doc.whatsappPhone}</p>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-700">
                          <p className="font-bold">{doc.specialty ? tSpecialty(doc.specialty, lang) : '—'}</p>
                          <p className="text-[11px] text-slate-500">{doc.city ? tCity(doc.city, lang) : '—'}</p>
                        </td>
                        <td className="py-3 px-3">
                          <StatusBadge status={doc.clinicStatus || doc.userStatus} />
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-900">
                            {lang === 'ar'
                              ? `${doc.totalBookings} حجز (${doc.completedVisits} مكتمل)`
                              : `${doc.totalBookings} bookings (${doc.completedVisits} completed)`}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {lang === 'ar' ? `عروض نشطة: ${doc.activeOffersCount}` : `Active offers: ${doc.activeOffersCount}`}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-extrabold text-emerald-700">
                            {Number(doc.grossRevenue || 0).toLocaleString()} {cur}
                          </p>
                          <p className="text-[11px] text-[#0F4C5C]">
                            {lang === 'ar' ? 'ربح المنصة:' : 'Platform:'} {Number(doc.platformFeesGenerated || 0).toLocaleString()} {cur}
                          </p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-bold text-slate-800">
                            {lang === 'ar' ? 'مسدد:' : 'Paid:'} {Number(doc.totalSettled || 0).toLocaleString()} {cur}
                          </p>
                          <p className={`text-[11px] font-bold ${Number(doc.currentDebt || 0) > 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                            {lang === 'ar' ? 'مديونية:' : 'Debt:'} {Number(doc.currentDebt || 0).toLocaleString()} / {Number(doc.creditLimit || 0).toLocaleString()} {cur}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDoctor(doc);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF4F6] hover:bg-[#0F4C5C] text-[#0F4C5C] hover:text-white text-[11px] font-extrabold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'التفاصيل' : 'Details'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {(doctorsData?.content?.length ?? 0) === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          {lang === 'ar' ? 'لا يوجد دكاترة مطابقون للبحث' : 'No doctors found'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={doctorsPage}
                totalPages={doctorsData?.totalPages ?? 1}
                totalElements={doctorsData?.totalElements ?? 0}
                onPageChange={setDoctorsPage}
                loading={loadingDoctors}
              />
            </div>
          )
        ) : loadingBloggers ? (
          <SkeletonTable rows={5} cols={6} />
        ) : (
          <div className="space-y-3 rf-fade-in">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'البلوجر / صانع المحتوى' : 'Blogger / Creator'}</th>
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'الحالة والمتابعين' : 'Status & Followers'}</th>
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'التفاعلات (النقرات والروابط)' : 'Interactions (Clicks & Links)'}</th>
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'الحجوزات والزيارات' : 'Bookings & Visits'}</th>
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'إجمالي الدخل' : 'Total Income'}</th>
                    <th className="py-3 px-3 font-extrabold text-start">{lang === 'ar' ? 'الرصيد والمسحوبات' : 'Wallet & Withdrawn'}</th>
                    <th className="py-3 px-3 font-extrabold text-end">{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(bloggersData?.content ?? []).map((b) => (
                    <tr
                      key={b.userId}
                      onClick={() => setSelectedBlogger(b)}
                      className="hover:bg-[#FEF3C7]/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-3">
                        <p className="font-extrabold text-slate-900">{b.fullName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{b.email}</p>
                        {b.whatsappPhone && <p className="text-[11px] text-slate-400 font-mono">{b.whatsappPhone}</p>}
                      </td>
                      <td className="py-3 px-3 space-y-1">
                        <StatusBadge status={b.userStatus} />
                        <p className="text-[11px] text-slate-600 font-bold">
                          {lang === 'ar' ? `${b.totalFollowers.toLocaleString()} متابع` : `${b.totalFollowers.toLocaleString()} followers`}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-extrabold text-[#0F4C5C]">
                          {lang === 'ar' ? `${b.totalClicks.toLocaleString()} نقرة` : `${b.totalClicks.toLocaleString()} clicks`}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'ar' ? `${b.activeLinksCount} رابط تسويق` : `${b.activeLinksCount} affiliate links`}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-900">
                          {lang === 'ar'
                            ? `${b.totalBookings} حجز (${b.completedVisits} مكتمل)`
                            : `${b.totalBookings} bookings (${b.completedVisits} completed)`}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-extrabold text-emerald-700">
                          {Number(b.totalEarned || 0).toLocaleString()} {cur}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-slate-800">
                          {lang === 'ar' ? 'متاح:' : 'Avail:'} {Number(b.availableBalance || 0).toLocaleString()} {cur}
                          {Number(b.pendingBalance || 0) > 0
                            ? ` • ${lang === 'ar' ? 'معلق:' : 'Pending:'} ${Number(b.pendingBalance).toLocaleString()}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'ar' ? 'تم سحبه:' : 'Withdrawn:'} {Number(b.totalWithdrawn || 0).toLocaleString()} {cur}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-end">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBlogger(b);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] hover:bg-[#D97706] text-[#B45309] hover:text-white text-[11px] font-extrabold transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'التفاصيل' : 'Details'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(bloggersData?.content?.length ?? 0) === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        {lang === 'ar' ? 'لا يوجد بلوجرز مطابقون للبحث' : 'No bloggers found'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination
              page={bloggersPage}
              totalPages={bloggersData?.totalPages ?? 1}
              totalElements={bloggersData?.totalElements ?? 0}
              onPageChange={setBloggersPage}
              loading={loadingBloggers}
            />
          </div>
        )}
      </section>

      {selectedDoctor && (
        <DoctorDetailsModal doctor={selectedDoctor} lang={lang} onClose={() => setSelectedDoctor(null)} />
      )}
      {selectedBlogger && (
        <BloggerDetailsModal blogger={selectedBlogger} lang={lang} onClose={() => setSelectedBlogger(null)} />
      )}
    </div>
  );
}
