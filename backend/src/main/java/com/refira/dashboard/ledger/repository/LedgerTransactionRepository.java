package com.refira.dashboard.ledger.repository;

import com.refira.dashboard.ledger.entity.LedgerTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LedgerTransactionRepository extends JpaRepository<LedgerTransaction, Long> {
    Page<LedgerTransaction> findByWalletIdOrderByCreatedAtDesc(Long walletId, Pageable pageable);
    Page<LedgerTransaction> findByClinicIdOrderByCreatedAtDesc(Long clinicId, Pageable pageable);
}
