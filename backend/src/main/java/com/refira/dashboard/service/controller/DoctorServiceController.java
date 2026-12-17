package com.refira.dashboard.service.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceStatus;
import com.refira.dashboard.service.service.ClinicOfferService;
import com.refira.dashboard.service.service.ClinicOfferService.UpsertServiceRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/doctor/services")
public class DoctorServiceController {

    public record UpdateServiceStatusRequest(@NotNull ServiceStatus status) {}
    public record UpdateServiceFeaturedRequest(boolean featured) {}

    private final ClinicOfferService offerService;
    private final PlatformSettingService settingService;

    public DoctorServiceController(ClinicOfferService offerService, PlatformSettingService settingService) {
        this.offerService = offerService;
        this.settingService = settingService;
    }

    @GetMapping("/commission-floor")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    public ApiResponse<Map<String, BigDecimal>> commissionFloor() {
        BigDecimal min = settingService.getDecimal(PlatformSettingService.MIN_BLOGGER_COMMISSION, new BigDecimal("12.00"));
        BigDecimal platformFee = settingService.getDecimal(PlatformSettingService.PLATFORM_FEE, new BigDecimal("4.00"));
        return ApiResponse.ok(Map.of(
                "minBloggerCommissionPercent", min,
                "platformFeePercent", platformFee
        ));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    public ApiResponse<List<ClinicService>> list(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(offerService.listMyServices(doctor));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    public ResponseEntity<ApiResponse<ClinicService>> create(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                             @Valid @RequestBody UpsertServiceRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Service submitted for approval", offerService.create(doctor, req)));
    }

    @PutMapping("/{serviceId}")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    public ApiResponse<ClinicService> update(@AuthenticationPrincipal AuthenticatedUser doctor,
                                             @PathVariable Long serviceId,
                                             @Valid @RequestBody UpsertServiceRequest req) {
        return ApiResponse.ok("Service updated", offerService.update(doctor, serviceId, req));
    }

    @PatchMapping("/{serviceId}/status")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    public ApiResponse<ClinicService> updateStatus(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                   @PathVariable Long serviceId,
                                                   @Valid @RequestBody UpdateServiceStatusRequest req) {
        return ApiResponse.ok("Service status updated", offerService.updateStatus(doctor, serviceId, req.status()));
    }

    @PatchMapping("/{serviceId}/featured")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    @Operation(summary = "Mark or unmark a clinic service as Featured (highlighted in blogger marketplace & public website)")
    public ApiResponse<ClinicService> updateFeatured(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                     @PathVariable Long serviceId,
                                                     @RequestBody UpdateServiceFeaturedRequest req) {
        return ApiResponse.ok("Service featured status updated", offerService.updateFeatured(doctor, serviceId, req.featured()));
    }
}
