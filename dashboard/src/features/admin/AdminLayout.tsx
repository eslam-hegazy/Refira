import { Outlet } from 'react-router-dom';
import { Bot, Building2, CalendarCheck, CheckSquare, LayoutDashboard, Pill, Settings, Wallet } from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';
import { useAuth } from '../../app/providers/AuthContext';

const baseAdminNav: NavItem[] = [
  { to: '/admin', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: <LayoutDashboard className="w-5 h-5" />, end: true },
  { to: '/admin/medicines', labelAr: 'الأدوية والمنتجات', labelEn: 'Medicines Store', icon: <Pill className="w-5 h-5" />, badgeAr: 'قريباً', badgeEn: 'Soon' },
  { to: '/admin/approvals', labelAr: 'الموافقات والعروض', labelEn: 'Approvals', icon: <CheckSquare className="w-5 h-5" /> },
  { to: '/admin/clinics', labelAr: 'العيادات والمخالفات', labelEn: 'Clinics & Strikes', icon: <Building2 className="w-5 h-5" /> },
  { to: '/admin/bookings', labelAr: 'الحجوزات وسجل التعديلات', labelEn: 'Bookings & Audit', icon: <CalendarCheck className="w-5 h-5" /> },
  { to: '/admin/finance', labelAr: 'التسويات والسحب', labelEn: 'Settlements & Payouts', icon: <Wallet className="w-5 h-5" /> },
  { to: '/admin/settings', labelAr: 'إعدادات المنصة', labelEn: 'Settings', icon: <Settings className="w-5 h-5" /> },
];

const superAdminOnlyNav: NavItem = {
  to: '/admin/social-agent',
  labelAr: 'التسويق الذكي (AI)',
  labelEn: 'AI Social Agent',
  icon: <Bot className="w-5 h-5" />,
};

export function AdminLayout() {
  const { user } = useAuth();
  const navItems = user?.role === 'SUPER_ADMIN' ? [...baseAdminNav, superAdminOnlyNav] : baseAdminNav;
  return (
    <DashboardShell navItems={navItems}>
      <Outlet />
    </DashboardShell>
  );
}
