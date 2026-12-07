package com.refira.website.offer.repository;

import com.refira.website.offer.entity.PublicService;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface PublicServiceRepository extends JpaRepository<PublicService, Long> {

    @Query("""
            SELECT s FROM PublicService s
            JOIN PublicClinic c ON c.id = s.clinicId
            WHERE s.approvalStatus = 'APPROVED'
              AND s.status = 'ACTIVE'
              AND c.status IN ('ACTIVE', 'RESTRICTED')
              AND c.acceptingBookings = true
              AND c.currentDebt < c.creditLimit
            ORDER BY s.createdAt DESC
            """)
    List<PublicService> findAllEligibleOffers();

    @Query("""
            SELECT s FROM PublicService s
            WHERE s.clinicId = :clinicId
              AND s.approvalStatus = 'APPROVED'
              AND s.status = 'ACTIVE'
            ORDER BY s.createdAt DESC
            """)
    List<PublicService> findApprovedActiveByClinicId(Long clinicId);
}
