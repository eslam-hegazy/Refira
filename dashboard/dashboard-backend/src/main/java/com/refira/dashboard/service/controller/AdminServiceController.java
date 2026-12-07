package com.refira.dashboard.service.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceApprovalStatus;
import com.refira.dashboard.service.service.ClinicOfferService;
import com.refira.dashboard.service.service.ClinicOfferService.ReviewServiceRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/services")
@Tag(name = "03-B4. Admin — Services Approval", description = "Review and approve/reject doctor services before publishing to the marketplace")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class AdminServiceController {

    private final ClinicOfferService offerService;

    public AdminServiceController(ClinicOfferService offerService) {
        this.offerService = offerService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_SERVICES')")
    @Operation(summary = "List services (filter optionally by approvalStatus)")
    public ApiResponse<Page<ClinicService>> list(@RequestParam(required = false) ServiceApprovalStatus approvalStatus,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        return ApiResponse.ok(offerService.listForAdmin(approvalStatus, pageable));
    }

    @PostMapping("/{serviceId}/review")
    @PreAuthorize("hasAuthority('ADMIN_SERVICES')")
    @Operation(summary = "Approve or reject a service")
    public ApiResponse<ClinicService> review(@PathVariable Long serviceId,
                                             @Valid @RequestBody ReviewServiceRequest req) {
        return ApiResponse.ok("Service reviewed", offerService.review(serviceId, req));
    }
}
