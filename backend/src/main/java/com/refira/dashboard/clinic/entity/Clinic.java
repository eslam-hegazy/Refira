package com.refira.dashboard.clinic.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "clinics")
public class Clinic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false, unique = true)
    private Long ownerUserId;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 80)
    private String specialty;

    @Column(nullable = false, length = 80)
    private String city;

    @Column(length = 300)
    private String address;

    @Column(name = "location_url", length = 500)
    private String locationUrl;

    @Column(name = "image_url", length = 400)
    private String imageUrl;

    @Column(length = 20)
    private String phone;

    @Column(name = "additional_phones", length = 300)
    private String additionalPhones;

    @Column(name = "license_number", length = 100)
    private String licenseNumber;

    @Column(name = "verification_doc_url", length = 500)
    private String verificationDocUrl;

    @Column(name = "owner_id_card_url", length = 500)
    private String ownerIdCardUrl;

    @Column(name = "is_multi_doctor", nullable = false)
    private boolean multiDoctor = false;

    @Column(name = "clinic_doctors_json", columnDefinition = "TEXT")
    private String clinicDoctorsJson;

    @Column(name = "social_links_json", columnDefinition = "TEXT")
    private String socialLinksJson;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "verified_by_admin_id")
    private Long verifiedByAdminId;

    @Column(name = "credit_limit", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditLimit = new BigDecimal("5000.00");

    @Column(name = "current_debt", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentDebt = BigDecimal.ZERO;

    @Column(name = "prepaid_balance", nullable = false, precision = 12, scale = 2)
    private BigDecimal prepaidBalance = BigDecimal.ZERO;

    @Column(name = "strikes_count", nullable = false)
    private int strikesCount = 0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ClinicStatus status = ClinicStatus.PENDING_APPROVAL;

    @Column(name = "is_accepting_bookings", nullable = false)
    private boolean acceptingBookings = true;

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

    public boolean isEligibleForBookings() {
        return (status == ClinicStatus.ACTIVE || status == ClinicStatus.RESTRICTED)
                && acceptingBookings
                && currentDebt.compareTo(creditLimit) < 0;
    }

    public Long getId() { return id; }
    public Long getOwnerUserId() { return ownerUserId; }
    public void setOwnerUserId(Long ownerUserId) { this.ownerUserId = ownerUserId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSpecialty() { return specialty; }
    public void setSpecialty(String specialty) { this.specialty = specialty; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getLocationUrl() { return locationUrl; }
    public void setLocationUrl(String locationUrl) { this.locationUrl = locationUrl; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getAdditionalPhones() { return additionalPhones; }
    public void setAdditionalPhones(String additionalPhones) { this.additionalPhones = additionalPhones; }
    public String getLicenseNumber() { return licenseNumber; }
    public void setLicenseNumber(String licenseNumber) { this.licenseNumber = licenseNumber; }
    public String getVerificationDocUrl() { return verificationDocUrl; }
    public void setVerificationDocUrl(String verificationDocUrl) { this.verificationDocUrl = verificationDocUrl; }
    public String getOwnerIdCardUrl() { return ownerIdCardUrl; }
    public void setOwnerIdCardUrl(String ownerIdCardUrl) { this.ownerIdCardUrl = ownerIdCardUrl; }
    public boolean isMultiDoctor() { return multiDoctor; }
    public void setMultiDoctor(boolean multiDoctor) { this.multiDoctor = multiDoctor; }
    public String getClinicDoctorsJson() { return clinicDoctorsJson; }
    public void setClinicDoctorsJson(String clinicDoctorsJson) { this.clinicDoctorsJson = clinicDoctorsJson; }
    public String getSocialLinksJson() { return socialLinksJson; }
    public void setSocialLinksJson(String socialLinksJson) { this.socialLinksJson = socialLinksJson; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(Instant verifiedAt) { this.verifiedAt = verifiedAt; }
    public Long getVerifiedByAdminId() { return verifiedByAdminId; }
    public void setVerifiedByAdminId(Long verifiedByAdminId) { this.verifiedByAdminId = verifiedByAdminId; }
    public BigDecimal getCreditLimit() { return creditLimit; }
    public void setCreditLimit(BigDecimal creditLimit) { this.creditLimit = creditLimit; }
    public BigDecimal getCurrentDebt() { return currentDebt; }
    public void setCurrentDebt(BigDecimal currentDebt) { this.currentDebt = currentDebt; }
    public BigDecimal getPrepaidBalance() { return prepaidBalance; }
    public void setPrepaidBalance(BigDecimal prepaidBalance) { this.prepaidBalance = prepaidBalance; }
    public int getStrikesCount() { return strikesCount; }
    public void setStrikesCount(int strikesCount) { this.strikesCount = strikesCount; }
    public ClinicStatus getStatus() { return status; }
    public void setStatus(ClinicStatus status) { this.status = status; }
    public boolean isAcceptingBookings() { return acceptingBookings; }
    public void setAcceptingBookings(boolean acceptingBookings) { this.acceptingBookings = acceptingBookings; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
