package com.refira.dashboard.service.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "services")
public class ClinicService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false, length = 80)
    private String specialty;

    @Column(name = "original_price", precision = 12, scale = 2)
    private BigDecimal originalPrice;

    @Column(name = "offer_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal offerPrice;

    @Column(name = "blogger_commission_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal bloggerCommissionPercent;

    @Column(name = "max_daily_bookings")
    private Integer maxDailyBookings;

    @Column(name = "waiting_time_minutes")
    private Integer waitingTimeMinutes;

    @Column(name = "available_slots", length = 2000)
    private String availableSlots;

    @Column(name = "performing_doctors", length = 1000)
    private String performingDoctors;

    @Column(name = "portfolio_json", columnDefinition = "TEXT")
    private String portfolioJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "approval_status", nullable = false, length = 30)
    private ServiceApprovalStatus approvalStatus = ServiceApprovalStatus.PENDING_REVIEW;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ServiceStatus status = ServiceStatus.ACTIVE;

    @Column(name = "rejection_reason", length = 300)
    private String rejectionReason;

    @Column(name = "is_featured", nullable = false)
    private boolean featured = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getClinicId() { return clinicId; }
    public void setClinicId(Long clinicId) { this.clinicId = clinicId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getSpecialty() { return specialty; }
    public void setSpecialty(String specialty) { this.specialty = specialty; }
    public BigDecimal getOriginalPrice() { return originalPrice; }
    public void setOriginalPrice(BigDecimal originalPrice) { this.originalPrice = originalPrice; }
    public BigDecimal getOfferPrice() { return offerPrice; }
    public void setOfferPrice(BigDecimal offerPrice) { this.offerPrice = offerPrice; }
    public BigDecimal getBloggerCommissionPercent() { return bloggerCommissionPercent; }
    public void setBloggerCommissionPercent(BigDecimal bloggerCommissionPercent) { this.bloggerCommissionPercent = bloggerCommissionPercent; }
    public Integer getMaxDailyBookings() { return maxDailyBookings; }
    public void setMaxDailyBookings(Integer maxDailyBookings) { this.maxDailyBookings = maxDailyBookings; }
    public Integer getWaitingTimeMinutes() { return waitingTimeMinutes; }
    public void setWaitingTimeMinutes(Integer waitingTimeMinutes) { this.waitingTimeMinutes = waitingTimeMinutes; }
    public String getAvailableSlots() { return availableSlots; }
    public void setAvailableSlots(String availableSlots) { this.availableSlots = availableSlots; }
    public String getPerformingDoctors() { return performingDoctors; }
    public void setPerformingDoctors(String performingDoctors) { this.performingDoctors = performingDoctors; }
    public String getPortfolioJson() { return portfolioJson; }
    public void setPortfolioJson(String portfolioJson) { this.portfolioJson = portfolioJson; }
    public ServiceApprovalStatus getApprovalStatus() { return approvalStatus; }
    public void setApprovalStatus(ServiceApprovalStatus approvalStatus) { this.approvalStatus = approvalStatus; }
    public ServiceStatus getStatus() { return status; }
    public void setStatus(ServiceStatus status) { this.status = status; }
    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
