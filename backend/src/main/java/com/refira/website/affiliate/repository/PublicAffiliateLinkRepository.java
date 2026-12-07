package com.refira.website.affiliate.repository;

import com.refira.website.affiliate.entity.PublicAffiliateLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface PublicAffiliateLinkRepository extends JpaRepository<PublicAffiliateLink, Long> {
    Optional<PublicAffiliateLink> findByRefCodeIgnoreCase(String refCode);
    Optional<PublicAffiliateLink> findByPromoCodeIgnoreCase(String promoCode);

    @Modifying
    @Query("UPDATE PublicAffiliateLink l SET l.clicksCount = l.clicksCount + 1 WHERE l.id = :id")
    void incrementClicks(Long id);
}
