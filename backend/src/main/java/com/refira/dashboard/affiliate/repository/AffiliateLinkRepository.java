package com.refira.dashboard.affiliate.repository;

import com.refira.dashboard.affiliate.entity.AffiliateLink;
import com.refira.dashboard.affiliate.entity.AffiliateLinkStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AffiliateLinkRepository extends JpaRepository<AffiliateLink, Long> {
    Optional<AffiliateLink> findByBloggerUserIdAndServiceId(Long bloggerUserId, Long serviceId);
    Optional<AffiliateLink> findFirstByBloggerUserIdAndClinicIdAndLinkType(Long bloggerUserId, Long clinicId, String linkType);
    Optional<AffiliateLink> findByIdAndBloggerUserId(Long id, Long bloggerUserId);
    Optional<AffiliateLink> findByRefCode(String refCode);
    List<AffiliateLink> findByBloggerUserIdAndStatusNotOrderByCreatedAtDesc(Long bloggerUserId, AffiliateLinkStatus excluded);
}
