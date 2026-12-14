package com.refira.dashboard.affiliate.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "affiliate_links")
public class AffiliateLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "blogger_user_id", nullable = false)
    private Long bloggerUserId;

    @Column(name = "service_id")
    private Long serviceId;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(name = "link_type", nullable = false, length = 20)
    private String linkType = "SERVICE";

    @Column(name = "ref_code", nullable = false, unique = true, length = 32)
    private String refCode;

    @Column(name = "promo_code", unique = true, length = 32)
    private String promoCode;

    @Column(name = "clicks_count", nullable = false)
    private long clicksCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AffiliateLinkStatus status = AffiliateLinkStatus.ACTIVE;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getBloggerUserId() { return bloggerUserId; }
    public void setBloggerUserId(Long bloggerUserId) { this.bloggerUserId = bloggerUserId; }
    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public Long getClinicId() { return clinicId; }
    public void setClinicId(Long clinicId) { this.clinicId = clinicId; }
    public String getLinkType() { return linkType; }
    public void setLinkType(String linkType) { this.linkType = linkType; }
    public String getRefCode() { return refCode; }
    public void setRefCode(String refCode) { this.refCode = refCode; }
    public String getPromoCode() { return promoCode; }
    public void setPromoCode(String promoCode) { this.promoCode = promoCode; }
    public long getClicksCount() { return clicksCount; }
    public void setClicksCount(long clicksCount) { this.clicksCount = clicksCount; }
    public AffiliateLinkStatus getStatus() { return status; }
    public void setStatus(AffiliateLinkStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
}
