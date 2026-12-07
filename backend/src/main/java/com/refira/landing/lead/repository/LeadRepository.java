package com.refira.landing.lead.repository;

import com.refira.landing.lead.entity.Lead;
import com.refira.landing.lead.entity.LeadType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LeadRepository extends JpaRepository<Lead, Long> {

    boolean existsByWhatsappPhone(String whatsappPhone);

    long countByLeadType(LeadType leadType);

    Page<Lead> findByLeadType(LeadType leadType, Pageable pageable);
}
