package com.refira.landing.lead.dto;

import com.refira.landing.lead.entity.LeadType;

import java.time.OffsetDateTime;
import java.util.List;

public record LeadResponse(
        Long id,
        LeadType leadType,
        String fullName,
        String entityName,
        String specialtyOrNiche,
        String city,
        String whatsappPhone,
        String platform,
        String socialUrl,
        Integer followersCount,
        List<SocialAccountResponse> socialAccounts,
        boolean termsAccepted,
        OffsetDateTime createdAt
) {}
