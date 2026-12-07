package com.refira.dashboard.affiliate.controller;

import com.refira.dashboard.affiliate.service.AffiliateLinkService;
import com.refira.dashboard.affiliate.service.AffiliateLinkService.*;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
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
@RequestMapping("/api/v1/blogger")
@Tag(name = "03-E1. Blogger — Marketplace & Referral Links", description = "Browse approved services, generate single-service referral links, and inspect per-link booking analytics")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class BloggerAffiliateController {

    private final AffiliateLinkService service;

    public BloggerAffiliateController(AffiliateLinkService service) {
        this.service = service;
    }

    @GetMapping("/marketplace")
    @PreAuthorize("hasAuthority('MARKETPLACE_VIEW')")
    @Operation(summary = "Browse approved active clinic services with blogger commission details")
    public ApiResponse<Page<MarketplaceOfferView>> marketplace(@RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "30") int size) {
        return ApiResponse.ok(service.listMarketplace(PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @PostMapping("/links")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    @Operation(summary = "Generate (or retrieve existing) single-service referral link & promo code")
    public ResponseEntity<ApiResponse<AffiliateLinkSummary>> generateLink(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                          @Valid @RequestBody GenerateLinkRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Referral link ready", service.generateForService(blogger, req.serviceId())));
    }

    @GetMapping("/links")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    @Operation(summary = "List all referral links for the authenticated blogger with click & conversion stats")
    public ApiResponse<List<AffiliateLinkSummary>> myLinks(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.listMyLinks(blogger));
    }

    @GetMapping("/links/{linkId}/details")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    @Operation(summary = "View detailed performance and non-PII booking statuses for one specific referral link")
    public ApiResponse<AffiliateLinkDetails> linkDetails(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                         @PathVariable Long linkId) {
        return ApiResponse.ok(service.getLinkDetails(blogger, linkId));
    }
}
