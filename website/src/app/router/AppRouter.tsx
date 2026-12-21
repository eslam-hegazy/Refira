import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from '../../pages/home/HomePage';
import { OffersPage } from '../../pages/offers/OffersPage';
import { OfferDetailsPage } from '../../pages/offer-details/OfferDetailsPage';
import { BookingSuccessPage } from '../../pages/booking-success/BookingSuccessPage';
import { MyBookingsPage } from '../../pages/my-bookings/MyBookingsPage';
import { ClinicProfilePage } from '../../features/clinics/ClinicProfilePage';
import { DoctorPublicProfilePage } from '../../features/clinics/DoctorPublicProfilePage';
import { ReferralRedirectPage } from '../../features/affiliate-tracking/ReferralRedirectPage';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/offers" element={<OffersPage />} />
        <Route path="/offers/:offerToken" element={<OfferDetailsPage />} />
        <Route path="/clinics/:clinicToken" element={<ClinicProfilePage />} />
        <Route path="/clinics/:clinicToken/doctors/:doctorKey" element={<DoctorPublicProfilePage />} />
        <Route path="/r/:refCode" element={<ReferralRedirectPage />} />
        <Route path="/booking-success" element={<BookingSuccessPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
