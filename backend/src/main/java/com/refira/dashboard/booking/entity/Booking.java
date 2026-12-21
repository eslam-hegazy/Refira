package com.refira.dashboard.booking.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_code", nullable = false, unique = true, length = 20)
    private String bookingCode;

    @Column(name = "otp_code", nullable = false, length = 10)
    private String otpCode;

    @Column(name = "qr_token", nullable = false, unique = true, length = 64)
    private String qrToken;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Column(name = "affiliate_link_id")
    private Long affiliateLinkId;

    @Column(name = "blogger_user_id")
    private Long bloggerUserId;

    @Column(name = "patient_name", nullable = false, length = 120)
    private String patientName;

    @Column(name = "patient_phone", nullable = false, length = 20)
    private String patientPhone;

    @Column(name = "preferred_date")
    private LocalDate preferredDate;

    @Column(name = "assigned_doctor_id", length = 64)
    private String assignedDoctorId;

    @Column(name = "assigned_doctor_name", length = 150)
    private String assignedDoctorName;

    @Column(name = "price_snapshot", nullable = false, precision = 12, scale = 2)
    private BigDecimal priceSnapshot;

    @Column(name = "blogger_commission_percent_snapshot", nullable = false, precision = 5, scale = 2)
    private BigDecimal bloggerCommissionPercentSnapshot = BigDecimal.ZERO;

    @Column(name = "blogger_commission_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal bloggerCommissionAmount = BigDecimal.ZERO;

    @Column(name = "platform_fee_percent_snapshot", nullable = false, precision = 5, scale = 2)
    private BigDecimal platformFeePercentSnapshot = BigDecimal.ZERO;

    @Column(name = "platform_fee_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal platformFeeAmount = BigDecimal.ZERO;

    @Column(name = "partner_referrer_user_id")
    private Long partnerReferrerUserId;

    @Column(name = "partner_referral_percent_snapshot", nullable = false, precision = 5, scale = 2)
    private BigDecimal partnerReferralPercentSnapshot = BigDecimal.ZERO;

    @Column(name = "partner_referral_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal partnerReferralAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private BookingStatus status = BookingStatus.NEW;

    @Column(name = "otp_attempts", nullable = false)
    private int otpAttempts = 0;

    @Column(name = "reception_notes", length = 500)
    private String receptionNotes;

    @Column(name = "checked_in_by_user_id")
    private Long checkedInByUserId;

    @Column(name = "checked_in_at")
    private Instant checkedInAt;

    @Column(name = "settled_with_clinic", nullable = false)
    private boolean settledWithClinic = false;

    @Column(name = "settled_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal settledAmount = BigDecimal.ZERO;

    @Column(name = "blogger_released_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal bloggerReleasedAmount = BigDecimal.ZERO;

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

    public BigDecimal totalClinicCharge() {
        return bloggerCommissionAmount
                .add(platformFeeAmount)
                .add(partnerReferralAmount != null ? partnerReferralAmount : BigDecimal.ZERO);
    }

    public Long getPartnerReferrerUserId() { return partnerReferrerUserId; }
    public void setPartnerReferrerUserId(Long partnerReferrerUserId) { this.partnerReferrerUserId = partnerReferrerUserId; }
    public BigDecimal getPartnerReferralPercentSnapshot() { return partnerReferralPercentSnapshot; }
    public void setPartnerReferralPercentSnapshot(BigDecimal partnerReferralPercentSnapshot) { this.partnerReferralPercentSnapshot = partnerReferralPercentSnapshot; }
    public BigDecimal getPartnerReferralAmount() { return partnerReferralAmount; }
    public void setPartnerReferralAmount(BigDecimal partnerReferralAmount) { this.partnerReferralAmount = partnerReferralAmount; }

    public Long getId() { return id; }
    public String getBookingCode() { return bookingCode; }
    public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }
    public String getOtpCode() { return otpCode; }
    public void setOtpCode(String otpCode) { this.otpCode = otpCode; }
    public String getQrToken() { return qrToken; }
    public void setQrToken(String qrToken) { this.qrToken = qrToken; }
    public Long getClinicId() { return clinicId; }
    public void setClinicId(Long clinicId) { this.clinicId = clinicId; }
    public Long getServiceId() { return serviceId; }
    public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
    public Long getAffiliateLinkId() { return affiliateLinkId; }
    public void setAffiliateLinkId(Long affiliateLinkId) { this.affiliateLinkId = affiliateLinkId; }
    public Long getBloggerUserId() { return bloggerUserId; }
    public void setBloggerUserId(Long bloggerUserId) { this.bloggerUserId = bloggerUserId; }
    public String getPatientName() { return patientName; }
    public void setPatientName(String patientName) { this.patientName = patientName; }
    public String getPatientPhone() { return patientPhone; }
    public void setPatientPhone(String patientPhone) { this.patientPhone = patientPhone; }
    public LocalDate getPreferredDate() { return preferredDate; }
    public void setPreferredDate(LocalDate preferredDate) { this.preferredDate = preferredDate; }
    public String getAssignedDoctorId() { return assignedDoctorId; }
    public void setAssignedDoctorId(String assignedDoctorId) { this.assignedDoctorId = assignedDoctorId; }
    public String getAssignedDoctorName() { return assignedDoctorName; }
    public void setAssignedDoctorName(String assignedDoctorName) { this.assignedDoctorName = assignedDoctorName; }
    public BigDecimal getPriceSnapshot() { return priceSnapshot; }
    public void setPriceSnapshot(BigDecimal priceSnapshot) { this.priceSnapshot = priceSnapshot; }
    public BigDecimal getBloggerCommissionPercentSnapshot() { return bloggerCommissionPercentSnapshot; }
    public void setBloggerCommissionPercentSnapshot(BigDecimal v) { this.bloggerCommissionPercentSnapshot = v; }
    public BigDecimal getBloggerCommissionAmount() { return bloggerCommissionAmount; }
    public void setBloggerCommissionAmount(BigDecimal v) { this.bloggerCommissionAmount = v; }
    public BigDecimal getPlatformFeePercentSnapshot() { return platformFeePercentSnapshot; }
    public void setPlatformFeePercentSnapshot(BigDecimal v) { this.platformFeePercentSnapshot = v; }
    public BigDecimal getPlatformFeeAmount() { return platformFeeAmount; }
    public void setPlatformFeeAmount(BigDecimal v) { this.platformFeeAmount = v; }
    public BookingStatus getStatus() { return status; }
    public void setStatus(BookingStatus status) { this.status = status; }
    public int getOtpAttempts() { return otpAttempts; }
    public void setOtpAttempts(int otpAttempts) { this.otpAttempts = otpAttempts; }
    public String getReceptionNotes() { return receptionNotes; }
    public void setReceptionNotes(String receptionNotes) { this.receptionNotes = receptionNotes; }
    public Long getCheckedInByUserId() { return checkedInByUserId; }
    public void setCheckedInByUserId(Long checkedInByUserId) { this.checkedInByUserId = checkedInByUserId; }
    public Instant getCheckedInAt() { return checkedInAt; }
    public void setCheckedInAt(Instant checkedInAt) { this.checkedInAt = checkedInAt; }
    public boolean isSettledWithClinic() { return settledWithClinic; }
    public void setSettledWithClinic(boolean settledWithClinic) { this.settledWithClinic = settledWithClinic; }
    public BigDecimal getSettledAmount() { return settledAmount != null ? settledAmount : BigDecimal.ZERO; }
    public void setSettledAmount(BigDecimal settledAmount) { this.settledAmount = settledAmount != null ? settledAmount : BigDecimal.ZERO; }
    public BigDecimal getBloggerReleasedAmount() { return bloggerReleasedAmount != null ? bloggerReleasedAmount : BigDecimal.ZERO; }
    public void setBloggerReleasedAmount(BigDecimal bloggerReleasedAmount) { this.bloggerReleasedAmount = bloggerReleasedAmount != null ? bloggerReleasedAmount : BigDecimal.ZERO; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
