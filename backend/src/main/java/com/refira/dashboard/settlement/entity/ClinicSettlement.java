package com.refira.dashboard.settlement.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "clinic_settlements")
public class ClinicSettlement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "settlement_type", nullable = false, length = 30)
    private String settlementType = "DEBT_PAYMENT"; // DEBT_PAYMENT or PREPAID_TOPUP

    @Column(name = "payment_method", nullable = false, length = 20)
    private String paymentMethod; // INSTAPAY or E_WALLET

    @Column(name = "sender_account", length = 150)
    private String senderAccount;

    @Column(name = "transfer_reference", nullable = false, length = 120)
    private String transferReference;

    @Column(name = "receipt_url", length = 400)
    private String receiptUrl;

    @Column(nullable = false, length = 20)
    private String status = "PENDING"; // PENDING, APPROVED, REJECTED

    @Column(name = "blogger_released_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal bloggerReleasedAmount = BigDecimal.ZERO;

    @Column(name = "platform_share_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal platformShareAmount = BigDecimal.ZERO;

    @Column(name = "admin_note", length = 300)
    private String adminNote;

    @Column(name = "submitted_by_user_id", nullable = false)
    private Long submittedByUserId;

    @Column(name = "reviewed_by_admin_id")
    private Long reviewedByAdminId;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getClinicId() { return clinicId; }
    public void setClinicId(Long clinicId) { this.clinicId = clinicId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getSettlementType() { return settlementType; }
    public void setSettlementType(String settlementType) { this.settlementType = settlementType; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getSenderAccount() { return senderAccount; }
    public void setSenderAccount(String senderAccount) { this.senderAccount = senderAccount; }
    public String getTransferReference() { return transferReference; }
    public void setTransferReference(String transferReference) { this.transferReference = transferReference; }
    public String getReceiptUrl() { return receiptUrl; }
    public void setReceiptUrl(String receiptUrl) { this.receiptUrl = receiptUrl; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getBloggerReleasedAmount() { return bloggerReleasedAmount != null ? bloggerReleasedAmount : BigDecimal.ZERO; }
    public void setBloggerReleasedAmount(BigDecimal bloggerReleasedAmount) { this.bloggerReleasedAmount = bloggerReleasedAmount != null ? bloggerReleasedAmount : BigDecimal.ZERO; }
    public BigDecimal getPlatformShareAmount() { return platformShareAmount != null ? platformShareAmount : BigDecimal.ZERO; }
    public void setPlatformShareAmount(BigDecimal platformShareAmount) { this.platformShareAmount = platformShareAmount != null ? platformShareAmount : BigDecimal.ZERO; }
    public String getAdminNote() { return adminNote; }
    public void setAdminNote(String adminNote) { this.adminNote = adminNote; }
    public Long getSubmittedByUserId() { return submittedByUserId; }
    public void setSubmittedByUserId(Long submittedByUserId) { this.submittedByUserId = submittedByUserId; }
    public Long getReviewedByAdminId() { return reviewedByAdminId; }
    public void setReviewedByAdminId(Long reviewedByAdminId) { this.reviewedByAdminId = reviewedByAdminId; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
