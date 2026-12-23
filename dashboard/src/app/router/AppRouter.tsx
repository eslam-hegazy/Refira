import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from '../guards/ProtectedRoute';
import { LandingHomePage } from '../../features/landing/LandingHomePage';
import { HomePage as WebsiteHomePage } from '../../features/website/pages/home/HomePage';
import { OffersPage } from '../../features/website/pages/offers/OffersPage';
import { OfferDetailsPage } from '../../features/website/pages/offer-details/OfferDetailsPage';
import { BookingSuccessPage } from '../../features/website/pages/booking-success/BookingSuccessPage';
import { MyBookingsPage } from '../../features/website/pages/my-bookings/MyBookingsPage';
import { ClinicProfilePage } from '../../features/website/features/clinics/ClinicProfilePage';
import { DoctorPublicProfilePage } from '../../features/website/features/clinics/DoctorPublicProfilePage';
import { ReferralRedirectPage } from '../../features/website/features/affiliate-tracking/ReferralRedirectPage';
import { LoginPage } from '../../features/auth/LoginPage';
import { RegisterPage } from '../../features/auth/RegisterPage';
import { AdminLayout } from '../../features/admin/AdminLayout';
import { AdminOverviewPage } from '../../features/admin/overview/AdminOverviewPage';
import { AdminMedicinesFuturePage } from '../../features/admin/medicines/AdminMedicinesFuturePage';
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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<LandingHomePage />} />
        <Route path="/explore" element={<WebsiteHomePage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/offers/:offerToken" element={<OfferDetailsPage />} />
        <Route path="/clinics/:clinicToken" element={<ClinicProfilePage />} />
        <Route path="/clinics/:clinicToken/doctors/:doctorKey" element={<DoctorPublicProfilePage />} />
        <Route path="/r/:refCode" element={<ReferralRedirectPage />} />
        <Route path="/booking-success" element={<BookingSuccessPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Admin Workspace */}
        <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'FINANCE_ADMIN', 'SUPPORT_AGENT']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="medicines" element={<AdminMedicinesFuturePage />} />
            <Route path="leads" element={<Navigate to="/admin/medicines" replace />} />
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
