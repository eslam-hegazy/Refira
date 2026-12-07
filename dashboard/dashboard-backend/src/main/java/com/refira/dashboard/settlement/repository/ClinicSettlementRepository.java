package com.refira.dashboard.settlement.repository;

import com.refira.dashboard.settlement.entity.ClinicSettlement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ClinicSettlementRepository extends JpaRepository<ClinicSettlement, Long> {
    List<ClinicSettlement> findByClinicIdOrderByCreatedAtDesc(Long clinicId);
    Page<ClinicSettlement> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
}
