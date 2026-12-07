package com.refira.dashboard.booking.repository;

import com.refira.dashboard.booking.audit.BookingAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BookingAuditLogRepository extends JpaRepository<BookingAuditLog, Long> {
    List<BookingAuditLog> findByBookingIdOrderByCreatedAtAsc(Long bookingId);
}
