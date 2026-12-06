package com.refira.landing.lead.controller;

import com.refira.landing.common.exception.BusinessException;
import com.refira.landing.common.response.ApiResponse;
import com.refira.landing.config.AppProperties;
import com.refira.landing.config.OpenApiConfig;
import com.refira.landing.lead.dto.LeadResponse;
import com.refira.landing.lead.dto.LeadStatsResponse;
import com.refira.landing.lead.entity.LeadType;
import com.refira.landing.lead.service.LeadService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Minimal internal API to review collected leads until the real admin dashboard exists.
 * Protected by a static API key (X-Admin-Key). Disabled when the key is empty.
 */
@RestController
@RequestMapping("/api/v1/admin/leads")
@Tag(name = "01-B. Landing — Admin Leads", description = "Internal endpoints to list and summarize pre-launch leads (requires X-Admin-Key)")
@SecurityRequirement(name = OpenApiConfig.ADMIN_KEY_SCHEME)
public class AdminLeadController {

    private final LeadService service;
    private final AppProperties props;

    public AdminLeadController(LeadService service, AppProperties props) {
        this.service = service;
        this.props = props;
    }

    @GetMapping
    @Operation(summary = "List registered leads (paginated)", description = "Filter optionally by leadType (DOCTOR or BLOGGER). Sorted newest first.")
    public ApiResponse<Page<LeadResponse>> list(@RequestHeader(value = "X-Admin-Key", required = false) String key,
                                                @RequestParam(required = false) LeadType type,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "50") int size) {
        authorize(key);
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 200),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return ApiResponse.ok("OK", service.list(type, pageable));
    }

    @GetMapping("/stats")
    @Operation(summary = "Get lead registration counts", description = "Returns total leads, doctor count, and blogger count.")
    public ApiResponse<LeadStatsResponse> stats(@RequestHeader(value = "X-Admin-Key", required = false) String key) {
        authorize(key);
        return ApiResponse.ok("OK", service.stats());
    }

    private void authorize(String provided) {
        String expected = props.admin().apiKey();
        if (expected == null || expected.isBlank() || provided == null
                || !MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),
                                          provided.getBytes(StandardCharsets.UTF_8))) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Unauthorized");
        }
    }
}
