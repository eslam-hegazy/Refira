package com.refira.landing.lead.dto;

public record SocialAccountResponse(
        String platform,
        String profileUrl,
        Integer followersCount
) {}
