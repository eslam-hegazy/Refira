package com.refira.dashboard.settlement.repository;

import com.refira.dashboard.settlement.entity.ClinicSettlement;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ClinicSettlementRepository extends JpaRepository<ClinicSettlement, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM ClinicSettlement s WHERE s.id = :id")
    Optional<ClinicSettlement> findByIdForUpdate(Long id);

    List<ClinicSettlement> findByClinicIdOrderByCreatedAtDesc(Long clinicId);
    Page<ClinicSettlement> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
}
