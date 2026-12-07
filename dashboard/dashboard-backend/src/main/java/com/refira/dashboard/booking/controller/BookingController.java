package com.refira.dashboard.booking.controller;

import com.refira.dashboard.booking.audit.BookingAuditLog;
import com.refira.dashboard.booking.dto.BookingView;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.service.BookingManagementService;
import com.refira.dashboard.booking.service.BookingManagementService.*;
import com.refira.dashboard.clinic.entity.ClinicViolation;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class BookingController {

    private final BookingManagementService service;

    public BookingController(BookingManagementService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/bookings/clinic")
    @PreAuthorize("hasAuthority('BOOKING_VIEW')")
    @Tag(name = "03-D. Receptionist & Doctor — Bookings & QR/OTP Check-in")
    @Operation(summary = "List bookings for the authenticated doctor/receptionist's clinic (omits otpCode & qrToken)")
    public ApiResponse<Page<BookingView>> clinicQueue(@AuthenticationPrincipal AuthenticatedUser user,
                                                      @RequestParam(required = false) BookingStatus status,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.listClinicBookings(user, status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .map(BookingView::from));
    }

    @PatchMapping("/api/v1/bookings/{bookingId}/follow-up")
    @PreAuthorize("hasAuthority('BOOKING_FOLLOWUP')")
    @Tag(name = "03-D. Receptionist & Doctor — Bookings & QR/OTP Check-in")
    @Operation(summary = "Update follow-up status (CONTACTED, CONFIRMED, NO_SHOW, CANCELLED) and call notes")
    public ApiResponse<BookingView> followUp(@AuthenticationPrincipal AuthenticatedUser user,
                                             @PathVariable Long bookingId,
                                             @Valid @RequestBody FollowUpRequest req) {
        return ApiResponse.ok("Booking updated", BookingView.from(service.updateFollowUp(user, bookingId, req)));
    }

    @PostMapping("/api/v1/bookings/check-in")
    @PreAuthorize("hasAuthority('BOOKING_CHECKIN')")
    @Tag(name = "03-D. Receptionist & Doctor — Bookings & QR/OTP Check-in")
    @Operation(summary = "Confirm patient arrival via QR token scan OR manual bookingCode + otpCode")
    public ApiResponse<BookingView> checkIn(@AuthenticationPrincipal AuthenticatedUser user,
                                            @Valid @RequestBody CheckInRequest req) {
        return ApiResponse.ok("Patient checked in successfully", BookingView.from(service.checkIn(user, req)));
    }

    @GetMapping("/api/v1/admin/bookings/{bookingId}/audit")
    @PreAuthorize("hasAuthority('ADMIN_BOOKINGS')")
    @Tag(name = "03-B6. Admin — Bookings Audit & Strikes")
    @Operation(summary = "View immutable status change history for a booking")
    public ApiResponse<List<BookingAuditLog>> auditLogs(@PathVariable Long bookingId) {
        return ApiResponse.ok(service.auditLogs(bookingId));
    }

    @PostMapping("/api/v1/admin/clinics/{clinicId}/violations")
    @PreAuthorize("hasAuthority('ADMIN_VIOLATIONS')")
    @Tag(name = "03-B6. Admin — Bookings Audit & Strikes")
    @Operation(summary = "Issue a verified anti-bypass strike on a clinic (WARNING -> RESTRICTED -> SUSPENDED) and optionally force-complete booking")
    public ResponseEntity<ApiResponse<ClinicViolation>> issueStrike(@PathVariable Long clinicId,
                                                                    @Valid @RequestBody IssueStrikeRequest req,
                                                                    @AuthenticationPrincipal AuthenticatedUser admin) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Violation recorded", service.issueClinicStrike(clinicId, req, admin)));
    }

    @GetMapping("/api/v1/admin/clinics/{clinicId}/violations")
    @PreAuthorize("hasAuthority('ADMIN_VIOLATIONS')")
    @Tag(name = "03-B6. Admin — Bookings Audit & Strikes")
    @Operation(summary = "List violation/strike history for a clinic")
    public ApiResponse<List<ClinicViolation>> violations(@PathVariable Long clinicId) {
        return ApiResponse.ok(service.clinicViolations(clinicId));
    }
}
