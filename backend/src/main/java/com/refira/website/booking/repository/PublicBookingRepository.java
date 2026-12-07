package com.refira.website.booking.repository;

import com.refira.website.booking.entity.PublicBooking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;

public interface PublicBookingRepository extends JpaRepository<PublicBooking, Long> {
    boolean existsByBookingCode(String bookingCode);
    long countByServiceIdAndCreatedAtAfter(Long serviceId, Instant after);
    boolean existsByPatientPhoneAndServiceIdAndCreatedAtAfter(String patientPhone, Long serviceId, Instant after);
    boolean existsByPatientPhoneAndClinicIdAndStatusInAndCreatedAtAfter(
            String patientPhone, Long clinicId, Collection<String> statuses, Instant after
    );
}
