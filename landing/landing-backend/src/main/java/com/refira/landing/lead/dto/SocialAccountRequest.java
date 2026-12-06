package com.refira.landing.lead.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SocialAccountRequest(
        @NotBlank(message = "{validation.platform.required}")
        @Pattern(regexp = "^(INSTAGRAM|TIKTOK|YOUTUBE|FACEBOOK)$", message = "{validation.platform.invalid}")
        String platform,

        @NotBlank(message = "{validation.socialUrl.required}")
        @Size(max = 300, message = "{validation.socialUrl.invalid}")
        String profileUrl,

        @NotNull(message = "{validation.followers.required}")
        @Min(value = 0, message = "{validation.followers.invalid}")
        @Max(value = 500_000_000, message = "{validation.followers.invalid}")
        Integer followersCount
) {}
