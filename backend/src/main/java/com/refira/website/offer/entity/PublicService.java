package com.refira.website.offer.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "services")
public class PublicService {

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

    @Column(name = "approval_status", nullable = false, length = 30)
    private String approvalStatus;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "is_featured", nullable = false)
    private boolean featured = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public boolean isPubliclyAvailable() {
        return "APPROVED".equals(approvalStatus) && "ACTIVE".equals(status);
    }

    public Long getId() { return id; }
    public Long getClinicId() { return clinicId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getSpecialty() { return specialty; }
    public BigDecimal getOriginalPrice() { return originalPrice; }
    public BigDecimal getOfferPrice() { return offerPrice; }
    public BigDecimal getBloggerCommissionPercent() { return bloggerCommissionPercent; }
    public Integer getMaxDailyBookings() { return maxDailyBookings; }
    public Integer getWaitingTimeMinutes() { return waitingTimeMinutes; }
    public String getAvailableSlots() { return availableSlots; }
    public String getPerformingDoctors() { return performingDoctors; }
    public String getPortfolioJson() { return portfolioJson; }
    public String getApprovalStatus() { return approvalStatus; }
    public String getStatus() { return status; }
    public boolean isFeatured() { return featured; }
    public Instant getCreatedAt() { return createdAt; }
}
