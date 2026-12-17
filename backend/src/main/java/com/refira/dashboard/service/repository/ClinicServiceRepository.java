package com.refira.dashboard.service.repository;

import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceApprovalStatus;
import com.refira.dashboard.service.entity.ServiceStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ClinicServiceRepository extends JpaRepository<ClinicService, Long> {
    List<ClinicService> findByClinicIdAndStatusNot(Long clinicId, ServiceStatus excluded);
    long countByClinicIdAndFeaturedTrueAndStatusNot(Long clinicId, ServiceStatus excluded);
    Optional<ClinicService> findByIdAndClinicId(Long id, Long clinicId);
    Page<ClinicService> findByApprovalStatus(ServiceApprovalStatus status, Pageable pageable);

    @Query("""
            SELECT s FROM ClinicService s, Clinic c
            WHERE s.clinicId = c.id
              AND s.approvalStatus = 'APPROVED'
              AND s.status = 'ACTIVE'
              AND c.status IN ('ACTIVE', 'RESTRICTED')
              AND c.acceptingBookings = true
              AND c.currentDebt < c.creditLimit
            ORDER BY s.featured DESC, s.createdAt DESC
            """)
    Page<ClinicService> findMarketplaceOffers(Pageable pageable);

    @Query("""
            SELECT s FROM ClinicService s, Clinic c
            WHERE s.clinicId = c.id
              AND s.featured = true
              AND s.approvalStatus = 'APPROVED'
              AND s.status = 'ACTIVE'
              AND c.status IN ('ACTIVE', 'RESTRICTED')
              AND c.acceptingBookings = true
              AND c.currentDebt < c.creditLimit
            ORDER BY s.updatedAt DESC, s.createdAt DESC
            """)
    Page<ClinicService> findFeaturedPublicOffers(Pageable pageable);
}
