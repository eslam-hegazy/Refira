package com.refira.dashboard.payout.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.payout.service.PayoutService;
import com.refira.dashboard.payout.service.PayoutService.*;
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
public class PayoutController {

    private final PayoutService service;

    public PayoutController(PayoutService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/blogger/wallet")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    public ApiResponse<WalletView> wallet(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.getMyWallet(blogger));
    }

    @PutMapping("/api/v1/blogger/wallet/payout-account")
    @PreAuthorize("hasAuthority('PAYOUT_REQUEST')")
    public ApiResponse<WalletView> savePayoutAccount(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                     @Valid @RequestBody SavePayoutAccountCommand req) {
        return ApiResponse.ok("Saved payout account updated", service.savePayoutAccount(blogger, req));
    }

    @GetMapping("/api/v1/blogger/wallet/ledger")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    public ApiResponse<Page<LedgerTransaction>> ledger(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.getMyLedger(blogger, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/api/v1/blogger/payouts")
    @PreAuthorize("hasAuthority('PAYOUT_REQUEST')")
    public ResponseEntity<ApiResponse<PayoutDetailView>> requestPayout(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                       @Valid @RequestBody RequestPayoutCommand req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Payout request submitted", service.requestPayout(blogger, req)));
    }

    @GetMapping("/api/v1/blogger/payouts")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
    public ApiResponse<List<PayoutDetailView>> myPayouts(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.myPayouts(blogger));
    }

    @GetMapping("/api/v1/admin/payouts")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    public ApiResponse<Page<PayoutDetailView>> adminList(@RequestParam(required = false) String status,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "50") int size) {
        return ApiResponse.ok(service.adminList(status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @GetMapping("/api/v1/admin/payouts/summary")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    public ApiResponse<PayoutSummary> adminSummary() {
        return ApiResponse.ok(service.adminSummary());
    }

    @PostMapping("/api/v1/admin/payouts/{payoutId}/review")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    public ApiResponse<PayoutDetailView> review(@PathVariable Long payoutId,
                                                @Valid @RequestBody ReviewPayoutCommand req,
                                                @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Payout request reviewed", service.review(payoutId, req, admin));
    }
}
