package com.refira.dashboard.auth.dto;

import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;

public final class AuthDtos {

    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record RegisterRequest(
            @NotNull Role accountType, // Only DOCTOR or BLOGGER allowed
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @NotBlank @Size(min = 10, max = 20) String whatsappPhone,
            // Optional Partner Invite Code (Doctor or Blogger referral)
            @Size(max = 32) String inviteCode,
            // National ID Card (Front & Back) — required on registration UI for both Doctors and Bloggers
            @Size(max = 500) String idCardFrontUrl,
            @Size(max = 500) String idCardBackUrl,
            // Doctor-only fields
            @Size(max = 150) String clinicName,
            @Size(max = 80) String specialty,
            @Size(max = 80) String city,
            @Size(max = 300) String address,
            @Size(max = 500) String locationUrl,
            @Size(max = 400) String clinicImageUrl,
            @Size(max = 100) String licenseNumber,
            @Size(max = 500) String verificationDocUrl,
            @Size(max = 500) String ownerIdCardUrl,
            Boolean isMultiDoctor,
            @Size(max = 4000) String clinicDoctorsJson,
            // Blogger-only fields
            @Size(max = 4000) String socialAccounts,
            Integer totalFollowers,
            @Size(max = 40) String expectedMonthlyBookings,
            @Size(max = 1000) String contentBio
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {}

    public record UserProfileResponse(
            Long id,
            String email,
            String fullName,
            String whatsappPhone,
            Role role,
            Set<String> permissions,
            UserStatus status,
            boolean mustChangePassword,
            Long clinicId
    ) {}

    public record RefreshTokenRequest(String refreshToken) {}

    public record SavedWalletsRequest(@Size(max = 4000) String walletsJson) {}

    public record AuthResponse(
            String accessToken,
            long expiresInSeconds,
            UserProfileResponse user,
            String refreshToken
    ) {
        public AuthResponse(String accessToken, long expiresInSeconds, UserProfileResponse user) {
            this(accessToken, expiresInSeconds, user, null);
        }
    }
}
