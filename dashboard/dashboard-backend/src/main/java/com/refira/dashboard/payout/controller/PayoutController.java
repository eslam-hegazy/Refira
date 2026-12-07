package com.refira.dashboard.payout.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.payout.entity.PayoutRequest;
import com.refira.dashboard.payout.service.PayoutService;
import com.refira.dashboard.payout.service.PayoutService.*;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.wallet.entity.Wallet;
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
public class PayoutController {

    private final PayoutService service;

    public PayoutController(PayoutService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/blogger/wallet")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "View blogger wallet balances (pending, available, locked, total earned & withdrawn)")
    public ApiResponse<Wallet> wallet(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.getMyWallet(blogger));
    }

    @GetMapping("/api/v1/blogger/wallet/ledger")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "View immutable ledger history for the blogger's wallet")
    public ApiResponse<Page<LedgerTransaction>> ledger(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.getMyLedger(blogger, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/api/v1/blogger/payouts")
    @PreAuthorize("hasAuthority('PAYOUT_REQUEST')")
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "Request a partial or full payout via InstaPay or E-Wallet (locks requested amount immediately)")
    public ResponseEntity<ApiResponse<PayoutRequest>> requestPayout(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                    @Valid @RequestBody RequestPayoutCommand req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Payout request submitted", service.requestPayout(blogger, req)));
    }

    @GetMapping("/api/v1/blogger/payouts")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "List payout requests for the authenticated blogger")
    public ApiResponse<List<PayoutRequest>> myPayouts(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.myPayouts(blogger));
    }

    @GetMapping("/api/v1/admin/payouts")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    @Tag(name = "03-B8. Admin — Blogger Payouts")
    @Operation(summary = "List blogger payout requests (filter by PENDING / APPROVED / REJECTED)")
    public ApiResponse<Page<PayoutRequest>> adminList(@RequestParam(required = false) String status,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.adminList(status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/api/v1/admin/payouts/{payoutId}/review")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    @Tag(name = "03-B8. Admin — Blogger Payouts")
    @Operation(summary = "Approve (mark transferred with reference) or reject (unlock balance) a blogger payout request")
    public ApiResponse<PayoutRequest> review(@PathVariable Long payoutId,
                                             @Valid @RequestBody ReviewPayoutCommand req,
                                             @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Payout request reviewed", service.review(payoutId, req, admin));
    }
}
