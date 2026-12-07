package com.refira.website.clinic.repository;

import com.refira.website.clinic.entity.PublicClinic;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicClinicRepository extends JpaRepository<PublicClinic, Long> {
}
