package com.refira.dashboard.auth.controller;

import com.refira.dashboard.auth.dto.AuthDtos.*;
import com.refira.dashboard.auth.service.AuthService;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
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
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest req,
                                                           HttpServletResponse http) {
        var result = authService.login(req);
        addRefreshCookie(http, result.rawRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Login successful", result.response()));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserProfileResponse>> register(@Valid @RequestBody RegisterRequest req) {
        var profile = authService.register(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(messages.get("auth.registered.pending"), profile));
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String cookieRefreshToken,
            @RequestBody(required = false) RefreshTokenRequest body,
            HttpServletResponse http) {
        String effectiveToken = (cookieRefreshToken != null && !cookieRefreshToken.isBlank())
                ? cookieRefreshToken
                : (body != null ? body.refreshToken() : null);
        var result = authService.refresh(effectiveToken);
        addRefreshCookie(http, result.rawRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok("Token refreshed", result.response()));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String cookieRefreshToken,
            @RequestBody(required = false) RefreshTokenRequest body,
            HttpServletResponse http) {
        String effectiveToken = (cookieRefreshToken != null && !cookieRefreshToken.isBlank())
                ? cookieRefreshToken
                : (body != null ? body.refreshToken() : null);
        authService.logout(effectiveToken);
        clearRefreshCookie(http);
        return ResponseEntity.ok(ApiResponse.ok("Logged out", null));
    }

    @GetMapping("/me")
    public ApiResponse<UserProfileResponse> me(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.ok(authService.me(user));
    }

    @GetMapping("/saved-wallets")
    public ApiResponse<String> getSavedWallets(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.ok(authService.getSavedWallets(user));
    }

    @PutMapping("/saved-wallets")
    public ApiResponse<String> updateSavedWallets(@AuthenticationPrincipal AuthenticatedUser user,
                                                  @Valid @RequestBody SavedWalletsRequest req) {
        return ApiResponse.ok("Saved wallets updated", authService.updateSavedWallets(user, req.walletsJson()));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<AuthResponse>> changePassword(@AuthenticationPrincipal AuthenticatedUser user,
                                                                    @Valid @RequestBody ChangePasswordRequest req,
                                                                    HttpServletResponse http) {
        var result = authService.changePassword(user, req);
        addRefreshCookie(http, result.rawRefreshToken());
        return ResponseEntity.ok(ApiResponse.ok(messages.get("auth.password.changed"), result.response()));
    }

    private void addRefreshCookie(HttpServletResponse http, String token) {
        String sameSite = (props.jwt().cookieSameSite() != null && !props.jwt().cookieSameSite().isBlank())
                ? props.jwt().cookieSameSite()
                : "Lax";
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(props.jwt().cookieSecure())
                .sameSite(sameSite)
                .path("/api/v1/auth")
                .maxAge(Duration.ofDays(props.jwt().refreshExpirationDays()))
                .build();
        http.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse http) {
        String sameSite = (props.jwt().cookieSameSite() != null && !props.jwt().cookieSameSite().isBlank())
                ? props.jwt().cookieSameSite()
                : "Lax";
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(props.jwt().cookieSecure())
                .sameSite(sameSite)
                .path("/api/v1/auth")
                .maxAge(0)
                .build();
        http.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
