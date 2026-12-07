package com.refira.dashboard.payout.repository;

import com.refira.dashboard.payout.entity.PayoutRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PayoutRequestRepository extends JpaRepository<PayoutRequest, Long> {
    List<PayoutRequest> findByBloggerUserIdOrderByCreatedAtDesc(Long bloggerUserId);
    Page<PayoutRequest> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);
}
