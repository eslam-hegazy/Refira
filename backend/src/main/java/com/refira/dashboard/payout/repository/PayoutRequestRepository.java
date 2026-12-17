package com.refira.dashboard.payout.repository;

import com.refira.dashboard.payout.entity.PayoutRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/payout/repository/PayoutRequestRepository.java
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
=======
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/payout/repository/PayoutRequestRepository.java

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM PayoutRequest p WHERE p.id = :id")
    Optional<PayoutRequest> findByIdForUpdate(Long id);

    List<PayoutRequest> findByBloggerUserIdOrderByCreatedAtDesc(Long bloggerUserId);
    Page<PayoutRequest> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
    Page<PayoutRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);

    long countByStatus(String status);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM PayoutRequest p WHERE p.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") String status);
}
