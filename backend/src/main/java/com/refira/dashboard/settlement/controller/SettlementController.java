package com.refira.dashboard.settlement.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.service.SettlementService;
import com.refira.dashboard.settlement.service.SettlementService.*;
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
public class SettlementController {

    private final SettlementService service;

    public SettlementController(SettlementService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/doctor/settlements/instructions")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    public ApiResponse<PaymentInstructions> instructions(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(service.getPaymentInstructions(doctor));
    }

    @PostMapping("/api/v1/doctor/settlements")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    public ResponseEntity<ApiResponse<ClinicSettlement>> submit(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                @Valid @RequestBody SubmitSettlementRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Settlement submitted for review", service.submit(doctor, req)));
    }

    @GetMapping("/api/v1/doctor/settlements")
    @PreAuthorize("hasAuthority('SETTLEMENT_SUBMIT')")
    public ApiResponse<List<ClinicSettlement>> mySettlements(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(service.listMySettlements(doctor));
    }

    @GetMapping("/api/v1/admin/settlements")
    @PreAuthorize("hasAuthority('ADMIN_SETTLEMENTS')")
    public ApiResponse<Page<SettlementDetailView>> adminList(@RequestParam(required = false) String status,
                                                             @RequestParam(defaultValue = "0") int page,
                                                             @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.listForAdmin(status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/api/v1/admin/settlements/{settlementId}/review")
    @PreAuthorize("hasAuthority('ADMIN_SETTLEMENTS')")
    public ApiResponse<ClinicSettlement> review(@PathVariable Long settlementId,
                                                @Valid @RequestBody ReviewSettlementRequest req,
                                                @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Settlement reviewed", service.review(settlementId, req, admin));
    }
}
