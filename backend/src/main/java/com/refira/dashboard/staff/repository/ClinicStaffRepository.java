package com.refira.dashboard.staff.repository;

import com.refira.dashboard.staff.entity.ClinicStaff;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClinicStaffRepository extends JpaRepository<ClinicStaff, Long> {
    Optional<ClinicStaff> findByUserIdAndActiveTrue(Long userId);
    Optional<ClinicStaff> findByUserIdAndClinicId(Long userId, Long clinicId);
    List<ClinicStaff> findByClinicId(Long clinicId);
}
