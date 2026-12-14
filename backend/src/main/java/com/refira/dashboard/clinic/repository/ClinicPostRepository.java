package com.refira.dashboard.clinic.repository;

import com.refira.dashboard.clinic.entity.ClinicPost;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClinicPostRepository extends JpaRepository<ClinicPost, Long> {
    List<ClinicPost> findByClinicIdOrderByCreatedAtDesc(Long clinicId);
    Optional<ClinicPost> findByIdAndClinicId(Long id, Long clinicId);
}
