package com.refira.dashboard.user.entity;

import com.refira.dashboard.security.Role;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "whatsapp_phone", length = 20)
    private String whatsappPhone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword = false;

    @Column(name = "failed_login_attempts", nullable = false)
    private int failedLoginAttempts = 0;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    @Column(name = "source_lead_id")
    private Long sourceLeadId;

    @Column(name = "invite_code", unique = true, length = 32)
    private String inviteCode;

    @Column(name = "referred_by_user_id")
    private Long referredByUserId;

    @Column(name = "commission_tier", nullable = false)
    private int commissionTier = 1;

    @Column(name = "social_accounts", columnDefinition = "TEXT")
    private String socialAccounts;

    @Column(name = "total_followers")
    private Integer totalFollowers;

    @Column(name = "expected_monthly_bookings", length = 40)
    private String expectedMonthlyBookings;

    @Column(name = "content_bio", columnDefinition = "TEXT")
    private String contentBio;

    @Column(name = "id_card_front_url", length = 500)
    private String idCardFrontUrl;

    @Column(name = "id_card_back_url", length = 500)
    private String idCardBackUrl;

    @Column(name = "saved_wallets_json", columnDefinition = "TEXT")
    private String savedWalletsJson;

    @Column(name = "telegram_chat_id", length = 64)
    private String telegramChatId;

    @Column(name = "telegram_username", length = 100)
    private String telegramUsername;

    @Column(name = "telegram_link_token", length = 64)
    private String telegramLinkToken;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getWhatsappPhone() { return whatsappPhone; }
    public void setWhatsappPhone(String whatsappPhone) { this.whatsappPhone = whatsappPhone; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public UserStatus getStatus() { return status; }
    public void setStatus(UserStatus status) { this.status = status; }
    public boolean isMustChangePassword() { return mustChangePassword; }
    public void setMustChangePassword(boolean mustChangePassword) { this.mustChangePassword = mustChangePassword; }
    public int getFailedLoginAttempts() { return failedLoginAttempts; }
    public void setFailedLoginAttempts(int failedLoginAttempts) { this.failedLoginAttempts = failedLoginAttempts; }
    public Instant getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(Instant lockedUntil) { this.lockedUntil = lockedUntil; }
    public Long getSourceLeadId() { return sourceLeadId; }
    public void setSourceLeadId(Long sourceLeadId) { this.sourceLeadId = sourceLeadId; }
    public String getInviteCode() { return inviteCode; }
    public void setInviteCode(String inviteCode) { this.inviteCode = inviteCode; }
    public Long getReferredByUserId() { return referredByUserId; }
    public void setReferredByUserId(Long referredByUserId) { this.referredByUserId = referredByUserId; }
    public int getCommissionTier() { return commissionTier; }
    public void setCommissionTier(int commissionTier) { this.commissionTier = commissionTier; }
    public String getSocialAccounts() { return socialAccounts; }
    public void setSocialAccounts(String socialAccounts) { this.socialAccounts = socialAccounts; }
    public Integer getTotalFollowers() { return totalFollowers; }
    public void setTotalFollowers(Integer totalFollowers) { this.totalFollowers = totalFollowers; }
    public String getExpectedMonthlyBookings() { return expectedMonthlyBookings; }
    public void setExpectedMonthlyBookings(String expectedMonthlyBookings) { this.expectedMonthlyBookings = expectedMonthlyBookings; }
    public String getContentBio() { return contentBio; }
    public void setContentBio(String contentBio) { this.contentBio = contentBio; }
    public String getIdCardFrontUrl() { return idCardFrontUrl; }
    public void setIdCardFrontUrl(String idCardFrontUrl) { this.idCardFrontUrl = idCardFrontUrl; }
    public String getIdCardBackUrl() { return idCardBackUrl; }
    public void setIdCardBackUrl(String idCardBackUrl) { this.idCardBackUrl = idCardBackUrl; }
    public String getSavedWalletsJson() { return savedWalletsJson; }
    public void setSavedWalletsJson(String savedWalletsJson) { this.savedWalletsJson = savedWalletsJson; }
    public String getTelegramChatId() { return telegramChatId; }
    public void setTelegramChatId(String telegramChatId) { this.telegramChatId = telegramChatId; }
    public String getTelegramUsername() { return telegramUsername; }
    public void setTelegramUsername(String telegramUsername) { this.telegramUsername = telegramUsername; }
    public String getTelegramLinkToken() { return telegramLinkToken; }
    public void setTelegramLinkToken(String telegramLinkToken) { this.telegramLinkToken = telegramLinkToken; }
    public Instant getDeletedAt() { return deletedAt; }
    public void setDeletedAt(Instant deletedAt) { this.deletedAt = deletedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
