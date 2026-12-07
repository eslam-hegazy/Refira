package com.refira.dashboard.clinic.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "clinic_violations")
public class ClinicViolation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "clinic_id", nullable = false)
    private Long clinicId;

    @Column(name = "booking_id")
    private Long bookingId;

    @Column(nullable = false, length = 500)
    private String reason;

    @Column(name = "strike_number", nullable = false)
    private int strikeNumber;

    @Column(name = "action_taken", nullable = false, length = 30)
    private String actionTaken; // WARNING, RESTRICTED, SUSPENDED

    @Column(name = "created_by_admin_id", nullable = false)
    private Long createdByAdminId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getClinicId() { return clinicId; }
    public void setClinicId(Long clinicId) { this.clinicId = clinicId; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public int getStrikeNumber() { return strikeNumber; }
    public void setStrikeNumber(int strikeNumber) { this.strikeNumber = strikeNumber; }
    public String getActionTaken() { return actionTaken; }
    public void setActionTaken(String actionTaken) { this.actionTaken = actionTaken; }
    public Long getCreatedByAdminId() { return createdByAdminId; }
    public void setCreatedByAdminId(Long createdByAdminId) { this.createdByAdminId = createdByAdminId; }
    public Instant getCreatedAt() { return createdAt; }
}
