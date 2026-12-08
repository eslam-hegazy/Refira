import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Banknote, CalendarCheck, CalendarClock, CheckCircle2, Clock, Coins, Phone, TrendingUp, Wallet } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Skeleton, SkeletonChart, SkeletonGroup, SkeletonStatGrid } from '../../../components/ui/Skeleton';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { tCurrency } from '../../../lib/i18n/labels';
import { api } from '../../../services/api/client';
import type { ApiResponse, BookingView, DoctorAnalytics, PageResponse } from '../../../services/api/types';

export function DoctorOverviewPage() {
  const { lang } = useLanguage();
  const cur = tCurrency(lang);
  const [range, setRange] = useState<'week' | 'month' | 'quarter'>('month');
  const [data, setData] = useState<DoctorAnalytics | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [confirmedBookings, setConfirmedBookings] = useState<BookingView[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoadingAnalytics(true);
    api
      .get<ApiResponse<DoctorAnalytics>>('/api/v1/doctor/analytics', { params: { range } })
      .then((r) => {
        if (!cancelled) setData(r.data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAnalytics(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range]);

  useEffect(() => {
    let cancelled = false;
    setLoadingBookings(true);
    api
      .get<ApiResponse<PageResponse<BookingView>>>('/api/v1/bookings/clinic', {
        params: { status: 'CONFIRMED', size: 20 },
      })
      .then((r) => {
        if (!cancelled) setConfirmedBookings(r.data.data.content);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingBookings(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'لوحة تحكم العيادة' : 'Clinic Overview'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar'
              ? 'متابعة المواعيد المؤكدة بعد التواصل، والمرضى اللي حضروا فعلياً، وحالة المديونية'
              : 'Track confirmed appointments, verified patient visits, follow-ups, and billing'}
          </p>
        </div>

        <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
          {(
            [
              ['week', 'الأسبوع', 'Week'],
              ['month', 'الشهر', 'Month'],
              ['quarter', '3 شهور', '3 Months'],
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

      {data && data.currentDebt >= data.creditLimit && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-3 text-amber-900 text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            {lang === 'ar'
              ? 'تنبيه: وصلت المديونية للحد الائتماني وتم إيقاف استقبال الحجوزات تلقائياً. يرجى تسوية العمولات من صفحة الشحن والتسويات لإعادة التفعيل.'
              : 'Notice: Credit limit reached — new bookings are auto-paused until you settle your balance in Billing.'}
          </span>
        </div>
      )}

      {data && data.strikesCount > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800 text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            {lang === 'ar'
              ? `تنبيه: يوجد ${data.strikesCount} مخالفة مسجلة على عيادتك. يرجى التأكد من مسح الرمز أو إدخال كود التحقق لكل مريض.`
              : `Warning: Your clinic has ${data.strikesCount} violation strike(s). Always check in patients via QR/OTP.`}
          </span>
        </div>
      )}

      {loadingAnalytics ? (
        <SkeletonStatGrid count={5} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 rf-fade-in">
          <StatCard
            label={lang === 'ar' ? 'مرضى حضروا فعلياً' : 'Completed Visits'}
            value={data?.completedPatients ?? '—'}
            sub={data ? `${data.attendanceRatePercent}% ${lang === 'ar' ? 'نسبة الحضور' : 'attendance'}` : undefined}
            icon={<CheckCircle2 className="w-5 h-5" />}
            accent="emerald"
          />
          <StatCard
            label={lang === 'ar' ? 'مواعيد مؤكدة (بعد التواصل)' : 'Confirmed Appointments'}
            value={data?.confirmedAppointments ?? '—'}
            sub={lang === 'ar' ? 'تم تأكيد الميعاد واتساب / هاتف' : 'Confirmed via WhatsApp / Phone'}
            icon={<CalendarClock className="w-5 h-5" />}
            accent="teal"
          />
          <StatCard
            label={lang === 'ar' ? 'إجمالي الحجوزات' : 'Total Bookings'}
            value={data?.totalBookings ?? '—'}
            icon={<CalendarCheck className="w-5 h-5" />}
            accent="teal"
          />
          <StatCard
            label={lang === 'ar' ? 'بانتظار متابعة الاستقبال' : 'Pending Follow-ups'}
            value={data?.pendingFollowUps ?? '—'}
            icon={<Clock className="w-5 h-5" />}
            accent="gold"
          />
          <StatCard
            label={lang === 'ar' ? 'المديونية الحالية' : 'Current Debt'}
            value={data ? `${data.currentDebt} ${cur}` : '—'}
            sub={data ? `${lang === 'ar' ? 'الحد الائتماني:' : 'Limit:'} ${data.creditLimit} ${cur}` : undefined}
            icon={<Wallet className="w-5 h-5" />}
            accent="rose"
          />
        </div>
      )}

      {/* Upcoming Confirmed Appointments (Patients Coming for Their Appointment) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[#0F4C5C]" />
            <h2 className="text-base font-extrabold text-[#0F4C5C]">
              {loadingBookings
                ? lang === 'ar'
                  ? 'الحالات المؤكدة القادمة في الميعاد'
                  : 'Confirmed Upcoming Appointments'
                : lang === 'ar'
                  ? `الحالات المؤكدة القادمة في الميعاد (${confirmedBookings.length})`
                  : `Confirmed Upcoming Appointments (${confirmedBookings.length})`}
            </h2>
          </div>
          <Link to="/doctor/bookings" className="text-xs font-extrabold text-[#0F4C5C] hover:underline">
            {lang === 'ar' ? 'عرض كل الحجوزات ←' : 'View All Bookings →'}
          </Link>
        </div>

        {loadingBookings ? (
          <SkeletonGroup className="grid gap-2.5" label={lang === 'ar' ? 'جاري تحميل المواعيد...' : 'Loading appointments...'}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Skeleton className="h-5 w-20 rounded-md" />
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-52" />
                </div>
                <Skeleton className="h-9 w-36 rounded-xl shrink-0" />
              </div>
            ))}
          </SkeletonGroup>
        ) : confirmedBookings.length > 0 ? (
          <div className="grid gap-2.5 rf-fade-in">
            {confirmedBookings.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[#EAF4F6] text-[#0F4C5C]">
                      {b.bookingCode}
                    </span>
                    <span className="font-extrabold text-slate-900 text-sm">{b.patientName}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-xs text-slate-600">
                    {b.preferredDate ? `${lang === 'ar' ? 'الميعاد:' : 'Date:'} ${b.preferredDate} • ` : ''}
                    <a href={`tel:${b.patientPhone}`} className="inline-flex items-center gap-1 font-mono text-[#0F4C5C] font-bold" dir="ltr">
                      <Phone className="w-3 h-3" /> {b.patientPhone}
                    </a>
                  </p>
                  {b.receptionNotes && (
                    <p className="text-xs text-slate-500">{b.receptionNotes}</p>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-black">
                  <Banknote className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? `المطلوب تحصيله: ${b.priceSnapshot} ${cur}`
                      : `To Collect: ${b.priceSnapshot} ${cur}`}
                  </span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-6 bg-slate-50 rounded-xl rf-fade-in">
            {lang === 'ar' ? 'لا توجد حالات مؤكدة قادمة حالياً' : 'No confirmed upcoming appointments right now'}
          </p>
        )}
      </section>

      {/* Doctor Cashflow Summary (Money In vs Money Out) */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">
          {lang === 'ar' ? 'ملخص الفلوس الداخلة والخارجة للعيادة (خلال الفترة المحددة)' : 'Clinic Cashflow Summary (Selected Period)'}
        </h2>
        {loadingAnalytics ? (
          <SkeletonStatGrid count={4} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 rf-fade-in">
            <StatCard
              label={lang === 'ar' ? 'الفلوس الداخلة (تحصيلات المرضى)' : 'Money In (Patient Revenue)'}
              value={data ? `${data.grossRevenue ?? 0} ${cur}` : '—'}
              sub={lang === 'ar' ? 'من الزيارات المكتملة' : 'From completed visits'}
              icon={<ArrowDownLeft className="w-5 h-5" />}
              accent="emerald"
            />
            <StatCard
              label={lang === 'ar' ? 'إجمالي العمولات المستحقة' : 'Total Commissions Charged'}
              value={data ? `${data.totalCommissionsCharged ?? 0} ${cur}` : '—'}
              sub={lang === 'ar' ? 'عمولة البلوجرز + رسوم المنصة' : 'Blogger + platform fee'}
              icon={<Coins className="w-5 h-5" />}
              accent="gold"
            />
            <StatCard
              label={lang === 'ar' ? 'الفلوس الخارجة (تسويات مدفوعة)' : 'Money Out (Paid Settlements)'}
              value={data ? `${data.totalPaidSettlements ?? 0} ${cur}` : '—'}
              sub={lang === 'ar' ? 'التحويلات المعتمدة لريفيرا' : 'Approved transfers to Refira'}
              icon={<ArrowUpRight className="w-5 h-5" />}
              accent="rose"
            />
            <StatCard
              label={lang === 'ar' ? 'صافي ربح العيادة' : 'Net Clinic Profit'}
              value={data ? `${data.netClinicProfit ?? 0} ${cur}` : '—'}
              sub={lang === 'ar' ? 'الداخل − العمولات' : 'Revenue − Commissions'}
              icon={<TrendingUp className="w-5 h-5" />}
              accent="teal"
            />
          </div>
        )}
      </section>

      {/* Patients Chart */}
      {loadingAnalytics ? (
        <SkeletonChart height={288} />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 rf-fade-in">
          <h2 className="text-base font-extrabold text-[#0F4C5C] mb-4">
            {lang === 'ar'
              ? 'معدل الحجوزات والمواعيد المؤكدة وحضور المرضى'
              : 'Bookings, Confirmed Appointments & Completed Visits Trend'}
          </h2>
          <div className="h-72 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.chart ?? []}>
                <defs>
                  <linearGradient id="refiraTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F4C5C" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0F4C5C" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="refiraSky" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="refiraGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="totalBookings"
                  name={lang === 'ar' ? 'إجمالي الحجوزات' : 'Total Bookings'}
                  stroke="#F59E0B"
                  fill="url(#refiraGold)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="confirmedAppointments"
                  name={lang === 'ar' ? 'مواعيد مؤكدة (بعد التواصل)' : 'Confirmed Appointments'}
                  stroke="#0284C7"
                  fill="url(#refiraSky)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="completedPatients"
                  name={lang === 'ar' ? 'مرضى حضروا فعلياً' : 'Completed Patients'}
                  stroke="#0F4C5C"
                  fill="url(#refiraTeal)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
