package com.refira.website.offer.service;

import com.refira.dashboard.config.AppProperties;
import com.refira.website.clinic.entity.PublicClinic;
import com.refira.website.clinic.repository.PublicClinicRepository;
import com.refira.website.common.exception.BusinessException;
import com.refira.website.common.util.PublicIdCipher;
import com.refira.website.offer.entity.PublicService;
import com.refira.website.offer.repository.PublicServiceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
public class PublicCatalogService {

    public record PublicOfferView(
            String offerToken,
            String clinicToken,
            String clinicName,
            String clinicImageUrl,
            String clinicAddress,
            String clinicLocationUrl,
            String clinicPhone,
            String clinicAdditionalPhones,
            String clinicLicenseNumber,
            boolean clinicVerified,
            String city,
            String title,
            String description,
            String specialty,
            BigDecimal originalPrice,
            BigDecimal offerPrice,
            Integer waitingTimeMinutes,
            String availableSlots,
            String performingDoctors
    ) {}

    public record PublicClinicView(
            String clinicToken,
            String name,
            String specialty,
            String city,
            String address,
            String locationUrl,
            String imageUrl,
            String phone,
            String additionalPhones,
            String licenseNumber,
            boolean verified,
            List<PublicOfferView> offers
    ) {}

    private final PublicServiceRepository serviceRepository;
    private final PublicClinicRepository clinicRepository;
    private final AppProperties props;
    private final PublicIdCipher idCipher;

    public PublicCatalogService(PublicServiceRepository serviceRepository,
                                PublicClinicRepository clinicRepository,
                                AppProperties props,
                                PublicIdCipher idCipher) {
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
        this.props = props;
        this.idCipher = idCipher;
    }

    @Transactional(readOnly = true)
    public List<PublicOfferView> listOffers(String specialty, String city, String q, String sort) {
        List<PublicService> all = serviceRepository.findAllEligibleOffers();
        Map<Long, PublicClinic> clinics = new HashMap<>();
        for (PublicService s : all) {
            clinics.computeIfAbsent(s.getClinicId(), id -> clinicRepository.findById(id).orElse(null));
        }

        String specFilter = specialty != null && !specialty.isBlank() ? specialty.trim().toUpperCase() : null;
        String cityFilter = city != null && !city.isBlank() ? city.trim().toLowerCase() : null;
        String query = q != null && !q.isBlank() ? q.trim().toLowerCase() : null;

        List<PublicOfferView> list = all.stream()
                .map(s -> {
                    PublicClinic c = clinics.get(s.getClinicId());
                    return c != null ? toOfferView(s, c) : null;
                })
                .filter(Objects::nonNull)
                .filter(o -> specFilter == null || o.specialty().equalsIgnoreCase(specFilter))
                .filter(o -> cityFilter == null || o.city().toLowerCase().contains(cityFilter))
                .filter(o -> query == null
                        || o.title().toLowerCase().contains(query)
                        || (o.description() != null && o.description().toLowerCase().contains(query))
                        || o.clinicName().toLowerCase().contains(query))
                .toList();

        if ("price_asc".equalsIgnoreCase(sort)) {
            return list.stream().sorted(Comparator.comparing(PublicOfferView::offerPrice)).toList();
        }
        if ("price_desc".equalsIgnoreCase(sort)) {
            return list.stream().sorted(Comparator.comparing(PublicOfferView::offerPrice).reversed()).toList();
        }
        return list;
    }

    @Transactional(readOnly = true)
    public PublicOfferView getOffer(String offerToken) {
        long serviceId = idCipher.decodeOfferId(offerToken);
        PublicService s = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Offer not found"));
        if (!s.isPubliclyAvailable()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Offer is currently unavailable");
        }
        PublicClinic c = clinicRepository.findById(s.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!c.isEligibleForBookings()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Clinic is not currently accepting bookings");
        }
        return toOfferView(s, c);
    }

    @Transactional(readOnly = true)
    public PublicClinicView getClinic(String clinicToken) {
        long clinicId = idCipher.decodeClinicId(clinicToken);
        PublicClinic c = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!"ACTIVE".equals(c.getStatus()) && !"RESTRICTED".equals(c.getStatus())) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Clinic is not available");
        }
        List<PublicOfferView> offers = serviceRepository.findApprovedActiveByClinicId(clinicId)
                .stream()
                .map(s -> toOfferView(s, c))
                .toList();
        return new PublicClinicView(
                idCipher.encodeClinicId(c.getId()), c.getName(), c.getSpecialty(), c.getCity(),
                c.getAddress(), c.getLocationUrl(), resolveMediaUrl(c.getImageUrl()),
                c.getPhone(), c.getAdditionalPhones(), c.getLicenseNumber(),
                c.getVerifiedAt() != null, offers
        );
    }

    private PublicOfferView toOfferView(PublicService s, PublicClinic c) {
        return new PublicOfferView(
                idCipher.encodeOfferId(s.getId()), idCipher.encodeClinicId(c.getId()),
                c.getName(), resolveMediaUrl(c.getImageUrl()),
                c.getAddress(), c.getLocationUrl(), c.getPhone(), c.getAdditionalPhones(),
                c.getLicenseNumber(), c.getVerifiedAt() != null, c.getCity(),
                s.getTitle(), s.getDescription(), s.getSpecialty(),
                s.getOriginalPrice(), s.getOfferPrice(),
                s.getWaitingTimeMinutes(), s.getAvailableSlots(), s.getPerformingDoctors()
        );
    }

    private String resolveMediaUrl(String path) {
        if (path == null || path.isBlank()) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        String base = props.dashboardMediaBaseUrl() != null ? props.dashboardMediaBaseUrl().replaceAll("/$", "") : "";
        return base + path;
    }
}
