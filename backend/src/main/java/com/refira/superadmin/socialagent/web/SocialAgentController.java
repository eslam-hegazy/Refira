package com.refira.superadmin.socialagent.web;

import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import com.refira.superadmin.socialagent.domain.SocialPlatform;
import com.refira.superadmin.socialagent.oauth.SocialOAuthService;
import com.refira.superadmin.socialagent.service.SocialAgentService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Isolated Super Admin REST API for Refira's Autonomous AI Social Media Marketing Agent.
 * Strictly locked under SUPER_ADMIN role (both in SecurityConfig and @PreAuthorize).
 */
@RestController
@RequestMapping("/api/v1/super-admin/social-agent")
public class SocialAgentController {

    private final SocialAgentService agentService;
    private final SocialOAuthService oauthService;
    private final SocialAgentProperties socialProps;

    public SocialAgentController(SocialAgentService agentService,
                                 SocialOAuthService oauthService,
                                 SocialAgentProperties socialProps) {
        this.agentService = agentService;
        this.oauthService = oauthService;
        this.socialProps = socialProps;
    }

    // ---- Status & Brand Profile ----

    @GetMapping("/overview")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Object>> overview() {
        return ApiResponse.ok(Map.of(
                "geminiConfigured", socialProps.getGeminiApiKey() != null && !socialProps.getGeminiApiKey().isBlank(),
                "geminiModel", socialProps.getGeminiModel(),
                "platformConfigs", oauthService.getPlatformConfigurationStatus(),
                "profile", agentService.getOrInitBrandProfile(),
                "accounts", oauthService.listConnectedAccounts()
        ));
    }

    @PutMapping("/profile")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<SocialAgentService.BrandProfileDto> saveProfile(
            @RequestBody SocialAgentService.BrandProfileDto req,
            @AuthenticationPrincipal AuthenticatedUser admin) {
        return ApiResponse.ok("Brand profile saved", agentService.saveBrandProfile(req, admin.userId()));
    }

    // ---- Connected Brand Accounts (OAuth2) ----

    @GetMapping("/accounts")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<List<SocialOAuthService.BrandAccountView>> listAccounts() {
        return ApiResponse.ok(oauthService.listConnectedAccounts());
    }

    @PostMapping("/oauth/{platform}/authorize")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, String>> authorizePlatform(
            @PathVariable String platform,
            @AuthenticationPrincipal AuthenticatedUser admin) {
        SocialPlatform p = SocialPlatform.valueOf(platform.trim().toUpperCase());
        String authUrl = oauthService.buildAuthorizeUrl(p, admin.userId());
        return ApiResponse.ok(Map.of("authorizeUrl", authUrl));
    }

    /** Public redirect URI validated strictly by HMAC-SHA256 signed state nonce. */
    @GetMapping("/oauth/{platform}/callback")
    public ResponseEntity<Void> oauthCallback(
            @PathVariable String platform,
            @RequestParam("code") String code,
            @RequestParam("state") String state) {
        SocialPlatform p = SocialPlatform.valueOf(platform.trim().toUpperCase());
        String redirectUrl = oauthService.handleCallback(p, code, state);
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, redirectUrl).build();
    }

    @DeleteMapping("/accounts/{accountId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> disconnectAccount(@PathVariable Long accountId) {
        oauthService.disconnect(accountId);
        return ApiResponse.ok("Account disconnected", null);
    }

    // ---- Weekly Content Sprint (Multimodal Gemini 2.5 Flash) ----

    @PostMapping(value = "/sprints/generate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> generateSprint(
            @RequestParam(required = false) String weekStartDate,
            @RequestParam(required = false) List<String> platforms,
            @RequestParam(required = false) String languageMode,
            @RequestParam(required = false) String textNotes,
            @RequestParam(required = false) MultipartFile voiceNote,
            @RequestParam(required = false) List<MultipartFile> images,
            @AuthenticationPrincipal AuthenticatedUser admin) {
        LocalDate start = (weekStartDate != null && !weekStartDate.isBlank()) ? LocalDate.parse(weekStartDate) : null;
        Map<String, Object> res = agentService.generateWeeklySprint(
                start, platforms, languageMode, textNotes, voiceNote, images, "MANUAL", admin.userId()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Weekly marketing plan generated", res));
    }

    @GetMapping("/sprints")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<List<SocialAgentService.WeeklySprintDto>> listSprints() {
        return ApiResponse.ok(agentService.listSprints());
    }

    @PostMapping("/sprints/{sprintId}/approve-all")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Map<String, Integer>> approveAll(@PathVariable Long sprintId) {
        int count = agentService.approveAllInSprint(sprintId);
        return ApiResponse.ok("Weekly sprint approved for autonomous publishing", Map.of("approvedCount", count));
    }

    // ---- Scheduled Posts Calendar & Media Overrides ----

    @GetMapping("/posts")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<List<SocialAgentService.ScheduledPostDto>> listPosts(
            @RequestParam(required = false) Long sprintId,
            @RequestParam(required = false) String platform,
            @RequestParam(required = false) String status) {
        return ApiResponse.ok(agentService.listPosts(sprintId, platform, status));
    }

    @PatchMapping("/posts/{postId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<SocialAgentService.ScheduledPostDto> updatePost(
            @PathVariable Long postId,
            @RequestBody SocialAgentService.UpdatePostRequest req) {
        return ApiResponse.ok("Post updated", agentService.updatePost(postId, req));
    }

    @PostMapping(value = "/posts/{postId}/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<SocialAgentService.ScheduledPostDto> attachCustomMedia(
            @PathVariable Long postId,
            @RequestParam("file") MultipartFile file) {
        return ApiResponse.ok("Custom media attached (will auto-purge after publish)", agentService.attachCustomMedia(postId, file));
    }

    @PostMapping("/posts/{postId}/regenerate-image")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<SocialAgentService.ScheduledPostDto> regenerateImage(@PathVariable Long postId) {
        return ApiResponse.ok("AI image regenerated", agentService.regeneratePostImage(postId));
    }

    @PostMapping("/posts/{postId}/publish-now")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<SocialAgentService.ScheduledPostDto> publishNow(@PathVariable Long postId) {
        return ApiResponse.ok("Published successfully", agentService.publishPostNow(postId));
    }

    @DeleteMapping("/posts/{postId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<Void> deletePost(@PathVariable Long postId) {
        agentService.deletePost(postId);
        return ApiResponse.ok("Post deleted", null);
    }
}
