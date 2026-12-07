package com.refira.dashboard.staff.controller;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.staff.service.StaffService;
import com.refira.dashboard.staff.service.StaffService.*;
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
@RequestMapping("/api/v1/doctor/staff")
@Tag(name = "03-C3. Doctor — Receptionist Staff", description = "Create, list, and deactivate receptionist accounts bound to the doctor's clinic")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class StaffController {

    public record ToggleStaffRequest(boolean active) {}

    private final StaffService staffService;

    public StaffController(StaffService staffService) {
        this.staffService = staffService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('STAFF_MANAGE')")
    @Operation(summary = "List receptionists in the authenticated doctor's clinic")
    public ApiResponse<List<StaffMemberResponse>> list(@AuthenticationPrincipal AuthenticatedUser doctor) {
        return ApiResponse.ok(staffService.listMyStaff(doctor));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('STAFF_MANAGE')")
    @Operation(summary = "Create a receptionist account bound to the doctor's clinic")
    public ResponseEntity<ApiResponse<StaffMemberResponse>> create(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                   @Valid @RequestBody CreateReceptionistRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Receptionist created", staffService.createReceptionist(doctor, req)));
    }

    @PatchMapping("/{staffUserId}/status")
    @PreAuthorize("hasAuthority('STAFF_MANAGE')")
    @Operation(summary = "Activate or deactivate a receptionist (deactivating revokes JWT/refresh immediately)")
    public ApiResponse<StaffMemberResponse> toggle(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                   @PathVariable Long staffUserId,
                                                   @RequestBody ToggleStaffRequest req) {
        return ApiResponse.ok("Staff status updated", staffService.setActive(doctor, staffUserId, req.active()));
    }
}
