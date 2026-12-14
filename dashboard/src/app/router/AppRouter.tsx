import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { getHomeRouteForRole, useAuth } from '../providers/AuthContext';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { LoginPage } from '../../features/auth/LoginPage';
import { RegisterPage } from '../../features/auth/RegisterPage';
import { AdminLayout } from '../../features/admin/AdminLayout';
import { AdminOverviewPage } from '../../features/admin/overview/AdminOverviewPage';
import { AdminLeadsPage } from '../../features/admin/approvals/AdminLeadsPage';
import { AdminApprovalsPage } from '../../features/admin/approvals/AdminApprovalsPage';
import { AdminClinicsPage } from '../../features/admin/audit/AdminClinicsPage';
import { AdminBookingsPage } from '../../features/admin/audit/AdminBookingsPage';
import { AdminFinancePage } from '../../features/admin/settlements/AdminFinancePage';
import { AdminSettingsPage } from '../../features/admin/overview/AdminSettingsPage';
import { SocialAgentPage } from '../../features/admin/social-agent/SocialAgentPage';
import { DoctorLayout } from '../../features/doctor/DoctorLayout';
import { DoctorOverviewPage } from '../../features/doctor/overview/DoctorOverviewPage';
import { DoctorServicesPage } from '../../features/doctor/services/DoctorServicesPage';
import { DoctorStaffPage } from '../../features/doctor/staff/DoctorStaffPage';
import { DoctorBillingPage } from '../../features/doctor/billing/DoctorBillingPage';
import { DoctorClinicProfilePage } from '../../features/doctor/profile/DoctorClinicProfilePage';
import { ReceptionistLayout } from '../../features/receptionist/ReceptionistLayout';
import { ClinicBookingsPage } from '../../features/receptionist/bookings-queue/ClinicBookingsPage';
import { BloggerLayout } from '../../features/blogger/BloggerLayout';
import { BloggerOverviewPage } from '../../features/blogger/overview/BloggerOverviewPage';
import { BloggerMarketplacePage } from '../../features/blogger/marketplace/BloggerMarketplacePage';
import { BloggerReferralsPage } from '../../features/blogger/referrals/BloggerReferralsPage';
import { BloggerWalletPage } from '../../features/blogger/wallet/BloggerWalletPage';
import { PartnerReferralsPage } from '../../features/partner-referrals/PartnerReferralsPage';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomeRouteForRole(user.role)} replace />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Admin Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="leads" element={<AdminLeadsPage />} />
            <Route path="approvals" element={<AdminApprovalsPage />} />
            <Route path="clinics" element={<AdminClinicsPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="finance" element={<AdminFinancePage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route path="social-agent" element={<SocialAgentPage />} />
            </Route>
          </Route>
        </Route>

        {/* Doctor Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['DOCTOR']} />}>
          <Route path="/doctor" element={<DoctorLayout />}>
            <Route index element={<DoctorOverviewPage />} />
            <Route path="bookings" element={<ClinicBookingsPage />} />
            <Route path="services" element={<DoctorServicesPage />} />
            <Route path="staff" element={<DoctorStaffPage />} />
            <Route path="billing" element={<DoctorBillingPage />} />
            <Route path="partner-referrals" element={<PartnerReferralsPage />} />
            <Route path="profile" element={<DoctorClinicProfilePage />} />
          </Route>
        </Route>

        {/* Receptionist Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['RECEPTIONIST']} />}>
          <Route path="/receptionist" element={<ReceptionistLayout />}>
            <Route index element={<ClinicBookingsPage />} />
          </Route>
        </Route>

        {/* Blogger Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['BLOGGER']} />}>
          <Route path="/blogger" element={<BloggerLayout />}>
            <Route index element={<BloggerOverviewPage />} />
            <Route path="marketplace" element={<BloggerMarketplacePage />} />
            <Route path="links" element={<BloggerReferralsPage />} />
            <Route path="wallet" element={<BloggerWalletPage />} />
            <Route path="partner-referrals" element={<PartnerReferralsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
