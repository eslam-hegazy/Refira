package com.refira.dashboard.auth.service;

import com.refira.dashboard.auth.dto.AuthDtos.*;
import com.refira.dashboard.auth.entity.RefreshToken;
import com.refira.dashboard.auth.repository.RefreshTokenRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.notify.TelegramBotService;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.jwt.JwtService;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.staff.entity.ClinicStaff;
import com.refira.dashboard.staff.repository.ClinicStaffRepository;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.user.service.BloggerTierService;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AuthService {

    private static final int MAX_FAILED_LOGINS = 5;
    private static final int LOCKOUT_MINUTES = 15;

    public record AuthTokensResult(AuthResponse response, String rawRefreshToken) {}

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final ClinicRepository clinicRepository;
    private final ClinicStaffRepository staffRepository;
    private final WalletRepository walletRepository;
    private final PlatformSettingService settingService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties props;
    private final MessageResolver messages;
    private final BloggerTierService bloggerTierService;
    private final TelegramBotService telegramBotService;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       ClinicRepository clinicRepository,
                       ClinicStaffRepository staffRepository,
                       WalletRepository walletRepository,
                       PlatformSettingService settingService,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       AppProperties props,
                       MessageResolver messages,
                       BloggerTierService bloggerTierService,
                       TelegramBotService telegramBotService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.clinicRepository = clinicRepository;
        this.staffRepository = staffRepository;
        this.walletRepository = walletRepository;
        this.settingService = settingService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.props = props;
        this.messages = messages;
        this.bloggerTierService = bloggerTierService;
        this.telegramBotService = telegramBotService;
    }

    @Transactional
    public AuthTokensResult login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.invalid.credentials")));

        if (user.getLockedUntil() != null && user.getLockedUntil().isAfter(Instant.now())) {
            throw new BusinessException(HttpStatus.TOO_MANY_REQUESTS, messages.get("auth.account.locked"));
        }

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_LOGINS) {
                user.setLockedUntil(Instant.now().plus(LOCKOUT_MINUTES, ChronoUnit.MINUTES));
                user.setFailedLoginAttempts(0);
            }
            userRepository.save(user);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.invalid.credentials"));
        }

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessException(HttpStatus.FORBIDDEN, messages.get("auth.account.inactive"));
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        userRepository.save(user);

        return issueTokens(user);
    }

    @Transactional
    public UserProfileResponse register(RegisterRequest req) {
        if (req.accountType() != Role.DOCTOR && req.accountType() != Role.BLOGGER) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Only DOCTOR or BLOGGER can self-register");
        }
        String email = req.email().trim().toLowerCase();
        var existingUserOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingUserOpt.isPresent()) {
            User existing = existingUserOpt.get();
            if (existing.getDeletedAt() == null) {
                throw new BusinessException(HttpStatus.CONFLICT, "Email is already registered");
            }
            // Previously soft-deleted row still holding this email -> archive its email so the user can re-register fresh
            String suffix = ".deleted." + existing.getId() + "." + Instant.now().getEpochSecond();
            int maxBase = Math.max(1, 150 - suffix.length());
            String base = existing.getEmail().length() > maxBase ? existing.getEmail().substring(0, maxBase) : existing.getEmail();
            existing.setEmail(base + suffix);
            existing.setInviteCode(null);
            userRepository.saveAndFlush(existing);
        }
        if (req.accountType() == Role.DOCTOR) {
            if (isBlank(req.clinicName()) || isBlank(req.specialty()) || isBlank(req.city())
                    || isBlank(req.address()) || isBlank(req.locationUrl()) || isBlank(req.clinicImageUrl())) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "clinicName, specialty, city, address, locationUrl, and clinicImageUrl are required for doctors");
            }
        } else if (req.accountType() == Role.BLOGGER) {
            if (isBlank(req.socialAccounts())) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "At least one social media profile link is required for bloggers");
            }
        }

        Long referredById = null;
        if (!isBlank(req.inviteCode())) {
            referredById = userRepository.findByInviteCodeIgnoreCase(req.inviteCode().trim())
                    .filter(u -> u.getStatus() == UserStatus.ACTIVE && (u.getRole() == Role.DOCTOR || u.getRole() == Role.BLOGGER))
                    .map(User::getId)
                    .orElse(null);
        }

        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setFullName(req.fullName().trim());
        user.setWhatsappPhone(req.whatsappPhone().trim());
        user.setRole(req.accountType());
        user.setStatus(UserStatus.PENDING_APPROVAL);
        user.setInviteCode(CryptoUtil.randomCode("RF", 6));
        user.setReferredByUserId(referredById);
        user.setIdCardFrontUrl(!isBlank(req.idCardFrontUrl()) ? req.idCardFrontUrl().trim() : null);
        user.setIdCardBackUrl(!isBlank(req.idCardBackUrl()) ? req.idCardBackUrl().trim() : null);
        if (req.accountType() == Role.BLOGGER) {
            user.setCommissionTier(bloggerTierService.assignTierForNewBlogger(referredById));
            user.setSocialAccounts(req.socialAccounts().trim());
            user.setTotalFollowers(req.totalFollowers());
            user.setExpectedMonthlyBookings(!isBlank(req.expectedMonthlyBookings()) ? req.expectedMonthlyBookings().trim() : null);
            user.setContentBio(!isBlank(req.contentBio()) ? req.contentBio().trim() : null);
        }
        user = userRepository.save(user);

        // Both Doctors and Bloggers get a Wallet (for Blogger commissions + Partner Referral earnings)
        Wallet wallet = new Wallet();
        wallet.setUserId(user.getId());
        walletRepository.save(wallet);

        Long clinicId = null;
        if (req.accountType() == Role.DOCTOR) {
            Clinic clinic = new Clinic();
            clinic.setOwnerUserId(user.getId());
            clinic.setName(req.clinicName().trim());
            clinic.setSpecialty(req.specialty().trim());
            clinic.setCity(req.city().trim());
            clinic.setAddress(!isBlank(req.address()) ? req.address().trim() : null);
            clinic.setLocationUrl(!isBlank(req.locationUrl()) ? req.locationUrl().trim() : null);
            clinic.setImageUrl(!isBlank(req.clinicImageUrl()) ? req.clinicImageUrl().trim() : null);
            clinic.setPhone(req.whatsappPhone().trim());
            clinic.setLicenseNumber(req.licenseNumber());
            clinic.setVerificationDocUrl(!isBlank(req.verificationDocUrl()) ? req.verificationDocUrl().trim() : null);
            String resolvedOwnerId = !isBlank(req.ownerIdCardUrl())
                    ? req.ownerIdCardUrl().trim()
                    : (!isBlank(req.idCardFrontUrl()) ? req.idCardFrontUrl().trim() : null);
            clinic.setOwnerIdCardUrl(resolvedOwnerId);
            clinic.setMultiDoctor(Boolean.TRUE.equals(req.isMultiDoctor()));
            clinic.setClinicDoctorsJson(!isBlank(req.clinicDoctorsJson()) ? req.clinicDoctorsJson().trim() : null);
            clinic.setCreditLimit(settingService.getDecimal(PlatformSettingService.DEFAULT_CREDIT_LIMIT, new BigDecimal("5000.00")));
            clinic.setStatus(ClinicStatus.PENDING_APPROVAL);
            clinicId = clinicRepository.save(clinic).getId();
        }

        telegramBotService.notifySuperAdminsAsync(
                "🆕 <b>طلب تسجيل حساب جديد في ريفيرا</b>\n"
                        + "👤 الاسم: " + TelegramBotService.escapeHtml(user.getFullName()) + "\n"
                        + "🏷️ النوع: " + (user.getRole() == Role.DOCTOR ? "دكتور / عيادة" : "بلوجر / صانع محتوى") + "\n"
                        + "📞 واتساب: <code>" + TelegramBotService.escapeHtml(user.getWhatsappPhone()) + "</code>\n"
                        + "📧 البريد: " + TelegramBotService.escapeHtml(user.getEmail())
                        + (req.accountType() == Role.DOCTOR && req.clinicName() != null ? "\n🏥 العيادة: " + TelegramBotService.escapeHtml(req.clinicName().trim()) : "")
                        + "\n⏳ بانتظار المراجعة والتفعيل في لوحة الأدمن."
        );

        return toProfile(user, clinicId);
    }

    @Transactional
    public AuthTokensResult refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.refresh.invalid"));
        }
        String hash = CryptoUtil.sha256Hex(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.refresh.invalid")));

        // Token reuse detection: if an already-revoked token is replayed, revoke ALL sessions for this user!
        if (existing.isRevoked()) {
            refreshTokenRepository.revokeAllByUserId(existing.getUserId());
            throw new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.refresh.invalid"));
        }
        if (existing.getExpiresAt().isBefore(Instant.now())) {
            existing.setRevoked(true);
            refreshTokenRepository.save(existing);
            throw new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.refresh.invalid"));
        }

        User user = userRepository.findById(existing.getUserId())
                .orElseThrow(() -> new BusinessException(HttpStatus.UNAUTHORIZED, messages.get("auth.refresh.invalid")));
        if (user.getStatus() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllByUserId(user.getId());
            throw new BusinessException(HttpStatus.FORBIDDEN, messages.get("auth.account.inactive"));
        }

        String nextRaw = CryptoUtil.randomUrlSafeToken(48);
        String nextHash = CryptoUtil.sha256Hex(nextRaw);
        existing.setRevoked(true);
        existing.setReplacedByHash(nextHash);
        refreshTokenRepository.save(existing);

        RefreshToken next = new RefreshToken();
        next.setUserId(user.getId());
        next.setTokenHash(nextHash);
        next.setExpiresAt(Instant.now().plus(props.jwt().refreshExpirationDays(), ChronoUnit.DAYS));
        refreshTokenRepository.save(next);

        Long clinicId = resolveClinicId(user);
        AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole(), clinicId);
        String accessToken = jwtService.generateAccessToken(principal);
        return new AuthTokensResult(
                new AuthResponse(accessToken, props.jwt().accessExpirationMinutes() * 60, toProfile(user, clinicId), nextRaw),
                nextRaw
        );
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshTokenRepository.findByTokenHash(CryptoUtil.sha256Hex(rawRefreshToken))
                .ifPresent(rt -> {
                    rt.setRevoked(true);
                    refreshTokenRepository.save(rt);
                });
    }

    @Transactional(readOnly = true)
    public UserProfileResponse me(AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, messages.get("common.not.found")));
        return toProfile(user, principal.clinicId());
    }

    @Transactional(readOnly = true)
    public String getSavedWallets(AuthenticatedUser principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, messages.get("common.not.found")));
        return user.getSavedWalletsJson() != null ? user.getSavedWalletsJson() : "[]";
    }

    @Transactional
    public String updateSavedWallets(AuthenticatedUser principal, String walletsJson) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, messages.get("common.not.found")));
        String cleaned = (walletsJson == null || walletsJson.isBlank()) ? "[]" : walletsJson.trim();
        user.setSavedWalletsJson(cleaned);
        userRepository.save(user);
        return cleaned;
    }

    @Transactional
    public AuthTokensResult changePassword(AuthenticatedUser principal, ChangePasswordRequest req) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, messages.get("common.not.found")));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("auth.invalid.credentials"));
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setMustChangePassword(false);
        user = userRepository.save(user);
        refreshTokenRepository.revokeAllByUserId(user.getId());
        return issueTokens(user);
    }

    private AuthTokensResult issueTokens(User user) {
        Long clinicId = resolveClinicId(user);
        AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole(), clinicId);
        String accessToken = jwtService.generateAccessToken(principal);

        String rawRefresh = CryptoUtil.randomUrlSafeToken(48);
        RefreshToken rt = new RefreshToken();
        rt.setUserId(user.getId());
        rt.setTokenHash(CryptoUtil.sha256Hex(rawRefresh));
        rt.setExpiresAt(Instant.now().plus(props.jwt().refreshExpirationDays(), ChronoUnit.DAYS));
        refreshTokenRepository.save(rt);

        return new AuthTokensResult(
                new AuthResponse(accessToken, props.jwt().accessExpirationMinutes() * 60, toProfile(user, clinicId), rawRefresh),
                rawRefresh
        );
    }

    public Long resolveClinicId(User user) {
        if (user.getRole() == Role.DOCTOR) {
            return clinicRepository.findByOwnerUserId(user.getId()).map(Clinic::getId).orElse(null);
        }
        if (user.getRole() == Role.RECEPTIONIST) {
            return staffRepository.findByUserIdAndActiveTrue(user.getId()).map(ClinicStaff::getClinicId).orElse(null);
        }
        return null;
    }

    private UserProfileResponse toProfile(User u, Long clinicId) {
        return new UserProfileResponse(
                u.getId(), u.getEmail(), u.getFullName(), u.getWhatsappPhone(),
                u.getRole(), u.getRole().permissions(), u.getStatus(), u.isMustChangePassword(), clinicId
        );
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
