package com.refira.dashboard.config.settings;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/settings")
public class AdminSettingsController {

    private final PlatformSettingService service;

    public AdminSettingsController(PlatformSettingService service) {
        this.service = service;
    }

    public record UpdateSettingRequest(@NotBlank String value) {}

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_SETTINGS')")
    public ApiResponse<List<PlatformSetting>> list() {
        return ApiResponse.ok(service.listAll());
    }

    @PutMapping("/{key}")
    @PreAuthorize("hasAuthority('ADMIN_SETTINGS')")
    public ApiResponse<PlatformSetting> update(@PathVariable String key,
                                               @Valid @RequestBody UpdateSettingRequest req,
                                               @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Setting updated", service.update(key, req.value(), admin.userId()));
    }
}
