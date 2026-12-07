import { useEffect, useState } from 'react';
import { Building2, CalendarCheck, Clock, Megaphone, ShieldAlert, Stethoscope } from 'lucide-react';
import { StatCard } from '../../../components/ui/StatCard';
import { useLanguage } from '../../../app/providers/LanguageContext';
import { api } from '../../../services/api/client';
import type { ApiResponse } from '../../../services/api/types';

interface AdminOverview {
  totalDoctors: number;
  totalBloggers: number;
  pendingUsers: number;
  activeClinics: number;
  suspendedClinics: number;
  totalBookings: number;
}

export function AdminOverviewPage() {
  const { lang } = useLanguage();
  const [data, setData] = useState<AdminOverview | null>(null);

  useEffect(() => {
    api.get<ApiResponse<AdminOverview>>('/api/v1/admin/analytics/overview').then((r) => setData(r.data.data));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-[#0F4C5C]">
          {lang === 'ar' ? 'لوحة تحكم الإدارة' : 'Admin Overview'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {lang === 'ar' ? 'متابعة المنصة، التسجيلات، العيادات، والماليات' : 'Monitor platform growth, clinics, and financials'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard label={lang === 'ar' ? 'إجمالي الأطباء' : 'Total Doctors'} value={data?.totalDoctors ?? '—'} icon={<Stethoscope className="w-5 h-5" />} accent="teal" />
        <StatCard label={lang === 'ar' ? 'إجمالي البلوجرز' : 'Total Bloggers'} value={data?.totalBloggers ?? '—'} icon={<Megaphone className="w-5 h-5" />} accent="gold" />
        <StatCard label={lang === 'ar' ? 'حسابات بانتظار الموافقة' : 'Pending Approvals'} value={data?.pendingUsers ?? '—'} icon={<Clock className="w-5 h-5" />} accent="gold" />
        <StatCard label={lang === 'ar' ? 'العيادات النشطة' : 'Active Clinics'} value={data?.activeClinics ?? '—'} icon={<Building2 className="w-5 h-5" />} accent="emerald" />
        <StatCard label={lang === 'ar' ? 'عيادات موقوفة' : 'Suspended Clinics'} value={data?.suspendedClinics ?? '—'} icon={<ShieldAlert className="w-5 h-5" />} accent="rose" />
        <StatCard label={lang === 'ar' ? 'إجمالي الحجوزات' : 'Total Bookings'} value={data?.totalBookings ?? '—'} icon={<CalendarCheck className="w-5 h-5" />} accent="teal" />
      </div>
    </div>
  );
}
