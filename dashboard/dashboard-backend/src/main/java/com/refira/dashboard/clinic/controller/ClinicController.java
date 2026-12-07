package com.refira.dashboard.clinic.controller;

import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;

@RestController
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class ClinicController {

    public record UpdateMyClinicRequest(
            @Size(min = 2, max = 150) String name,
            @Size(max = 300) String address,
            @Size(max = 20) String phone,
            Boolean acceptingBookings
    ) {}

    public record AdminUpdateClinicRequest(
            ClinicStatus status,
            @DecimalMin("0.00") BigDecimal creditLimit,
            @Size(max = 100) String licenseNumber,
            Boolean verify
    ) {}

    private final ClinicRepository clinicRepository;

    public ClinicController(ClinicRepository clinicRepository) {
        this.clinicRepository = clinicRepository;
    }

    @GetMapping("/api/v1/doctor/clinic")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Tag(name = "03-C1. Doctor — Clinic Profile")
    @Operation(summary = "Get authenticated doctor's own clinic profile, debt, credit limit, and strikes")
    public ApiResponse<Clinic> myClinic(@AuthenticationPrincipal AuthenticatedUser user) {
        Clinic clinic = clinicRepository.findById(user.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        return ApiResponse.ok(clinic);
    }

    @PatchMapping("/api/v1/doctor/clinic")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional
    @Tag(name = "03-C1. Doctor — Clinic Profile")
    @Operation(summary = "Update own clinic profile or pause/resume accepting bookings")
    public ApiResponse<Clinic> updateMyClinic(@AuthenticationPrincipal AuthenticatedUser user,
                                              @Valid @RequestBody UpdateMyClinicRequest req) {
        Clinic clinic = clinicRepository.findById(user.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (req.name() != null && !req.name().isBlank()) clinic.setName(req.name().trim());
        if (req.address() != null) clinic.setAddress(req.address().trim());
        if (req.phone() != null) clinic.setPhone(req.phone().trim());
        if (req.acceptingBookings() != null) clinic.setAcceptingBookings(req.acceptingBookings());
        return ApiResponse.ok("Clinic updated", clinicRepository.save(clinic));
    }

    @GetMapping("/api/v1/admin/clinics")
    @PreAuthorize("hasAuthority('ADMIN_CLINICS')")
    @Tag(name = "03-B3. Admin — Clinics")
    @Operation(summary = "List all clinics (optionally filtered by status)")
    public ApiResponse<Page<Clinic>> listClinics(@RequestParam(required = false) ClinicStatus status,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Clinic> result = (status != null) ? clinicRepository.findByStatus(status, pageable) : clinicRepository.findAll(pageable);
        return ApiResponse.ok(result);
    }

    @PatchMapping("/api/v1/admin/clinics/{clinicId}")
    @PreAuthorize("hasAuthority('ADMIN_CLINICS')")
    @Transactional
    @Tag(name = "03-B3. Admin — Clinics")
    @Operation(summary = "Verify clinic license, update status, or adjust credit limit")
    public ApiResponse<Clinic> adminUpdateClinic(@PathVariable Long clinicId,
                                                 @Valid @RequestBody AdminUpdateClinicRequest req,
                                                 @AuthenticationPrincipal AuthenticatedUser admin) {
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (req.status() != null) clinic.setStatus(req.status());
        if (req.creditLimit() != null) clinic.setCreditLimit(req.creditLimit());
        if (req.licenseNumber() != null) clinic.setLicenseNumber(req.licenseNumber().trim());
        if (Boolean.TRUE.equals(req.verify())) {
            clinic.setVerifiedAt(Instant.now());
            clinic.setVerifiedByAdminId(admin.userId());
            if (clinic.getStatus() == ClinicStatus.PENDING_APPROVAL) {
                clinic.setStatus(ClinicStatus.ACTIVE);
            }
        }
        return ApiResponse.ok("Clinic updated", clinicRepository.save(clinic));
    }
}
