package com.refira.landing.lead.controller;

import com.refira.landing.common.i18n.MessageResolver;
import com.refira.landing.common.response.ApiResponse;
import com.refira.landing.config.AppProperties;
import com.refira.landing.lead.dto.LeadCreatedResponse;
import com.refira.landing.lead.dto.LeadRequest;
import com.refira.landing.lead.service.LeadService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/public/leads")
@Tag(name = "01-A. Landing — Public Leads", description = "Pre-launch registration endpoints for Doctors/Clinics and Multi-Platform Bloggers")
public class PublicLeadController {

    private final LeadService service;
    private final AppProperties props;
    private final MessageResolver messages;

    public PublicLeadController(LeadService service, AppProperties props, MessageResolver messages) {
        this.service = service;
        this.props = props;
        this.messages = messages;
    }

    @PostMapping
    @Operation(
            summary = "Submit a pre-launch Doctor or Blogger lead",
            description = "Validates Egyptian WhatsApp number, prevents duplicates (409), enforces rate limiting (429), and supports multiple social accounts for bloggers. Localized via Accept-Language (ar / en).",
            parameters = @Parameter(name = "Accept-Language", in = ParameterIn.HEADER, example = "ar", description = "Response language: ar (default) or en")
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "201", description = "Lead registered successfully"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "WhatsApp number already registered"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "429", description = "Rate limit exceeded")
    })
    public ResponseEntity<ApiResponse<LeadCreatedResponse>> create(@Valid @RequestBody LeadRequest request,
                                                                   HttpServletRequest http) {
        LeadCreatedResponse created = service.create(request, clientIp(http));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(messages.get("lead.created"), created));
    }

    private String clientIp(HttpServletRequest http) {
        if (props.trustProxy()) {
            String fwd = http.getHeader("X-Forwarded-For");
            if (fwd != null && !fwd.isBlank()) return fwd.split(",")[0].trim();
        }
        return http.getRemoteAddr();
    }
}
