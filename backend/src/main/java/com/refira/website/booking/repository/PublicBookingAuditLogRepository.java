package com.refira.website.booking.repository;

import com.refira.website.booking.entity.PublicBookingAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicBookingAuditLogRepository extends JpaRepository<PublicBookingAuditLog, Long> {
}
