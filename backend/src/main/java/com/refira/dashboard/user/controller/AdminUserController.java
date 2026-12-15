package com.refira.dashboard.user.controller;

import com.refira.dashboard.auth.repository.RefreshTokenRepository;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.dashboard.config.CacheConfig;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.website.offer.service.PublicCatalogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminUserController {

    private static final Set<Role> INTERNAL_ROLES = Set.of(Role.SUPER_ADMIN, Role.FINANCE_ADMIN, Role.SUPPORT_AGENT);

    public record UserSummary(
            Long id,
            String email,
            String fullName,
            String whatsappPhone,
            Role role,
            UserStatus status,
            Instant createdAt,
            String inviteCode,
            Long referredByUserId,
            String socialAccounts,
            Integer totalFollowers,
            String expectedMonthlyBookings,
            String contentBio,
            String verificationDocUrl,
            String ownerIdCardUrl,
            String idCardFrontUrl,
            String idCardBackUrl,
            String clinicName,
            String clinicAddress,
            String clinicLocationUrl,
            String clinicImageUrl,
            Boolean isMultiDoctor,
            String clinicDoctorsJson
    ) {}
    public record UpdateUserStatusRequest(@NotNull UserStatus status) {}
    public record UpdateUserEmailRequest(@NotBlank @Email @Size(max = 150) String email) {}
    public record UpdateBloggerTierRequest(@Min(1) @Max(3) int commissionTier) {}
    public record BloggerTierStats(
            long tier1Count,
            long tier2Count,
            long tier3Count,
            int tier1MaxSeats,
            java.math.BigDecimal tierStepPercent,
            java.math.BigDecimal doctorReferralPercent
    ) {}
    public record CreateInternalStaffRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotNull Role role
    ) {}
    public record TempPasswordResponse(
            Long userId,
            String email,
            String fullName,
            String whatsappPhone,
            String temporaryPassword
    ) {}

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlatformSettingService settingService;
    private final PublicCatalogService publicCatalogService;

    public AdminUserController(UserRepository userRepository,
                               ClinicRepository clinicRepository,
                               RefreshTokenRepository refreshTokenRepository,
                               PasswordEncoder passwordEncoder,
                               PlatformSettingService settingService,
                               PublicCatalogService publicCatalogService) {
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.settingService = settingService;
        this.publicCatalogService = publicCatalogService;
    }

    @PostMapping("/internal")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    public ResponseEntity<ApiResponse<UserSummary>> createInternal(@Valid @RequestBody CreateInternalStaffRequest req) {
        if (!INTERNAL_ROLES.contains(req.role())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Role must be SUPER_ADMIN, FINANCE_ADMIN, or SUPPORT_AGENT");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email is already registered");
        }
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setFullName(req.fullName().trim());
        u.setRole(req.role());
        u.setStatus(UserStatus.ACTIVE);
        u.setMustChangePassword(true);
        u = userRepository.save(u);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("Internal staff created", toSummary(u)));
    }

    @GetMapping
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    public ApiResponse<Page<UserSummary>> list(@RequestParam(required = false) UserStatus status,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> users = (status != null)
                ? userRepository.findByStatusAndDeletedAtIsNull(status, pageable)
                : userRepository.findByDeletedAtIsNull(pageable);
        return ApiResponse.ok(users.map(this::toSummary));
    }

    @PatchMapping("/{userId}/status")
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Transactional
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

        return ApiResponse.ok("User status updated", toSummary(user));
    }

    @GetMapping("/blogger-tier-stats")
    @PreAuthorize("hasAnyAuthority('ADMIN_SETTINGS', 'ADMIN_USERS')")
    @Transactional(readOnly = true)
    public ApiResponse<BloggerTierStats> bloggerTierStats() {
        long t1 = userRepository.countByRoleAndCommissionTier(Role.BLOGGER, 1);
        long t2 = userRepository.countByRoleAndCommissionTier(Role.BLOGGER, 2);
        long t3 = userRepository.countByRoleAndCommissionTier(Role.BLOGGER, 3);
        int maxSeats = settingService.getInt(PlatformSettingService.BLOGGER_TIER1_MAX_SEATS, 20);
        var stepPct = settingService.getDecimal(PlatformSettingService.BLOGGER_TIER_STEP_PERCENT, new java.math.BigDecimal("1.50"));
        var docPct = settingService.getDecimal(PlatformSettingService.DOCTOR_REFERRAL_PERCENT, new java.math.BigDecimal("0.50"));
        return ApiResponse.ok(new BloggerTierStats(t1, t2, t3, maxSeats, stepPct, docPct));
    }

    @PatchMapping("/{userId}/tier")
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Transactional
    public ApiResponse<UserSummary> updateBloggerTier(@PathVariable Long userId,
                                                      @Valid @RequestBody UpdateBloggerTierRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getRole() != Role.BLOGGER) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Commission tiers apply to BLOGGER accounts only");
        }
        user.setCommissionTier(req.commissionTier());
        user = userRepository.save(user);
        return ApiResponse.ok("Blogger commission tier updated", toSummary(user));
    }

    @DeleteMapping("/{userId}")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC, CacheConfig.CACHE_ANALYTICS}, allEntries = true)
    public ApiResponse<Void> softDeleteUser(@PathVariable Long userId,
                                            @AuthenticationPrincipal AuthenticatedUser admin) {
        if (userId.equals(admin.userId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Cannot delete your own Super Admin account");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));
        Instant now = Instant.now();
        user.setDeletedAt(now);
        user.setStatus(UserStatus.INACTIVE);
        // Free up the email & inviteCode so the user/clinic can re-register fresh with the exact same data
        String suffix = ".deleted." + user.getId() + "." + now.getEpochSecond();
        String baseEmail = user.getEmail() != null ? user.getEmail() : "user";
        int maxBase = Math.max(1, 150 - suffix.length());
        if (baseEmail.length() > maxBase) {
            baseEmail = baseEmail.substring(0, maxBase);
        }
        user.setEmail(baseEmail + suffix);
        user.setInviteCode(null);
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId());

        if (user.getRole() == Role.DOCTOR) {
            clinicRepository.findByOwnerUserId(user.getId()).ifPresent(c -> {
                c.setStatus(ClinicStatus.ARCHIVED);
                c.setAcceptingBookings(false);
                clinicRepository.save(c);
                publicCatalogService.evictAll();
            });
        }
        return ApiResponse.ok("User hidden from dashboard (preserved in database)", null);
    }

    @PatchMapping("/{userId}/email")
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC, CacheConfig.CACHE_ANALYTICS}, allEntries = true)
    public ApiResponse<UserSummary> updateUserEmail(@PathVariable Long userId,
                                                    @Valid @RequestBody UpdateUserEmailRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));
        String normalized = req.email().trim().toLowerCase();
        if (!normalized.equalsIgnoreCase(user.getEmail())) {
            var conflict = userRepository.findByEmailIgnoreCase(normalized);
            if (conflict.isPresent() && !conflict.get().getId().equals(user.getId())) {
                if (conflict.get().getDeletedAt() == null) {
                    throw new BusinessException(HttpStatus.CONFLICT, "Email is already registered to another account");
                }
                // Archive old soft-deleted email to free it up
                String suffix = ".deleted." + conflict.get().getId() + "." + Instant.now().getEpochSecond();
                int maxBase = Math.max(1, 150 - suffix.length());
                String base = conflict.get().getEmail().length() > maxBase
                        ? conflict.get().getEmail().substring(0, maxBase)
                        : conflict.get().getEmail();
                conflict.get().setEmail(base + suffix);
                conflict.get().setInviteCode(null);
                userRepository.saveAndFlush(conflict.get());
            }
            user.setEmail(normalized);
            user = userRepository.save(user);
            refreshTokenRepository.revokeAllByUserId(user.getId());
        }
        return ApiResponse.ok("User email updated", toSummary(user));
    }

    @PostMapping("/{userId}/reset-temp-password")
    @PreAuthorize("hasAuthority('ADMIN_USERS')")
    @Transactional
    public ApiResponse<TempPasswordResponse> resetTempPassword(@PathVariable Long userId,
                                                               @AuthenticationPrincipal AuthenticatedUser admin) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "User not found"));
        if (user.getId().equals(admin.userId())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Use Change Password in the top bar for your own account");
        }
        String tempPassword = "Ref@" + CryptoUtil.randomCode("", 6);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        user.setMustChangePassword(true);
        userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId());

        return ApiResponse.ok(
                "Temporary password generated. User will be required to set a new password upon login.",
                new TempPasswordResponse(user.getId(), user.getEmail(), user.getFullName(), user.getWhatsappPhone(), tempPassword)
        );
    }

    private UserSummary toSummary(User u) {
        var clinic = (u.getRole() == Role.DOCTOR) ? clinicRepository.findByOwnerUserId(u.getId()).orElse(null) : null;
        return new UserSummary(
                u.getId(), u.getEmail(), u.getFullName(), u.getWhatsappPhone(),
                u.getRole(), u.getStatus(), u.getCreatedAt(),
                u.getInviteCode(), u.getReferredByUserId(),
                u.getSocialAccounts(), u.getTotalFollowers(), u.getExpectedMonthlyBookings(), u.getContentBio(),
                clinic != null ? clinic.getVerificationDocUrl() : null,
                clinic != null ? clinic.getOwnerIdCardUrl() : null,
                u.getIdCardFrontUrl(),
                u.getIdCardBackUrl(),
                clinic != null ? clinic.getName() : null,
                clinic != null ? clinic.getAddress() : null,
                clinic != null ? clinic.getLocationUrl() : null,
                clinic != null ? clinic.getImageUrl() : null,
                clinic != null ? clinic.isMultiDoctor() : null,
                clinic != null ? clinic.getClinicDoctorsJson() : null
        );
    }
}
