package com.refira.dashboard.user.controller;

import com.refira.dashboard.auth.repository.RefreshTokenRepository;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1/admin/users")
@Tag(name = "03-B2. Admin — Users & Approvals", description = "Approve self-registered doctors/bloggers and manage user status")
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class AdminUserController {

    public record UserSummary(Long id, String email, String fullName, String whatsappPhone, Role role, UserStatus status, Instant createdAt) {}
    public record UpdateUserStatusRequest(@NotNull UserStatus status) {}

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    public AdminUserController(UserRepository userRepository,
                               ClinicRepository clinicRepository,
                               RefreshTokenRepository refreshTokenRepository) {
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Operation(summary = "List users (filter optionally by status)")
    public ApiResponse<Page<UserSummary>> list(@RequestParam(required = false) UserStatus status,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users = (status != null) ? userRepository.findByStatus(status, pageable) : userRepository.findAll(pageable);
        return ApiResponse.ok(users.map(u -> new UserSummary(
                u.getId(), u.getEmail(), u.getFullName(), u.getWhatsappPhone(), u.getRole(), u.getStatus(), u.getCreatedAt()
        )));
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Transactional
    @Operation(summary = "Approve, suspend, or deactivate a user account (revokes sessions if not ACTIVE)")
    public ApiResponse<UserSummary> updateStatus(@PathVariable Long userId,
                                                 @Valid @RequestBody UpdateUserStatusRequest req,
                                                 @AuthenticationPrincipal AuthenticatedUser admin) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));
        user.setStatus(req.status());
        user = userRepository.save(user);

        if (req.status() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllByUserId(user.getId());
        } else if (user.getRole() == Role.DOCTOR) {
            clinicRepository.findByOwnerUserId(user.getId()).ifPresent(c -> {
                if (c.getStatus() == ClinicStatus.PENDING_APPROVAL) {
                    c.setStatus(ClinicStatus.ACTIVE);
                    c.setVerifiedAt(Instant.now());
                    c.setVerifiedByAdminId(admin.userId());
                    clinicRepository.save(c);
                }
            });
        }

        return ApiResponse.ok("User status updated", new UserSummary(
                user.getId(), user.getEmail(), user.getFullName(), user.getWhatsappPhone(), user.getRole(), user.getStatus(), user.getCreatedAt()
        ));
    }
}
