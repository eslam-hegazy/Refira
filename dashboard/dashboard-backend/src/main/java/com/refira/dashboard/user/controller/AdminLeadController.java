package com.refira.dashboard.user.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.service.AdminLeadService;
import com.refira.dashboard.user.service.AdminLeadService.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/leads")
@Tag(name = "03-B1. Admin — Pre-Launch Leads", description = "Review landing_leads and convert approved doctors/bloggers into active dashboard accounts")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class AdminLeadController {

    private final AdminLeadService service;

    public AdminLeadController(AdminLeadService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_LEADS')")
    @Operation(summary = "List landing leads with multi-platform social accounts and conversion status")
    public ApiResponse<List<LandingLeadView>> list(@RequestParam(required = false) String type) {
        return ApiResponse.ok(service.listLeads(type));
    }

    @PostMapping("/{leadId}/convert")
    @PreAuthorize("hasAuthority('ADMIN_LEADS')")
    @Operation(summary = "Convert a landing lead into an active Doctor (+ Clinic) or Blogger (+ Wallet) account")
    public ResponseEntity<ApiResponse<ConvertLeadResponse>> convert(@PathVariable Long leadId,
                                                                    @Valid @RequestBody ConvertLeadRequest req,
                                                                    @AuthenticationPrincipal AuthenticatedUser admin) {
        var res = service.convertLead(leadId, req, admin.userId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Lead converted to active account", res));
    }
}
