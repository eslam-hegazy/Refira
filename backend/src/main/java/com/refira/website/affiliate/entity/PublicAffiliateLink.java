package com.refira.website.affiliate.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "affiliate_links")
public class PublicAffiliateLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "blogger_user_id", nullable = false)
    private Long bloggerUserId;

    @Column(name = "service_id")
    private Long serviceId;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(name = "link_type", length = 20)
    private String linkType;

    @Column(name = "ref_code", nullable = false, length = 32)
    private String refCode;

    @Column(name = "promo_code", length = 32)
    private String promoCode;

    @Column(name = "clicks_count", nullable = false)
    private long clicksCount;

    @Column(nullable = false, length = 30)
    private String status;

    public Long getId() { return id; }
    public Long getBloggerUserId() { return bloggerUserId; }
    public Long getServiceId() { return serviceId; }
    public Long getClinicId() { return clinicId; }
    public String getLinkType() { return linkType; }
    public String getRefCode() { return refCode; }
    public String getPromoCode() { return promoCode; }
    public long getClicksCount() { return clicksCount; }
    public void setClicksCount(long clicksCount) { this.clicksCount = clicksCount; }
    public String getStatus() { return status; }
}
