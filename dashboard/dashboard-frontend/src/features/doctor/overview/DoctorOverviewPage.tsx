import { useEffect, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CalendarCheck, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { ApiResponse, DoctorAnalytics } from '../../../services/api/types';

export function DoctorOverviewPage() {
  const { lang } = useLanguage();
  const [range, setRange] = useState<'week' | 'month' | 'quarter'>('month');
  const [data, setData] = useState<DoctorAnalytics | null>(null);

  useEffect(() => {
    api
      .get<ApiResponse<DoctorAnalytics>>('/api/v1/doctor/analytics', { params: { range } })
      .then((r) => setData(r.data.data));
  }, [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#0F4C5C]">
            {lang === 'ar' ? 'لوحة تحكم العيادة' : 'Clinic Overview'}
          </h1>
          <p className="text-sm text-slate-500">
            {lang === 'ar' ? 'متابعة عدد المرضى المؤكدين وحالة المتابعة والمديونية' : 'Track verified patient visits, follow-ups, and billing'}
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

      {data && data.strikesCount > 0 && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-800 text-sm font-bold">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            {lang === 'ar'
              ? `تنبيه: يوجد ${data.strikesCount} مخالفة مسجلة على عيادتك. يرجى التأكد من مسح QR أو إدخال الكود لكل مريض.`
              : `Warning: Your clinic has ${data.strikesCount} violation strike(s). Always check in patients via QR/OTP.`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label={lang === 'ar' ? 'المرضى اللي حضروا فعلياً' : 'Completed Visits'}
          value={data?.completedPatients ?? '—'}
          sub={data ? `${data.attendanceRatePercent}% ${lang === 'ar' ? 'نسبة الحضور' : 'attendance'}` : undefined}
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="emerald"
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
          value={data ? `${data.currentDebt} EGP` : '—'}
          sub={data ? `${lang === 'ar' ? 'الحد الائتماني:' : 'Limit:'} ${data.creditLimit} EGP` : undefined}
          icon={<Wallet className="w-5 h-5" />}
          accent="rose"
        />
      </div>

      {/* Patients Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-[#0F4C5C] mb-4">
          {lang === 'ar' ? 'معدل حضور المرضى والحجوزات' : 'Completed Patients & Bookings Trend'}
        </h2>
        <div className="h-72 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.chart ?? []}>
              <defs>
                <linearGradient id="refiraTeal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0F4C5C" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#0F4C5C" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="refiraGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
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
    </div>
  );
}
