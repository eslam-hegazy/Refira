package com.refira.dashboard.settlement.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.service.SettlementService;
import com.refira.dashboard.settlement.service.SettlementService.*;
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
public class SettlementController {

    private final SettlementService service;

    public SettlementController(SettlementService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/doctor/settlements/instructions")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    @Tag(name = "03-C4. Doctor — Settlements (InstaPay / E-Wallet)")
    @Operation(summary = "Get Refira official InstaPay & E-Wallet details and current clinic balance")
    public ApiResponse<PaymentInstructions> instructions(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(service.getPaymentInstructions(doctor));
    }

    @PostMapping("/api/v1/doctor/settlements")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    @Tag(name = "03-C4. Doctor — Settlements (InstaPay / E-Wallet)")
    @Operation(summary = "Submit a debt settlement or prepaid top-up transfer reference")
    public ResponseEntity<ApiResponse<ClinicSettlement>> submit(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                @Valid @RequestBody SubmitSettlementRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Settlement submitted for review", service.submit(doctor, req)));
    }

    @GetMapping("/api/v1/doctor/settlements")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    @Tag(name = "03-C4. Doctor — Settlements (InstaPay / E-Wallet)")
    @Operation(summary = "List settlement history for the doctor's clinic")
    public ApiResponse<List<ClinicSettlement>> mySettlements(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(service.listMySettlements(doctor));
    }

    @GetMapping("/api/v1/admin/settlements")
    @PreAuthorize("hasAuthority('ADMIN_SETTLEMENTS')")
    @Tag(name = "03-B7. Admin — Clinic Settlements")
    @Operation(summary = "List clinic settlements (filter by PENDING / APPROVED / REJECTED)")
    public ApiResponse<Page<ClinicSettlement>> adminList(@RequestParam(required = false) String status,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.listForAdmin(status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/api/v1/admin/settlements/{settlementId}/review")
    @PreAuthorize("hasAuthority('ADMIN_SETTLEMENTS')")
    @Tag(name = "03-B7. Admin — Clinic Settlements")
    @Operation(summary = "Approve or reject a clinic settlement (approving automatically releases linked bloggers' pending commissions)")
    public ApiResponse<ClinicSettlement> review(@PathVariable Long settlementId,
                                                @Valid @RequestBody ReviewSettlementRequest req,
                                                @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Settlement reviewed", service.review(settlementId, req, admin));
    }
}
