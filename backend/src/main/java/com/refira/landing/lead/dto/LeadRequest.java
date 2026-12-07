package com.refira.landing.lead.dto;

import com.refira.landing.lead.entity.LeadType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record LeadRequest(
        @NotNull(message = "{validation.leadType.required}")
        LeadType leadType,

        @NotBlank(message = "{validation.fullName.required}")
        @Size(min = 3, max = 120, message = "{validation.fullName.size}")
        String fullName,

        @Size(max = 150, message = "{validation.entityName.size}")
        String entityName,

        @Size(max = 80)
        String specialtyOrNiche,

        @Size(max = 80)
        String city,

        @NotBlank(message = "{validation.phone.required}")
        @Size(max = 20, message = "{validation.phone.invalid}")
        String whatsappPhone,

        @Pattern(regexp = "^(INSTAGRAM|TIKTOK|YOUTUBE|FACEBOOK)?$", message = "{validation.platform.invalid}")
        String platform,

        @Size(max = 300, message = "{validation.socialUrl.invalid}")
        String socialUrl,

        @Min(value = 0, message = "{validation.followers.invalid}")
        @Max(value = 500_000_000, message = "{validation.followers.invalid}")
        Integer followersCount,

        @Valid
        @Size(max = 4, message = "{validation.socialAccounts.max}")
        List<SocialAccountRequest> socialAccounts,

        Boolean termsAccepted,

        @Size(max = 200)
        String website
) {}
