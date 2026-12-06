package com.refira.landing.lead.mapper;

import com.refira.landing.lead.dto.LeadRequest;
import com.refira.landing.lead.dto.LeadResponse;
import com.refira.landing.lead.dto.SocialAccountRequest;
import com.refira.landing.lead.dto.SocialAccountResponse;
import com.refira.landing.lead.entity.Lead;
import com.refira.landing.lead.entity.LeadSocialAccount;
import com.refira.landing.lead.entity.LeadType;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class LeadMapper {

    public Lead toEntity(LeadRequest req, String normalizedPhone) {
        Lead lead = new Lead();
        lead.setLeadType(req.leadType());
        lead.setFullName(clean(req.fullName()));
        lead.setEntityName(clean(req.entityName()));
        lead.setSpecialtyOrNiche(clean(req.specialtyOrNiche()));
        lead.setCity(clean(req.city()));
        lead.setWhatsappPhone(normalizedPhone);
        lead.setTermsAccepted(Boolean.TRUE.equals(req.termsAccepted()));

        if (req.leadType() == LeadType.DOCTOR) {
            lead.setSocialUrl(clean(req.socialUrl()));
        } else if (req.leadType() == LeadType.BLOGGER) {
            List<SocialAccountRequest> accounts = req.socialAccounts();
            if (accounts != null && !accounts.isEmpty()) {
                int totalFollowers = 0;
                for (SocialAccountRequest acc : accounts) {
                    LeadSocialAccount entity = new LeadSocialAccount();
                    entity.setPlatform(clean(acc.platform()));
                    entity.setProfileUrl(clean(acc.profileUrl()));
                    entity.setFollowersCount(acc.followersCount());
                    lead.addSocialAccount(entity);
                    totalFollowers += acc.followersCount();
                }
                // Keep summary columns populated with primary platform & total followers
                SocialAccountRequest primary = accounts.get(0);
                lead.setPlatform(clean(primary.platform()));
                lead.setSocialUrl(clean(primary.profileUrl()));
                lead.setFollowersCount(totalFollowers);
            } else {
                // Backward compatibility for single-platform payload
                lead.setPlatform(clean(req.platform()));
                lead.setSocialUrl(clean(req.socialUrl()));
                lead.setFollowersCount(req.followersCount());
                if (clean(req.platform()) != null && clean(req.socialUrl()) != null) {
                    LeadSocialAccount entity = new LeadSocialAccount();
                    entity.setPlatform(clean(req.platform()));
                    entity.setProfileUrl(clean(req.socialUrl()));
                    entity.setFollowersCount(req.followersCount() != null ? req.followersCount() : 0);
                    lead.addSocialAccount(entity);
                }
            }
        }
        return lead;
    }

    public LeadResponse toResponse(Lead l) {
        List<SocialAccountResponse> socials = l.getSocialAccounts().stream()
                .map(s -> new SocialAccountResponse(s.getPlatform(), s.getProfileUrl(), s.getFollowersCount()))
                .toList();
        return new LeadResponse(l.getId(), l.getLeadType(), l.getFullName(), l.getEntityName(),
                l.getSpecialtyOrNiche(), l.getCity(), l.getWhatsappPhone(), l.getPlatform(),
                l.getSocialUrl(), l.getFollowersCount(), socials, l.isTermsAccepted(), l.getCreatedAt());
    }

    private String clean(String value) {
        if (value == null) return null;
        String v = value.strip().replaceAll("\\s+", " ");
        return v.isEmpty() ? null : v;
    }
}
