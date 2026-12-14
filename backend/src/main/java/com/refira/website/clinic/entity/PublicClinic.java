package com.refira.website.clinic.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "clinics")
public class PublicClinic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "owner_user_id", nullable = false)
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

    @Column(name = "social_links_json", columnDefinition = "TEXT")
    private String socialLinksJson;

    @Column(name = "license_number", length = 100)
    private String licenseNumber;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "credit_limit", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditLimit;

    @Column(name = "current_debt", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentDebt;

    @Column(nullable = false, length = 30)
    private String status;

    @Column(name = "is_accepting_bookings", nullable = false)
    private boolean acceptingBookings;

    public boolean isEligibleForBookings() {
        return ("ACTIVE".equals(status) || "RESTRICTED".equals(status))
                && acceptingBookings
                && currentDebt.compareTo(creditLimit) < 0;
    }

    public Long getId() { return id; }
    public Long getOwnerUserId() { return ownerUserId; }
    public String getName() { return name; }
    public String getSpecialty() { return specialty; }
    public String getCity() { return city; }
    public String getAddress() { return address; }
    public String getLocationUrl() { return locationUrl; }
    public String getImageUrl() { return imageUrl; }
    public String getPhone() { return phone; }
    public String getAdditionalPhones() { return additionalPhones; }
    public String getSocialLinksJson() { return socialLinksJson; }
    public String getLicenseNumber() { return licenseNumber; }
    public Instant getVerifiedAt() { return verifiedAt; }
    public BigDecimal getCreditLimit() { return creditLimit; }
    public BigDecimal getCurrentDebt() { return currentDebt; }
    public String getStatus() { return status; }
    public boolean isAcceptingBookings() { return acceptingBookings; }
}
