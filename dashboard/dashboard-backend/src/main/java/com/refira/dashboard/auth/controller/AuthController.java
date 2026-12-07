package com.refira.dashboard.auth.controller;

import com.refira.dashboard.auth.dto.AuthDtos.*;
import com.refira.dashboard.auth.service.AuthService;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "03-A. Auth", description = "Unified login, doctor/blogger registration, JWT refresh rotation, and password management")
public class AuthController {

    private static final String REFRESH_COOKIE = "refira_refresh";

    private final AuthService authService;
    private final AppProperties props;
    private final MessageResolver messages;

    public AuthController(AuthService authService, AppProperties props, MessageResolver messages) {
        this.authService = authService;
        this.props = props;
        this.messages = messages;
    }

    @PostMapping("/login")
    @Operation(summary = "Unified email + password login for all roles")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest req,
                                                           HttpServletResponse http) {
        var result = authService.login(req);
        addRefreshCookie(http, result.rawRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Login successful", result.response()));
    }

    @PostMapping("/register")
    @Operation(summary = "Self-registration for Doctors and Bloggers (starts as PENDING_APPROVAL)")
    public ResponseEntity<ApiResponse<UserProfileResponse>> register(@Valid @RequestBody RegisterRequest req) {
        var profile = authService.register(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(messages.get("auth.registered.pending"), profile));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate refresh cookie and issue a fresh JWT access token")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse http) {
        var result = authService.refresh(refreshToken);
        addRefreshCookie(http, result.rawRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", result.response()));
    }

    @PostMapping("/logout")
    @Operation(summary = "Revoke refresh token and clear cookie")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse http) {
        authService.logout(refreshToken);
        clearRefreshCookie(http);
        return ResponseEntity.ok(ApiResponse.ok("Logged out", null));
    }

    @GetMapping("/me")
    @SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
    @Operation(summary = "Get authenticated user profile, role, permissions, and clinicId")
    public ApiResponse<UserProfileResponse> me(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.ok(authService.me(user));
    }

    @PostMapping("/change-password")
    @SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
    @Operation(summary = "Change password (clears mustChangePassword flag and revokes old sessions)")
    public ApiResponse<Void> changePassword(@AuthenticationPrincipal AuthenticatedUser user,
                                            @Valid @RequestBody ChangePasswordRequest req,
                                            HttpServletResponse http) {
        authService.changePassword(user, req);
        clearRefreshCookie(http);
        return ApiResponse.ok(messages.get("auth.password.changed"), null);
    }

    private void addRefreshCookie(HttpServletResponse http, String token) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(props.jwt().cookieSecure())
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(Duration.ofDays(props.jwt().refreshExpirationDays()))
                .build();
        http.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse http) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(props.jwt().cookieSecure())
                .sameSite("Lax")
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        http.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
