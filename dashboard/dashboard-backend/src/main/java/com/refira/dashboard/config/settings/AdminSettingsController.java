package com.refira.dashboard.config.settings;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/settings")
@Tag(name = "03-B5. Admin — Platform Settings", description = "Configure global minimum commission %, platform fee %, credit limits, strikes, and payment accounts")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class AdminSettingsController {

    private final PlatformSettingService service;

    public AdminSettingsController(PlatformSettingService service) {
        this.service = service;
    }

    public record UpdateSettingRequest(@NotBlank String value) {}

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_SETTINGS')")
    @Operation(summary = "List all platform settings")
    public ApiResponse<List<PlatformSetting>> list() {
        return ApiResponse.ok(service.listAll());
    }

    @PutMapping("/{key}")
    @PreAuthorize("hasAuthority('ADMIN_SETTINGS')")
    @Operation(summary = "Update a platform setting value")
    public ApiResponse<PlatformSetting> update(@PathVariable String key,
                                               @Valid @RequestBody UpdateSettingRequest req,
                                               @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Setting updated", service.update(key, req.value(), admin.userId()));
    }
}
