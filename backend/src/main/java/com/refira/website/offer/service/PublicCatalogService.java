package com.refira.website.offer.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.refira.dashboard.config.AppProperties;
import com.refira.website.clinic.entity.PublicClinic;
import com.refira.website.clinic.repository.PublicClinicRepository;
import com.refira.website.common.exception.BusinessException;
import com.refira.website.common.util.PublicIdCipher;
import com.refira.website.offer.entity.PublicService;
import com.refira.website.offer.repository.PublicServiceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class PublicCatalogService {

    private static final long CACHE_TTL_MILLIS = 300_000L; // 5 min TTL + instant eviction on clinic/service writes
    private static final int MAX_CACHE_ENTRIES = 500;

    private record CacheEntry<T>(T value, long expiresAtMillis) {
        boolean isValid() { return System.currentTimeMillis() < expiresAtMillis; }
    }

    private volatile CacheEntry<List<PublicOfferView>> allOffersCache;
    private volatile CacheEntry<List<PublicClinicSummary>> allClinicsCache;
    private final Map<String, CacheEntry<PublicOfferView>> offerCache = new ConcurrentHashMap<>();
    private final Map<String, CacheEntry<PublicClinicView>> clinicCache = new ConcurrentHashMap<>();

    /** Immediately invalidates cached public catalog entries when clinics or services are modified. */
    public void evictAll() {
        allOffersCache = null;
        allClinicsCache = null;
        offerCache.clear();
        clinicCache.clear();
    }

    public record PublicClinicPostView(
            Long id,
            String title,
            String description,
            String specialty,
            String beforeImageUrl,
            String afterImageUrl,
            Instant createdAt
    ) {}

    public record PublicClinicSummary(
            String clinicToken,
            String name,
            String specialty,
            List<String> specialties,
            String city,
            String address,
            String imageUrl,
            boolean verified,
            String socialLinksJson,
            int offersCount,
            BigDecimal minPrice,
            int postsCount
    ) {}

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
            String performingDoctors,
            String portfolioJson,
            long bookingsCount,
            boolean featured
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
            String socialLinksJson,
            String doctorsJson,
            List<PublicOfferView> offers,
            List<PublicClinicPostView> posts
    ) {}

    private final PublicServiceRepository serviceRepository;
    private final PublicClinicRepository clinicRepository;
    private final AppProperties props;
    private final PublicIdCipher idCipher;
    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    public PublicCatalogService(PublicServiceRepository serviceRepository,
                                PublicClinicRepository clinicRepository,
                                AppProperties props,
                                PublicIdCipher idCipher,
                                JdbcTemplate jdbc,
                                ObjectMapper objectMapper) {
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
        this.props = props;
        this.idCipher = idCipher;
        this.jdbc = jdbc;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<PublicClinicSummary> listClinics(String specialty, String city, String q) {
        List<PublicClinicSummary> all = loadAllEligibleClinicsCached();
        String specFilter = specialty != null && !specialty.isBlank() ? specialty.trim().toUpperCase() : null;
        String cityFilter = city != null && !city.isBlank() ? city.trim().toLowerCase() : null;
        String query = q != null && !q.isBlank() ? q.trim().toLowerCase() : null;

        return all.stream()
                .filter(c -> specFilter == null
                        || c.specialty().equalsIgnoreCase(specFilter)
                        || c.specialties().stream().anyMatch(s -> s.equalsIgnoreCase(specFilter)))
                .filter(c -> cityFilter == null || (c.city() != null && c.city().toLowerCase().contains(cityFilter)))
                .filter(c -> query == null
                        || c.name().toLowerCase().contains(query)
                        || (c.city() != null && c.city().toLowerCase().contains(query))
                        || (c.address() != null && c.address().toLowerCase().contains(query)))
                .toList();
    }

    private List<PublicClinicSummary> loadAllEligibleClinicsCached() {
        CacheEntry<List<PublicClinicSummary>> cached = allClinicsCache;
        if (cached != null && cached.isValid()) {
            return cached.value();
        }
        List<PublicClinic> eligibleClinics = clinicRepository.findAll().stream()
                .filter(PublicClinic::isEligibleForBookings)
                .toList();
        if (eligibleClinics.isEmpty()) {
            allClinicsCache = new CacheEntry<>(List.of(), System.currentTimeMillis() + CACHE_TTL_MILLIS);
            return List.of();
        }

        List<PublicService> allServices = serviceRepository.findAllEligibleOffers();
        Map<Long, List<PublicService>> servicesByClinic = allServices.stream()
                .collect(Collectors.groupingBy(PublicService::getClinicId));

        Map<Long, Integer> postsCountByClinic = new HashMap<>();
        jdbc.queryForList("SELECT clinic_id, COUNT(*) AS cnt FROM clinic_posts GROUP BY clinic_id")
                .forEach(r -> postsCountByClinic.put(((Number) r.get("clinic_id")).longValue(), ((Number) r.get("cnt")).intValue()));

        List<PublicClinicSummary> summaries = eligibleClinics.stream()
                .map(c -> {
                    List<PublicService> cServices = servicesByClinic.getOrDefault(c.getId(), List.of());
                    Set<String> specs = new LinkedHashSet<>();
                    if (c.getSpecialty() != null && !c.getSpecialty().isBlank()) specs.add(c.getSpecialty());
                    cServices.forEach(s -> {
                        if (s.getSpecialty() != null && !s.getSpecialty().isBlank()) specs.add(s.getSpecialty());
                    });
                    BigDecimal minPrice = cServices.stream()
                            .map(PublicService::getOfferPrice)
                            .filter(Objects::nonNull)
                            .min(Comparator.naturalOrder())
                            .orElse(null);
                    return new PublicClinicSummary(
                            idCipher.encodeClinicId(c.getId()),
                            c.getName(),
                            c.getSpecialty(),
                            new ArrayList<>(specs),
                            c.getCity(),
                            c.getAddress(),
                            resolveMediaUrl(c.getImageUrl()),
                            c.getVerifiedAt() != null,
                            c.getSocialLinksJson(),
                            cServices.size(),
                            minPrice,
                            postsCountByClinic.getOrDefault(c.getId(), 0)
                    );
                })
                .sorted(Comparator.comparingInt(PublicClinicSummary::offersCount).reversed()
                        .thenComparingInt(PublicClinicSummary::postsCount).reversed())
                .toList();

        allClinicsCache = new CacheEntry<>(summaries, System.currentTimeMillis() + CACHE_TTL_MILLIS);
        return summaries;
    }

    @Transactional(readOnly = true)
    public List<PublicOfferView> listFeaturedOffers() {
        return loadAllEligibleOfferViewsCached().stream()
                .filter(PublicOfferView::featured)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PublicOfferView> listOffers(String specialty, String city, String q, String sort) {
        List<PublicOfferView> allViews = loadAllEligibleOfferViewsCached();

        String specFilter = specialty != null && !specialty.isBlank() ? specialty.trim().toUpperCase() : null;
        String cityFilter = city != null && !city.isBlank() ? city.trim().toLowerCase() : null;
        String query = q != null && !q.isBlank() ? q.trim().toLowerCase() : null;

        List<PublicOfferView> list = allViews.stream()
                .filter(o -> specFilter == null || o.specialty().equalsIgnoreCase(specFilter))
                .filter(o -> cityFilter == null || o.city().toLowerCase().contains(cityFilter))
                .filter(o -> query == null
                        || o.title().toLowerCase().contains(query)
                        || (o.description() != null && o.description().toLowerCase().contains(query))
                        || o.clinicName().toLowerCase().contains(query))
                .toList();

        if ("popular".equalsIgnoreCase(sort)) {
            return list.stream().sorted(Comparator.comparingLong(PublicOfferView::bookingsCount).reversed()).toList();
        }
        if ("price_asc".equalsIgnoreCase(sort)) {
            return list.stream().sorted(Comparator.comparing(PublicOfferView::offerPrice)).toList();
        }
        if ("price_desc".equalsIgnoreCase(sort)) {
            return list.stream().sorted(Comparator.comparing(PublicOfferView::offerPrice).reversed()).toList();
        }
        return list;
    }

    private List<PublicOfferView> loadAllEligibleOfferViewsCached() {
        CacheEntry<List<PublicOfferView>> cached = allOffersCache;
        if (cached != null && cached.isValid()) {
            return cached.value();
        }
        List<PublicService> all = serviceRepository.findAllEligibleOffers();
        // Batch-fetch all clinics & booking counts in 2 queries (eliminates N+1 queries)
        Set<Long> clinicIds = all.stream().map(PublicService::getClinicId).collect(Collectors.toSet());
        Map<Long, PublicClinic> clinics = clinicIds.isEmpty()
                ? Collections.emptyMap()
                : clinicRepository.findAllById(clinicIds).stream()
                        .collect(Collectors.toMap(PublicClinic::getId, Function.identity()));
        Map<Long, Long> bookingCounts = new HashMap<>();
        jdbc.queryForList("SELECT service_id, COUNT(*) AS cnt FROM bookings GROUP BY service_id")
                .forEach(r -> {
                    if (r.get("service_id") != null) {
                        bookingCounts.put(((Number) r.get("service_id")).longValue(), ((Number) r.get("cnt")).longValue());
                    }
                });

        List<PublicOfferView> views = all.stream()
                .map(s -> {
                    PublicClinic c = clinics.get(s.getClinicId());
                    return c != null ? toOfferView(s, c, bookingCounts.getOrDefault(s.getId(), 0L)) : null;
                })
                .filter(Objects::nonNull)
                .toList();
        allOffersCache = new CacheEntry<>(views, System.currentTimeMillis() + CACHE_TTL_MILLIS);
        return views;
    }

    @Transactional(readOnly = true)
    public PublicOfferView getOffer(String offerToken) {
        CacheEntry<PublicOfferView> cached = offerCache.get(offerToken);
        if (cached != null && cached.isValid()) {
            return cached.value();
        }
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
        PublicOfferView view = toOfferView(s, c, 0L);
        if (offerCache.size() > MAX_CACHE_ENTRIES) offerCache.clear();
        offerCache.put(offerToken, new CacheEntry<>(view, System.currentTimeMillis() + CACHE_TTL_MILLIS));
        return view;
    }

    @Transactional(readOnly = true)
    public PublicClinicView getClinic(String clinicToken) {
        CacheEntry<PublicClinicView> cached = clinicCache.get(clinicToken);
        if (cached != null && cached.isValid()) {
            return cached.value();
        }
        long clinicId = idCipher.decodeClinicId(clinicToken);
        PublicClinic c = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!"ACTIVE".equals(c.getStatus()) && !"RESTRICTED".equals(c.getStatus())) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Clinic is not available");
        }
        List<PublicOfferView> offers = serviceRepository.findApprovedActiveByClinicId(clinicId)
                .stream()
                .map(s -> toOfferView(s, c, 0L))
                .toList();
        List<PublicClinicPostView> posts = jdbc.queryForList(
                        "SELECT id, title, description, specialty, before_image_url, after_image_url, created_at FROM clinic_posts WHERE clinic_id = ? ORDER BY created_at DESC",
                        clinicId
                ).stream()
                .map(r -> {
                    Timestamp ts = (Timestamp) r.get("created_at");
                    return new PublicClinicPostView(
                            ((Number) r.get("id")).longValue(),
                            (String) r.get("title"),
                            (String) r.get("description"),
                            (String) r.get("specialty"),
                            resolveMediaUrl((String) r.get("before_image_url")),
                            resolveMediaUrl((String) r.get("after_image_url")),
                            ts != null ? ts.toInstant() : null
                    );
                })
                .toList();
        List<String> rawDoctorsRows = jdbc.queryForList(
                "SELECT clinic_doctors_json FROM clinics WHERE id = ?", String.class, clinicId
        );
        String sanitizedDoctors = sanitizePublicDoctors(rawDoctorsRows.isEmpty() ? null : rawDoctorsRows.getFirst());

        PublicClinicView view = new PublicClinicView(
                idCipher.encodeClinicId(c.getId()), c.getName(), c.getSpecialty(), c.getCity(),
                c.getAddress(), c.getLocationUrl(), resolveMediaUrl(c.getImageUrl()),
                c.getPhone(), c.getAdditionalPhones(), c.getLicenseNumber(),
                c.getVerifiedAt() != null, c.getSocialLinksJson(), sanitizedDoctors, offers, posts
        );
        if (clinicCache.size() > MAX_CACHE_ENTRIES) clinicCache.clear();
        clinicCache.put(clinicToken, new CacheEntry<>(view, System.currentTimeMillis() + CACHE_TTL_MILLIS));
        return view;
    }

    private PublicOfferView toOfferView(PublicService s, PublicClinic c, long bookingsCount) {
        return new PublicOfferView(
                idCipher.encodeOfferId(s.getId()), idCipher.encodeClinicId(c.getId()),
                c.getName(), resolveMediaUrl(c.getImageUrl()),
                c.getAddress(), c.getLocationUrl(), c.getPhone(), c.getAdditionalPhones(),
                c.getLicenseNumber(), c.getVerifiedAt() != null, c.getCity(),
                s.getTitle(), s.getDescription(), s.getSpecialty(),
                s.getOriginalPrice(), s.getOfferPrice(),
                s.getWaitingTimeMinutes(), s.getAvailableSlots(), s.getPerformingDoctors(),
                s.getPortfolioJson(), bookingsCount, s.isFeatured()
        );
    }

    /** Strips private National ID fields (idCardUrl / idCardBackUrl) and resolves public media URLs. */
    private String sanitizePublicDoctors(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) return "[]";
        try {
            JsonNode root = objectMapper.readTree(rawJson);
            if (!root.isArray()) return "[]";
            ArrayNode out = objectMapper.createArrayNode();
            int idx = 0;
            for (JsonNode n : root) {
                String name = n.path("name").asText("").trim();
                if (name.isEmpty()) continue;
                ObjectNode doc = objectMapper.createObjectNode();
                String id = n.path("id").asText("").trim();
                doc.put("id", id.isEmpty() ? "doc-" + (++idx) : id);
                doc.put("name", name);
                if (!n.path("title").asText("").isBlank()) doc.put("title", n.path("title").asText().trim());
                if (!n.path("specialty").asText("").isBlank()) doc.put("specialty", n.path("specialty").asText().trim());
                String photo = resolveMediaUrl(n.path("photoUrl").asText(null));
                if (photo != null) doc.put("photoUrl", photo);
                if (!n.path("bio").asText("").isBlank()) doc.put("bio", n.path("bio").asText().trim());
                if (n.hasNonNull("experienceYears") && n.path("experienceYears").isNumber()) {
                    doc.put("experienceYears", n.path("experienceYears").asInt());
                }
                if (n.has("qualifications") && n.path("qualifications").isArray()) {
                    doc.set("qualifications", n.path("qualifications"));
                }
                if (n.has("experienceHighlights") && n.path("experienceHighlights").isArray()) {
                    doc.set("experienceHighlights", n.path("experienceHighlights"));
                }
                String cv = resolveMediaUrl(n.path("cvUrl").asText(null));
                if (cv != null) doc.put("cvUrl", cv);
                out.add(doc);
            }
            return objectMapper.writeValueAsString(out);
        } catch (Exception ex) {
            return "[]";
        }
    }

    private String resolveMediaUrl(String path) {
        if (path == null || path.isBlank()) return null;
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        String base = props.dashboardMediaBaseUrl() != null ? props.dashboardMediaBaseUrl().replaceAll("/$", "") : "";
        return base + path;
    }
}
