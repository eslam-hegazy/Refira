package com.refira.dashboard.service.controller;

import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.repository.ClinicServiceRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Public (unauthenticated) offers API for the customer-facing Refira website & landing page.
 * Never exposes internal blogger commission rates.
 */
@RestController
@RequestMapping("/api/v1/public/offers")
@Tag(name = "02-A. Public — Featured & Active Offers", description = "Publicly visible approved clinic offers for the user website")
public class PublicOffersController {

    public record PublicOfferView(
            Long serviceId,
            Long clinicId,
            String clinicName,
            String city,
            String title,
            String description,
            String specialty,
            BigDecimal originalPrice,
            BigDecimal offerPrice,
            boolean featured
    ) {}

    private final ClinicServiceRepository serviceRepository;
    private final ClinicRepository clinicRepository;

    public PublicOffersController(ClinicServiceRepository serviceRepository,
                                  ClinicRepository clinicRepository) {
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
    }

    @GetMapping("/featured")
    @Operation(summary = "List approved active Featured services for the public user website")
    public ApiResponse<Page<PublicOfferView>> featured(@RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "12") int size) {
        Page<ClinicService> result = serviceRepository.findFeaturedPublicOffers(
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50))
        );
        return ApiResponse.ok(toPublicViews(result));
    }

    @GetMapping
    @Operation(summary = "List all approved active services (featured first) for the public user website")
    public ApiResponse<Page<PublicOfferView>> allOffers(@RequestParam(defaultValue = "0") int page,
                                                        @RequestParam(defaultValue = "24") int size) {
        Page<ClinicService> result = serviceRepository.findMarketplaceOffers(
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100))
        );
        return ApiResponse.ok(toPublicViews(result));
    }

    private Page<PublicOfferView> toPublicViews(Page<ClinicService> page) {
        Set<Long> clinicIds = page.getContent().stream().map(ClinicService::getClinicId).collect(Collectors.toSet());
        Map<Long, Clinic> clinics = clinicRepository.findAllById(clinicIds).stream()
                .collect(Collectors.toMap(Clinic::getId, Function.identity()));
        return page.map(s -> {
            Clinic c = clinics.get(s.getClinicId());
            return new PublicOfferView(
                    s.getId(),
                    s.getClinicId(),
                    c != null ? c.getName() : "",
                    c != null ? c.getCity() : "",
                    s.getTitle(),
                    s.getDescription(),
                    s.getSpecialty(),
                    s.getOriginalPrice(),
                    s.getOfferPrice(),
                    s.isFeatured()
            );
        });
    }
}
