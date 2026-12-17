package com.refira.dashboard.payout.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.ledger.entity.LedgerTransaction;
import com.refira.dashboard.payout.service.PayoutService;
import com.refira.dashboard.payout.service.PayoutService.*;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
import com.refira.dashboard.wallet.entity.Wallet;
=======
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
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
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
    public ApiResponse<Wallet> wallet(@AuthenticationPrincipal AuthenticatedUser blogger) {
=======
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "View blogger wallet balances, saved payout account, and minimum payout threshold")
    public ApiResponse<WalletView> wallet(@AuthenticationPrincipal AuthenticatedUser blogger) {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
        return ApiResponse.ok(service.getMyWallet(blogger));
    }

    @PutMapping("/api/v1/blogger/wallet/payout-account")
    @PreAuthorize("hasAuthority('PAYOUT_REQUEST')")
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "Save or update blogger's default payout wallet (InstaPay or E-Wallet)")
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
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
    public ResponseEntity<ApiResponse<PayoutRequest>> requestPayout(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                    @Valid @RequestBody RequestPayoutCommand req) {
=======
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "Request a partial or full payout using saved wallet or manual InstaPay / E-Wallet account")
    public ResponseEntity<ApiResponse<PayoutView>> requestPayout(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                 @Valid @RequestBody RequestPayoutCommand req) {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Payout request submitted", service.requestPayout(blogger, req)));
    }

    @GetMapping("/api/v1/blogger/payouts")
    @PreAuthorize("hasAuthority('WALLET_VIEW')")
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
    public ApiResponse<List<PayoutRequest>> myPayouts(@AuthenticationPrincipal AuthenticatedUser blogger) {
=======
    @Tag(name = "03-E2. Blogger — Wallet & Payouts")
    @Operation(summary = "List payout requests for the authenticated blogger")
    public ApiResponse<List<PayoutView>> myPayouts(@AuthenticationPrincipal AuthenticatedUser blogger) {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
        return ApiResponse.ok(service.myPayouts(blogger));
    }

    @GetMapping("/api/v1/admin/payouts")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
    public ApiResponse<Page<PayoutDetailView>> adminList(@RequestParam(required = false) String status,
                                                         @RequestParam(defaultValue = "0") int page,
                                                         @RequestParam(defaultValue = "50") int size) {
=======
    @Tag(name = "03-B8. Admin — Blogger Payouts")
    @Operation(summary = "List blogger payout requests with blogger details (filter by ALL / PENDING / APPROVED / REJECTED)")
    public ApiResponse<Page<PayoutView>> adminList(@RequestParam(required = false) String status,
                                                   @RequestParam(defaultValue = "0") int page,
                                                   @RequestParam(defaultValue = "50") int size) {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
        return ApiResponse.ok(service.adminList(status, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @GetMapping("/api/v1/admin/payouts/summary")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
    @Tag(name = "03-B8. Admin — Blogger Payouts")
    @Operation(summary = "Accurate summary totals of pending, approved, and rejected blogger payouts")
    public ApiResponse<PayoutSummary> adminSummary() {
        return ApiResponse.ok(service.adminSummary());
    }

    @PostMapping("/api/v1/admin/payouts/{payoutId}/review")
    @PreAuthorize("hasAuthority('ADMIN_PAYOUTS')")
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
    public ApiResponse<PayoutRequest> review(@PathVariable Long payoutId,
                                             @Valid @RequestBody ReviewPayoutCommand req,
                                             @AuthenticationPrincipal AuthenticatedUser admin) {
=======
    @Tag(name = "03-B8. Admin — Blogger Payouts")
    @Operation(summary = "Approve (mark transferred with reference) or reject (unlock balance) a blogger payout request")
    public ApiResponse<PayoutView> review(@PathVariable Long payoutId,
                                          @Valid @RequestBody ReviewPayoutCommand req,
                                          @AuthenticationPrincipal AuthenticatedUser admin) {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/controller/PayoutController.java
        return ApiResponse.ok("Payout request reviewed", service.review(payoutId, req, admin));
    }
}
