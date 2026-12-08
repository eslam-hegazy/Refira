import { Outlet } from 'react-router-dom';
import { BarChart3, Building2, CalendarCheck, CreditCard, Gift, Sparkles, Users } from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';

const doctorNav: NavItem[] = [
  { to: '/doctor', labelAr: 'الإحصائيات والجراف', labelEn: 'Overview & Charts', icon: <BarChart3 className="w-5 h-5" />, end: true },
  { to: '/doctor/bookings', labelAr: 'الحجوزات والاستقبال', labelEn: 'Bookings & Check-In', icon: <CalendarCheck className="w-5 h-5" /> },
  { to: '/doctor/services', labelAr: 'العروض والعمولات', labelEn: 'Services & Commissions', icon: <Sparkles className="w-5 h-5" /> },
  { to: '/doctor/staff', labelAr: 'موظفي الاستقبال', labelEn: 'Receptionists', icon: <Users className="w-5 h-5" /> },
  { to: '/doctor/billing', labelAr: 'الشحن والتسويات', labelEn: 'Billing & InstaPay', icon: <CreditCard className="w-5 h-5" /> },
  { to: '/doctor/partner-referrals', labelAr: 'دعوة شركاء (اربح عمولة)', labelEn: 'Invite Partners', icon: <Gift className="w-5 h-5" /> },
  { to: '/doctor/profile', labelAr: 'ملف العيادة', labelEn: 'Clinic Profile', icon: <Building2 className="w-5 h-5" /> },
];

export function DoctorLayout() {
  return (
    <DashboardShell navItems={doctorNav}>
      <Outlet />
    </DashboardShell>
  );
}
