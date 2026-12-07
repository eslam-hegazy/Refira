package com.refira.landing.lead.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "landing_leads")
public class Lead {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "lead_type", nullable = false, length = 20)
    private LeadType leadType;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "entity_name", length = 150)
    private String entityName;

    @Column(name = "specialty_or_niche", length = 80)
    private String specialtyOrNiche;

    @Column(name = "city", length = 80)
    private String city;

    @Column(name = "whatsapp_phone", nullable = false, unique = true, length = 11)
    private String whatsappPhone;

    @Column(name = "platform", length = 20)
    private String platform;

    @Column(name = "social_url", length = 300)
    private String socialUrl;

    @Column(name = "followers_count")
    private Integer followersCount;

    @Column(name = "terms_accepted", nullable = false)
    private boolean termsAccepted = true;

    @OneToMany(mappedBy = "lead", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<LeadSocialAccount> socialAccounts = new ArrayList<>();

    @Column(name = "source_ip", length = 64)
    private String sourceIp;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = OffsetDateTime.now();
        }
    }

    public void addSocialAccount(LeadSocialAccount account) {
        account.setLead(this);
        this.socialAccounts.add(account);
    }

    public Long getId() { return id; }

    public LeadType getLeadType() { return leadType; }
    public void setLeadType(LeadType leadType) { this.leadType = leadType; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getEntityName() { return entityName; }
    public void setEntityName(String entityName) { this.entityName = entityName; }

    public String getSpecialtyOrNiche() { return specialtyOrNiche; }
    public void setSpecialtyOrNiche(String specialtyOrNiche) { this.specialtyOrNiche = specialtyOrNiche; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getWhatsappPhone() { return whatsappPhone; }
    public void setWhatsappPhone(String whatsappPhone) { this.whatsappPhone = whatsappPhone; }

    public String getPlatform() { return platform; }
    public void setPlatform(String platform) { this.platform = platform; }

    public String getSocialUrl() { return socialUrl; }
    public void setSocialUrl(String socialUrl) { this.socialUrl = socialUrl; }

    public Integer getFollowersCount() { return followersCount; }
    public void setFollowersCount(Integer followersCount) { this.followersCount = followersCount; }

    public boolean isTermsAccepted() { return termsAccepted; }
    public void setTermsAccepted(boolean termsAccepted) { this.termsAccepted = termsAccepted; }

    public List<LeadSocialAccount> getSocialAccounts() { return socialAccounts; }

    public String getSourceIp() { return sourceIp; }
    public void setSourceIp(String sourceIp) { this.sourceIp = sourceIp; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
}
