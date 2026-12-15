package com.refira.dashboard.user.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.service.AdminLeadService;
import com.refira.dashboard.user.service.AdminLeadService.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/leads")
public class AdminLeadController {

    private final AdminLeadService service;

    public AdminLeadController(AdminLeadService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_LEADS')")
    public ApiResponse<List<LandingLeadView>> list(@RequestParam(required = false) String type) {
        return ApiResponse.ok(service.listLeads(type));
    }

    @PatchMapping("/{leadId}/contact")
    @PreAuthorize("hasAuthority('ADMIN_LEADS')")
    public ApiResponse<Void> updateContact(@PathVariable Long leadId,
                                           @Valid @RequestBody UpdateContactStatusRequest req) {
        service.updateContactStatus(leadId, req);
        return ApiResponse.ok("Lead contact status updated", null);
    }

    @DeleteMapping("/{leadId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> softDelete(@PathVariable Long leadId) {
        service.softDeleteLead(leadId);
        return ApiResponse.ok("Lead hidden from dashboard (preserved in database)", null);
    }

    @PostMapping("/{leadId}/convert")
    @PreAuthorize("hasAuthority('ADMIN_LEADS')")
    public ResponseEntity<ApiResponse<ConvertLeadResponse>> convert(@PathVariable Long leadId,
                                                                    @Valid @RequestBody ConvertLeadRequest req,
                                                                    @AuthenticationPrincipal AuthenticatedUser admin) {
        var res = service.convertLead(leadId, req, admin.userId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Lead converted to active account", res));
    }
}
