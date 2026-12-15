package com.refira.dashboard.clinic.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.CacheConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.website.offer.service.PublicCatalogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;

@RestController
public class ClinicController {

    public record UpdateMyClinicRequest(
            @Size(min = 2, max = 150) String name,
            @Size(max = 300) String address,
            @Size(max = 500) String locationUrl,
            @Size(max = 400) String imageUrl,
            @Size(max = 20) String phone,
            @Size(max = 300) String additionalPhones,
            Boolean acceptingBookings,
            Boolean isMultiDoctor,
            @Size(max = 4000) String clinicDoctorsJson,
            @Size(max = 4000) String socialLinksJson,
            @Size(max = 500) String ownerIdCardUrl
    ) {}

    public record AdminUpdateClinicRequest(
            @Size(min = 2, max = 150) String name,
            @Size(max = 80) String specialty,
            @Size(max = 80) String city,
            @Size(max = 300) String address,
            @Size(max = 500) String locationUrl,
            @Size(max = 400) String imageUrl,
            @Size(max = 20) String phone,
            @Size(max = 300) String additionalPhones,
            @Size(max = 4000) String socialLinksJson,
            Boolean acceptingBookings,
            ClinicStatus status,
            @DecimalMin("0.00") BigDecimal creditLimit,
            @Size(max = 100) String licenseNumber,
            Boolean verify
    ) {}

    private final ClinicRepository clinicRepository;
    private final PublicCatalogService publicCatalogService;
    private final ObjectMapper objectMapper;

    public ClinicController(ClinicRepository clinicRepository,
                            PublicCatalogService publicCatalogService,
                            ObjectMapper objectMapper) {
        this.clinicRepository = clinicRepository;
        this.publicCatalogService = publicCatalogService;
        this.objectMapper = objectMapper;
    }

