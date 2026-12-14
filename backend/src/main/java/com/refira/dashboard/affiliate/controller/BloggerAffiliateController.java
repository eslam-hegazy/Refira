package com.refira.dashboard.affiliate.controller;

import com.refira.dashboard.affiliate.service.AffiliateLinkService;
import com.refira.dashboard.affiliate.service.AffiliateLinkService.*;
import com.refira.dashboard.common.response.ApiResponse;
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
@RequestMapping("/api/v1/blogger")
public class BloggerAffiliateController {

    private final AffiliateLinkService service;

    public BloggerAffiliateController(AffiliateLinkService service) {
        this.service = service;
    }

    @GetMapping("/marketplace")
    @PreAuthorize("hasAuthority('MARKETPLACE_VIEW')")
    public ApiResponse<Page<MarketplaceOfferView>> marketplace(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                               @RequestParam(defaultValue = "0") int page,
                                                               @RequestParam(defaultValue = "30") int size) {
        return ApiResponse.ok(service.listMarketplace(blogger, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))));
    }

    @GetMapping("/clinics/{clinicId}")
    @PreAuthorize("hasAuthority('MARKETPLACE_VIEW')")
    public ApiResponse<BloggerClinicProfileView> clinicProfile(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                               @PathVariable Long clinicId) {
        return ApiResponse.ok(service.getClinicProfile(blogger, clinicId));
    }

    @PostMapping("/links")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    public ResponseEntity<ApiResponse<AffiliateLinkSummary>> generateLink(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                          @Valid @RequestBody GenerateLinkRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Referral link ready", service.generateForService(blogger, req.serviceId())));
    }

    @PostMapping("/clinic-links")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    public ResponseEntity<ApiResponse<AffiliateLinkSummary>> generateClinicLink(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                                @Valid @RequestBody GenerateClinicLinkRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Clinic referral link ready", service.generateForClinic(blogger, req.clinicId())));
    }

    @GetMapping("/links")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    public ApiResponse<List<AffiliateLinkSummary>> myLinks(@AuthenticationPrincipal AuthenticatedUser blogger) {
        return ApiResponse.ok(service.listMyLinks(blogger));
    }

    @GetMapping("/links/{linkId}/details")
    @PreAuthorize("hasAuthority('AFFILIATE_MANAGE')")
    public ApiResponse<AffiliateLinkDetails> linkDetails(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                         @PathVariable Long linkId) {
        return ApiResponse.ok(service.getLinkDetails(blogger, linkId));
    }
}
