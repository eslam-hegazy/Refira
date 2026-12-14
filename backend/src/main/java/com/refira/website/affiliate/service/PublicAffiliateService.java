package com.refira.website.affiliate.service;

import com.refira.website.affiliate.entity.PublicAffiliateLink;
import com.refira.website.affiliate.repository.PublicAffiliateLinkRepository;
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

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PublicAffiliateService {

    private static final int DEDUP_MINUTES = 30;
    private static final int MAX_CACHE = 50_000;

    public record ResolveReferralResponse(
            String offerToken,
            String clinicToken,
            String linkType,
            String refCode,
            String promoCode,
            String redirectPath,
            int attributionWindowDays
    ) {}

    private final Map<String, Instant> clickDedupCache = new ConcurrentHashMap<>();
    private final PublicAffiliateLinkRepository linkRepository;
    private final PublicServiceRepository serviceRepository;
    private final PublicClinicRepository clinicRepository;
    private final JdbcTemplate jdbc;
    private final PublicIdCipher idCipher;

    public PublicAffiliateService(PublicAffiliateLinkRepository linkRepository,
                                  PublicServiceRepository serviceRepository,
                                  PublicClinicRepository clinicRepository,
                                  JdbcTemplate jdbc,
                                  PublicIdCipher idCipher) {
        this.linkRepository = linkRepository;
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
        this.jdbc = jdbc;
        this.idCipher = idCipher;
    }

    @Transactional
    public ResolveReferralResponse resolveAndTrack(String refCode, String clientIp, String userAgent) {
        PublicAffiliateLink link = linkRepository.findByRefCodeIgnoreCase(refCode.trim())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Referral link not found"));

        if (!"ACTIVE".equals(link.getStatus())) {
            throw new BusinessException(HttpStatus.GONE, "Referral link is no longer active");
        }

        // Verify blogger is ACTIVE
        List<String> statuses = jdbc.queryForList("SELECT status FROM users WHERE id = ?", String.class, link.getBloggerUserId());
        if (statuses.isEmpty() || !"ACTIVE".equals(statuses.getFirst())) {
            throw new BusinessException(HttpStatus.GONE, "Referral partner is not active");
        }

        PublicClinic clinic = clinicRepository.findById(link.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!clinic.isEligibleForBookings()) {
            throw new BusinessException(HttpStatus.GONE, "Clinic is not currently accepting bookings");
        }

        // For service-specific links, verify the service is still eligible
        PublicService service = null;
        if (link.getServiceId() != null) {
            service = serviceRepository.findById(link.getServiceId())
                    .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Offer not found"));
            if (!service.isPubliclyAvailable()) {
                throw new BusinessException(HttpStatus.GONE, "Offer is currently unavailable");
            }
        }

        // 30-minute click deduplication per (IP + User-Agent + affiliate_link_id)
        String dedupKey = clientIp + "|" + (userAgent != null ? userAgent.hashCode() : 0) + "|" + link.getId();
        Instant now = Instant.now();
        if (clickDedupCache.size() > MAX_CACHE) {
            clickDedupCache.clear();
        }
        Instant lastClick = clickDedupCache.get(dedupKey);
        if (lastClick == null || lastClick.isBefore(now.minus(DEDUP_MINUTES, ChronoUnit.MINUTES))) {
            clickDedupCache.put(dedupKey, now);
            linkRepository.incrementClicks(link.getId());
        }

        int windowDays = readIntSetting("attribution_window_days", 14);
        String clinicToken = idCipher.encodeClinicId(clinic.getId());
        if (service == null) {
            return new ResolveReferralResponse(null, clinicToken, "CLINIC", link.getRefCode(), link.getPromoCode(), "/clinics/" + clinicToken, windowDays);
        }
        String offerToken = idCipher.encodeOfferId(service.getId());
        String internalPath = "/offers/" + offerToken;
        return new ResolveReferralResponse(offerToken, clinicToken, "SERVICE", link.getRefCode(), link.getPromoCode(), internalPath, windowDays);
    }

    private int readIntSetting(String key, int fallback) {
        List<String> vals = jdbc.queryForList("SELECT setting_value FROM platform_settings WHERE setting_key = ?", String.class, key);
        if (vals.isEmpty()) return fallback;
        try {
            return Integer.parseInt(vals.getFirst().trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }
}
