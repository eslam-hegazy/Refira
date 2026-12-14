import { Outlet } from 'react-router-dom';
import { Gift, LayoutDashboard, Link2, Store, Wallet } from 'lucide-react';
import { DashboardShell, type NavItem } from '../../components/layout/DashboardShell';

const bloggerNav: NavItem[] = [
  { to: '/blogger', labelAr: 'لوحة التحكم', labelEn: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, end: true },
  { to: '/blogger/marketplace', labelAr: 'سوق العروض والعيادات', labelEn: 'Marketplace', icon: <Store className="w-5 h-5" /> },
  { to: '/blogger/links', labelAr: 'لينكات الحجز والتفاصيل', labelEn: 'My Referral Links', icon: <Link2 className="w-5 h-5" /> },
  { to: '/blogger/wallet', labelAr: 'المحفظة والسحب', labelEn: 'Wallet & Payouts', icon: <Wallet className="w-5 h-5" /> },
  { to: '/blogger/partner-referrals', labelAr: 'دعوة شركاء (اربح عمولة)', labelEn: 'Invite Partners', icon: <Gift className="w-5 h-5" /> },
];

export function BloggerLayout() {
  return (
    <DashboardShell navItems={bloggerNav}>
      <Outlet />
    </DashboardShell>
  );
}