    @GetMapping("/api/v1/doctor/clinic")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional(readOnly = true)
    public ApiResponse<Clinic> myClinic(@AuthenticationPrincipal AuthenticatedUser user) {
        Clinic clinic = clinicRepository.findById(user.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        return ApiResponse.ok(clinic);
    }

    @PatchMapping("/api/v1/doctor/clinic")
    @PreAuthorize("hasAuthority('CLINIC_MANAGE')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC, CacheConfig.CACHE_ANALYTICS}, allEntries = true)
    public ApiResponse<Clinic> updateMyClinic(@AuthenticationPrincipal AuthenticatedUser user,
                                              @Valid @RequestBody UpdateMyClinicRequest req) {
        Clinic clinic = clinicRepository.findById(user.requireClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (req.name() != null && !req.name().isBlank()) clinic.setName(req.name().trim());
        if (req.address() != null) clinic.setAddress(req.address().trim());
        if (req.locationUrl() != null) clinic.setLocationUrl(req.locationUrl().trim());
        if (req.imageUrl() != null && !req.imageUrl().isBlank()) clinic.setImageUrl(req.imageUrl().trim());
        if (req.phone() != null) clinic.setPhone(req.phone().trim());
        if (req.additionalPhones() != null) clinic.setAdditionalPhones(req.additionalPhones().trim());
        if (req.acceptingBookings() != null) clinic.setAcceptingBookings(req.acceptingBookings());
        if (req.isMultiDoctor() != null) clinic.setMultiDoctor(req.isMultiDoctor());
        if (req.clinicDoctorsJson() != null) {
            String trimmedJson = req.clinicDoctorsJson().trim();
            if (!trimmedJson.isEmpty()) {
                if (clinic.getStatus() != ClinicStatus.ACTIVE) {
                    throw new BusinessException(HttpStatus.FORBIDDEN, "Only verified active clinics can add additional doctors");
                }
                validateAdditionalDoctorsIdCards(trimmedJson);
            }
            clinic.setClinicDoctorsJson(trimmedJson);
        }
        if (req.socialLinksJson() != null) clinic.setSocialLinksJson(req.socialLinksJson().trim());
        if (req.ownerIdCardUrl() != null && !req.ownerIdCardUrl().isBlank()) {
            clinic.setOwnerIdCardUrl(req.ownerIdCardUrl().trim());
        }
        if (clinic.getImageUrl() == null || clinic.getImageUrl().isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Clinic photo is required");
        }
        Clinic saved = clinicRepository.save(clinic);
        publicCatalogService.evictAll();
        return ApiResponse.ok("Clinic updated", saved);
    }

    @GetMapping("/api/v1/admin/clinics")
    @PreAuthorize("hasAuthority('ADMIN_CLINICS')")
    @Transactional(readOnly = true)
    public ApiResponse<Page<Clinic>> listClinics(@RequestParam(required = false) ClinicStatus status,
                                                 @RequestParam(defaultValue = "0") int page,
                                                 @RequestParam(defaultValue = "50") int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Clinic> result = (status != null)
                ? clinicRepository.findByStatus(status, pageable)
                : clinicRepository.findByStatusNot(ClinicStatus.ARCHIVED, pageable);
        return ApiResponse.ok(result);
    }

    @PatchMapping("/api/v1/admin/clinics/{clinicId}")
    @PreAuthorize("hasAuthority('ADMIN_CLINICS')")
    @Transactional
    @CacheEvict(value = {CacheConfig.CACHE_BLOGGER_CLINIC, CacheConfig.CACHE_ANALYTICS}, allEntries = true)
    public ApiResponse<Clinic> adminUpdateClinic(@PathVariable Long clinicId,
                                                 @Valid @RequestBody AdminUpdateClinicRequest req,
                                                 @AuthenticationPrincipal AuthenticatedUser admin) {
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (req.name() != null && !req.name().isBlank()) clinic.setName(req.name().trim());
        if (req.specialty() != null && !req.specialty().isBlank()) clinic.setSpecialty(req.specialty().trim());
        if (req.city() != null && !req.city().isBlank()) clinic.setCity(req.city().trim());
        if (req.address() != null) clinic.setAddress(req.address().trim());
        if (req.locationUrl() != null) clinic.setLocationUrl(req.locationUrl().trim());
        if (req.imageUrl() != null && !req.imageUrl().isBlank()) clinic.setImageUrl(req.imageUrl().trim());
        if (req.phone() != null) clinic.setPhone(req.phone().trim());
        if (req.additionalPhones() != null) clinic.setAdditionalPhones(req.additionalPhones().trim());
        if (req.socialLinksJson() != null) clinic.setSocialLinksJson(req.socialLinksJson().trim());
        if (req.acceptingBookings() != null) clinic.setAcceptingBookings(req.acceptingBookings());
        if (req.status() != null) clinic.setStatus(req.status());
        if (req.creditLimit() != null) clinic.setCreditLimit(req.creditLimit());
        if (req.licenseNumber() != null) clinic.setLicenseNumber(req.licenseNumber().trim());
        if (Boolean.TRUE.equals(req.verify())) {
            clinic.setVerifiedAt(Instant.now());
            clinic.setVerifiedByAdminId(admin.userId());
            if (clinic.getStatus() == ClinicStatus.PENDING_APPROVAL) {
                clinic.setStatus(ClinicStatus.ACTIVE);
            }
        }
        Clinic saved = clinicRepository.save(clinic);
        publicCatalogService.evictAll();
        return ApiResponse.ok("Clinic updated", saved);
    }

    private void validateAdditionalDoctorsIdCards(String doctorsJson) {
        try {
            JsonNode arr = objectMapper.readTree(doctorsJson);
            if (!arr.isArray()) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid clinic doctors list format");
            }
            for (JsonNode doc : arr) {
                String docName = doc.path("name").asText("").trim();
                String idCardFront = doc.path("idCardUrl").asText("").trim();
                String idCardBack = doc.path("idCardBackUrl").asText("").trim();
                if (!docName.isEmpty() && (idCardFront.isEmpty() || idCardBack.isEmpty())) {
                    throw new BusinessException(
                            HttpStatus.BAD_REQUEST,
                            "يجب رفع صورة البطاقة الشخصية (وش وضهر) لكل طبيب مضاف في العيادة (" + docName + ")"
                    );
                }
            }
        } catch (BusinessException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid clinic doctors JSON");
        }
    }
}
