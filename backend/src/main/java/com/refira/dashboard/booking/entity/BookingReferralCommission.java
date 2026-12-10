package com.refira.dashboard.booking.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "booking_referral_commissions")
public class BookingReferralCommission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    @Column(name = "recipient_user_id", nullable = false)
    private Long recipientUserId;

    @Column(name = "source_user_id")
    private Long sourceUserId;

    @Column(name = "referral_type", nullable = false, length = 30)
    private String referralType;

    @Column(name = "tier_level", nullable = false)
    private int tierLevel = 1;

    @Column(name = "percent_snapshot", nullable = false, precision = 5, scale = 2)
    private BigDecimal percentSnapshot = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean settled = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public Long getRecipientUserId() { return recipientUserId; }
    public void setRecipientUserId(Long recipientUserId) { this.recipientUserId = recipientUserId; }
    public Long getSourceUserId() { return sourceUserId; }
    public void setSourceUserId(Long sourceUserId) { this.sourceUserId = sourceUserId; }
    public String getReferralType() { return referralType; }
    public void setReferralType(String referralType) { this.referralType = referralType; }
    public int getTierLevel() { return tierLevel; }
    public void setTierLevel(int tierLevel) { this.tierLevel = tierLevel; }
    public BigDecimal getPercentSnapshot() { return percentSnapshot; }
    public void setPercentSnapshot(BigDecimal percentSnapshot) { this.percentSnapshot = percentSnapshot; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public boolean isSettled() { return settled; }
    public void setSettled(boolean settled) { this.settled = settled; }
    public Instant getCreatedAt() { return createdAt; }
}
