import { Outlet } from 'react-router-dom';
import { Building2, CalendarCheck, CheckSquare, LayoutDashboard, Settings, UserPlus, Wallet } from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';

const adminNav: NavItem[] = [
  { to: '/admin', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: <LayoutDashboard className="w-5 h-5" />, end: true },
  { to: '/admin/leads', labelAr: 'تسجيلات اللاندنج', labelEn: 'Landing Leads', icon: <UserPlus className="w-5 h-5" /> },
  { to: '/admin/approvals', labelAr: 'الموافقات والعروض', labelEn: 'Approvals', icon: <CheckSquare className="w-5 h-5" /> },
  { to: '/admin/clinics', labelAr: 'العيادات والمخالفات', labelEn: 'Clinics & Strikes', icon: <Building2 className="w-5 h-5" /> },
  { to: '/admin/bookings', labelAr: 'الحجوزات وسجل التعديلات', labelEn: 'Bookings & Audit', icon: <CalendarCheck className="w-5 h-5" /> },
  { to: '/admin/finance', labelAr: 'التسويات والسحب', labelEn: 'Settlements & Payouts', icon: <Wallet className="w-5 h-5" /> },
  { to: '/admin/settings', labelAr: 'إعدادات المنصة', labelEn: 'Settings', icon: <Settings className="w-5 h-5" /> },
];

export function AdminLayout() {
  return (
    <DashboardShell navItems={adminNav}>
      <Outlet />
    </DashboardShell>
  );
}
