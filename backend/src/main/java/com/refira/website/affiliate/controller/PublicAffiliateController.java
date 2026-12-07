package com.refira.website.affiliate.controller;

import com.refira.website.affiliate.service.PublicAffiliateService;
import com.refira.website.affiliate.service.PublicAffiliateService.ResolveReferralResponse;
import com.refira.website.common.ratelimit.PublicRateLimitFilter;
import com.refira.website.common.response.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/r")
public class PublicAffiliateController {

    private final PublicAffiliateService affiliateService;
    private final PublicRateLimitFilter rateLimitFilter;

    public PublicAffiliateController(PublicAffiliateService affiliateService, PublicRateLimitFilter rateLimitFilter) {
        this.affiliateService = affiliateService;
        this.rateLimitFilter = rateLimitFilter;
    }

    @GetMapping("/{refCode}")
    public ApiResponse<ResolveReferralResponse> resolve(@PathVariable String refCode, HttpServletRequest request) {
        String ip = rateLimitFilter.clientIp(request);
        String ua = request.getHeader("User-Agent");
        return ApiResponse.ok(affiliateService.resolveAndTrack(refCode, ip, ua));
    }
}
