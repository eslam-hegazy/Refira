package com.refira.dashboard.payout.repository;

import com.refira.dashboard.payout.entity.PayoutRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PayoutRequest p WHERE p.id = :id")
    Optional<PayoutRequest> findByIdForUpdate(Long id);

    List<PayoutRequest> findByBloggerUserIdOrderByCreatedAtDesc(Long bloggerUserId);
    Page<PayoutRequest> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
}
