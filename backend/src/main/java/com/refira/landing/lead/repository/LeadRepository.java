package com.refira.landing.lead.repository;

import com.refira.landing.lead.entity.Lead;
import com.refira.landing.lead.entity.LeadType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LeadRepository extends JpaRepository<Lead, Long> {

    boolean existsByWhatsappPhone(String whatsappPhone);

    long countByLeadType(LeadType leadType);

    @EntityGraph(attributePaths = "socialAccounts")
    @Override
    List<Lead> findAll();

    @EntityGraph(attributePaths = "socialAccounts")
    Page<Lead> findByLeadType(LeadType leadType, Pageable pageable);
}
