import { Outlet } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';

const receptionistNav: NavItem[] = [
  { to: '/receptionist', labelAr: 'طابور الحجوزات', labelEn: 'Bookings Queue', icon: <CalendarCheck className="w-5 h-5" />, end: true },
];

export function ReceptionistLayout() {
  return (
    <DashboardShell navItems={receptionistNav}>
      <Outlet />
    </DashboardShell>
  );
}
