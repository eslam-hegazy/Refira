package com.refira.dashboard.booking.controller;

import com.refira.dashboard.booking.audit.BookingAuditLog;
import com.refira.dashboard.booking.dto.BookingView;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.service.AntiBypassMonitorService;
import com.refira.dashboard.booking.service.AntiBypassMonitorService.ClinicRiskAlert;
import com.refira.dashboard.booking.service.BookingManagementService;
import com.refira.dashboard.booking.service.BookingManagementService.*;
import com.refira.dashboard.clinic.entity.ClinicViolation;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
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
public class BookingController {

    private final BookingManagementService service;
    private final AntiBypassMonitorService riskMonitor;

    public BookingController(BookingManagementService service, AntiBypassMonitorService riskMonitor) {
        this.service = service;
        this.riskMonitor = riskMonitor;
    }

    @GetMapping("/api/v1/bookings/clinic")
    @PreAuthorize("hasAuthority('BOOKING_VIEW')")
    public ApiResponse<Page<BookingView>> clinicQueue(@AuthenticationPrincipal AuthenticatedUser user,
                                                      @RequestParam(required = false) BookingStatus status,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.listClinicBookings(user, status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .map(BookingView::from));
    }

    @PatchMapping("/api/v1/bookings/{bookingId}/follow-up")
    @PreAuthorize("hasAuthority('BOOKING_FOLLOWUP')")
    public ApiResponse<BookingView> followUp(@AuthenticationPrincipal AuthenticatedUser user,
                                             @PathVariable Long bookingId,
                                             @Valid @RequestBody FollowUpRequest req) {
        return ApiResponse.ok("Booking updated", BookingView.from(service.updateFollowUp(user, bookingId, req)));
    }

    @PostMapping("/api/v1/bookings/check-in")
    @PreAuthorize("hasAuthority('BOOKING_CHECKIN')")
    public ApiResponse<BookingView> checkIn(@AuthenticationPrincipal AuthenticatedUser user,
                                            @Valid @RequestBody CheckInRequest req) {
        return ApiResponse.ok("Patient checked in successfully", BookingView.from(service.checkIn(user, req)));
    }

    @GetMapping("/api/v1/admin/bookings")
    @PreAuthorize("hasAuthority('ADMIN_BOOKINGS')")
    public ApiResponse<Page<BookingView>> adminListBookings(@RequestParam(required = false) Long clinicId,
                                                            @RequestParam(required = false) BookingStatus status,
                                                            @RequestParam(defaultValue = "0") int page,
                                                            @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.listAllBookingsForAdmin(clinicId, status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)))
                .map(BookingView::from));
    }

    @GetMapping("/api/v1/admin/clinics/risk-alerts")
    @PreAuthorize("hasAuthority('ADMIN_VIOLATIONS')")
    public ApiResponse<List<ClinicRiskAlert>> riskAlerts() {
        return ApiResponse.ok(riskMonitor.computeRiskAlerts());
    }

    @GetMapping("/api/v1/admin/bookings/{bookingId}/audit")
    @PreAuthorize("hasAuthority('ADMIN_BOOKINGS')")
    public ApiResponse<List<BookingAuditLog>> auditLogs(@PathVariable Long bookingId) {
        return ApiResponse.ok(service.auditLogs(bookingId));
    }

    @PostMapping("/api/v1/admin/clinics/{clinicId}/violations")
    @PreAuthorize("hasAuthority('ADMIN_VIOLATIONS')")
    public ResponseEntity<ApiResponse<ClinicViolation>> issueStrike(@PathVariable Long clinicId,
                                                                    @Valid @RequestBody IssueStrikeRequest req,
                                                                    @AuthenticationPrincipal AuthenticatedUser admin) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Violation recorded", service.issueClinicStrike(clinicId, req, admin)));
    }

    @GetMapping("/api/v1/admin/clinics/{clinicId}/violations")
    @PreAuthorize("hasAuthority('ADMIN_VIOLATIONS')")
    public ApiResponse<List<ClinicViolation>> violations(@PathVariable Long clinicId) {
        return ApiResponse.ok(service.clinicViolations(clinicId));
    }
}
