package com.refira.dashboard.booking.dto;

import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Safe DTO for clinic/receptionist booking responses.
 * Intentionally omits otpCode and qrToken so staff cannot self-check-in patients without physical presence.
 */
public record BookingView(
        Long id,
        String bookingCode,
        Long clinicId,
        Long serviceId,
        Long affiliateLinkId,
        String patientName,
        String patientPhone,
        LocalDate preferredDate,
        BigDecimal priceSnapshot,
        BigDecimal bloggerCommissionPercentSnapshot,
        BigDecimal bloggerCommissionAmount,
        BigDecimal platformFeeAmount,
        BookingStatus status,
        String receptionNotes,
        Long checkedInByUserId,
        Instant checkedInAt,
        boolean settledWithClinic,
        Instant createdAt,
        Instant updatedAt
) {
    public static BookingView from(Booking b) {
        return new BookingView(
                b.getId(), b.getBookingCode(), b.getClinicId(), b.getServiceId(), b.getAffiliateLinkId(),
                b.getPatientName(), b.getPatientPhone(), b.getPreferredDate(),
                b.getPriceSnapshot(), b.getBloggerCommissionPercentSnapshot(),
                b.getBloggerCommissionAmount(), b.getPlatformFeeAmount(),
                b.getStatus(), b.getReceptionNotes(), b.getCheckedInByUserId(),
                b.getCheckedInAt(), b.isSettledWithClinic(), b.getCreatedAt(), b.getUpdatedAt()
        );
    }
}
