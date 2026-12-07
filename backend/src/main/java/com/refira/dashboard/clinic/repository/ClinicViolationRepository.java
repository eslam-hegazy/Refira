package com.refira.dashboard.clinic.repository;

import com.refira.dashboard.clinic.entity.ClinicViolation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClinicViolationRepository extends JpaRepository<ClinicViolation, Long> {
    List<ClinicViolation> findByClinicIdOrderByCreatedAtDesc(Long clinicId);
}
