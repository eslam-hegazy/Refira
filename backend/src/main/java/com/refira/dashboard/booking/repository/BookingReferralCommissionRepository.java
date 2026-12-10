package com.refira.dashboard.booking.repository;

import com.refira.dashboard.booking.entity.BookingReferralCommission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingReferralCommissionRepository extends JpaRepository<BookingReferralCommission, Long> {
    List<BookingReferralCommission> findByBookingIdAndSettledFalse(Long bookingId);
    List<BookingReferralCommission> findByBookingId(Long bookingId);
}
