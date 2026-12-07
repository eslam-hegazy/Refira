package com.refira.dashboard.service.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceStatus;
import com.refira.dashboard.service.service.ClinicOfferService;
import com.refira.dashboard.service.service.ClinicOfferService.UpsertServiceRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/doctor/services")
@Tag(name = "03-C2. Doctor — Services & Offers", description = "Manage clinic services, pricing, daily cap, and blogger commission % (>= platform minimum)")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class DoctorServiceController {

    public record UpdateServiceStatusRequest(@NotNull ServiceStatus status) {}

    private final ClinicOfferService offerService;

    public DoctorServiceController(ClinicOfferService offerService) {
        this.offerService = offerService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    @Operation(summary = "List non-archived services for the authenticated doctor's clinic")
    public ApiResponse<List<ClinicService>> list(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(offerService.listMyServices(doctor));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    @Operation(summary = "Create a new clinic service (requires Admin approval; enforces min blogger commission %)")
    public ResponseEntity<ApiResponse<ClinicService>> create(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                             @Valid @RequestBody UpsertServiceRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Service submitted for approval", offerService.create(doctor, req)));
    }

    @PutMapping("/{serviceId}")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    @Operation(summary = "Update a clinic service (price/commission edits trigger Admin re-approval)")
    public ApiResponse<ClinicService> update(@AuthenticationPrincipal AuthenticatedUser doctor,
                                             @PathVariable Long serviceId,
                                             @Valid @RequestBody UpsertServiceRequest req) {
        return ApiResponse.ok("Service updated", offerService.update(doctor, serviceId, req));
    }

    @PatchMapping("/{serviceId}/status")
    @PreAuthorize("hasAuthority('SERVICE_MANAGE')")
    @Operation(summary = "Activate, pause, or archive (soft-delete) a clinic service")
    public ApiResponse<ClinicService> updateStatus(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                   @PathVariable Long serviceId,
                                                   @Valid @RequestBody UpdateServiceStatusRequest req) {
        return ApiResponse.ok("Service status updated", offerService.updateStatus(doctor, serviceId, req.status()));
    }
}
