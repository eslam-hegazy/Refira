package com.refira.website.booking.service;

import com.refira.website.affiliate.entity.PublicAffiliateLink;
import com.refira.website.affiliate.repository.PublicAffiliateLinkRepository;
import com.refira.dashboard.common.notify.PlatformNotificationService;
import com.refira.website.booking.entity.PublicBooking;
import com.refira.website.booking.entity.PublicBookingAuditLog;
import com.refira.website.booking.repository.PublicBookingAuditLogRepository;
import com.refira.website.booking.repository.PublicBookingRepository;
import com.refira.website.clinic.entity.PublicClinic;
import com.refira.website.clinic.repository.PublicClinicRepository;
import com.refira.website.common.exception.BusinessException;
import com.refira.website.common.util.CryptoUtil;
import com.refira.website.common.util.PublicIdCipher;
import com.refira.website.offer.entity.PublicService;
import com.refira.website.offer.repository.PublicServiceRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

@Service
public class PublicBookingService {

    public record CreatePublicBookingRequest(
            @NotBlank @Size(max = 64) String offerToken,
            @NotBlank @Size(min = 2, max = 120) String patientName,
            @NotBlank @Pattern(regexp = "^01[0125][0-9]{8}$", message = "Invalid Egyptian mobile number (must be 11 digits starting with 01)") String patientPhone,
            LocalDate preferredDate,
            @Size(max = 120) String preferredSlot,
            @Size(max = 32) String refCode,
            @Size(max = 32) String promoCode,
            String website // Honeypot field — must remain empty
    ) {}

    public record PublicBookingConfirmation(
            String bookingCode,
            String otpCode,
            String qrToken,
            String serviceTitle,
            String clinicName,
            String clinicAddress,
            String clinicLocationUrl,
            String clinicPhone,
            BigDecimal amountToPayAtClinic,
            LocalDate preferredDate,
            String preferredSlot,
            boolean referralApplied
    ) {}

    private final PublicServiceRepository serviceRepository;
    private final PublicClinicRepository clinicRepository;
    private final PublicAffiliateLinkRepository linkRepository;
    private final PublicBookingRepository bookingRepository;
    private final PublicBookingAuditLogRepository auditRepository;
    private final JdbcTemplate jdbc;
    private final PublicIdCipher idCipher;
    private final PlatformNotificationService notificationService;

    public PublicBookingService(PublicServiceRepository serviceRepository,
                                PublicClinicRepository clinicRepository,
                                PublicAffiliateLinkRepository linkRepository,
                                PublicBookingRepository bookingRepository,
                                PublicBookingAuditLogRepository auditRepository,
                                JdbcTemplate jdbc,
                                PublicIdCipher idCipher,
                                PlatformNotificationService notificationService) {
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
        this.linkRepository = linkRepository;
        this.bookingRepository = bookingRepository;
        this.auditRepository = auditRepository;
        this.jdbc = jdbc;
        this.idCipher = idCipher;
        this.notificationService = notificationService;
    }

    @Transactional
    public PublicBookingConfirmation createBooking(CreatePublicBookingRequest req) {
        // Honeypot check against automated bots
        if (req.website() != null && !req.website().isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid submission");
        }

        long serviceId = idCipher.decodeOfferId(req.offerToken());
        PublicService service = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Offer not found"));
        if (!service.isPubliclyAvailable()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "This offer is no longer available");
        }

        PublicClinic clinic = clinicRepository.findById(service.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!clinic.isEligibleForBookings()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "This clinic is not currently accepting bookings");
        }

        // Daily cap check
        if (service.getMaxDailyBookings() != null) {
            long todayCount = bookingRepository.countByServiceIdAndCreatedAtAfter(
                    service.getId(), Instant.now().minus(24, ChronoUnit.HOURS)
            );
            if (todayCount >= service.getMaxDailyBookings()) {
                throw new BusinessException(HttpStatus.CONFLICT, "Daily booking limit reached for this offer");
            }
        }

        String phone = req.patientPhone().trim();
        // Duplicate phone/service 24h cooldown
        if (bookingRepository.existsByPatientPhoneAndServiceIdAndCreatedAtAfter(
                phone, service.getId(), Instant.now().minus(24, ChronoUnit.HOURS))) {
            throw new BusinessException(HttpStatus.CONFLICT, "You already booked this offer recently. Please wait before booking again.");
        }

        // Server-side attribution resolution: manual promoCode takes priority over refCode
        PublicAffiliateLink attributedLink = resolveEligibleLink(req, service.getId(), clinic.getId());

        // Fraud guard: self-referral phone block & repeat-patient commission cooldown
        Long bloggerId = null;
        Long linkId = null;
        if (attributedLink != null) {
            List<String> bloggerPhones = jdbc.queryForList(
                    "SELECT whatsapp_phone FROM users WHERE id = ? AND status = 'ACTIVE'",
                    String.class, attributedLink.getBloggerUserId()
            );
            if (!bloggerPhones.isEmpty()) {
                String bPhone = bloggerPhones.getFirst();
                boolean isSelfReferral = bPhone != null && bPhone.replaceAll("\\D", "").equals(phone.replaceAll("\\D", ""));
                int repeatDays = readIntSetting("repeat_patient_cooldown_days", 90);
                boolean isRepeatPatient = bookingRepository.existsByPatientPhoneAndClinicIdAndStatusInAndCreatedAtAfter(
                        phone, clinic.getId(), Set.of("COMPLETED", "FORCE_COMPLETED"),
                        Instant.now().minus(repeatDays, ChronoUnit.DAYS)
                );
                if (!isSelfReferral && !isRepeatPatient) {
                    bloggerId = attributedLink.getBloggerUserId();
                    linkId = attributedLink.getId();
                }
            }
        }

        // Immutable financial snapshot calculated strictly server-side
        BigDecimal price = service.getOfferPrice();
        BigDecimal platformFeePct = readDecimalSetting("platform_fee_percent", new BigDecimal("4.00"));
        BigDecimal platformFeeAmt = price.multiply(platformFeePct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);

        // Apply silent 3-level Blogger commission tier (Tier 1 = full rate, Tier 2 = -1.5%, Tier 3 = -3.0%)
        BigDecimal bloggerPct = BigDecimal.ZERO;
        BigDecimal bloggerAmt = BigDecimal.ZERO;
        BigDecimal tierPoolPct = BigDecimal.ZERO;
        BigDecimal tierPoolAmt = BigDecimal.ZERO;
        if (bloggerId != null) {
            BigDecimal grossBloggerPct = service.getBloggerCommissionPercent();
            List<Integer> tiers = jdbc.queryForList("SELECT commission_tier FROM users WHERE id = ?", Integer.class, bloggerId);
            int rawTier = (!tiers.isEmpty() && tiers.getFirst() != null) ? tiers.getFirst() : 1;
            int tier = Math.max(1, Math.min(3, rawTier));
            BigDecimal step = readDecimalSetting("blogger_tier_step_percent", new BigDecimal("1.50"));
            tierPoolPct = step.multiply(BigDecimal.valueOf(tier - 1)).min(grossBloggerPct);
            bloggerPct = grossBloggerPct.subtract(tierPoolPct);

            BigDecimal grossBloggerAmt = price.multiply(grossBloggerPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            bloggerAmt = price.multiply(bloggerPct).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            tierPoolAmt = grossBloggerAmt.subtract(bloggerAmt);
        }

        String bookingCode = generateUniqueBookingCode();
        String otpCode = CryptoUtil.randomOtp6();
        String qrToken = CryptoUtil.randomQrToken();

        PublicBooking booking = new PublicBooking();
        booking.setBookingCode(bookingCode);
        booking.setOtpCode(otpCode);
        booking.setQrToken(qrToken);
        booking.setClinicId(clinic.getId());
        booking.setServiceId(service.getId());
        booking.setAffiliateLinkId(linkId);
        booking.setBloggerUserId(bloggerId);
        booking.setPatientName(req.patientName().trim());
        booking.setPatientPhone(phone);
        booking.setPreferredDate(req.preferredDate());
        booking.setPriceSnapshot(price);
        booking.setBloggerCommissionPercentSnapshot(bloggerPct);
        booking.setBloggerCommissionAmount(bloggerAmt);
        booking.setPartnerReferralPercentSnapshot(tierPoolPct);
        booking.setPartnerReferralAmount(tierPoolAmt);
        booking.setPlatformFeePercentSnapshot(platformFeePct);
        booking.setPlatformFeeAmount(platformFeeAmt);
        booking.setStatus("NEW");
        if (req.preferredSlot() != null && !req.preferredSlot().isBlank()) {
            booking.setReceptionNotes("Preferred slot: " + req.preferredSlot().trim());
        }
        booking = bookingRepository.save(booking);

        PublicBookingAuditLog audit = new PublicBookingAuditLog();
        audit.setBookingId(booking.getId());
        audit.setFromStatus(null);
        audit.setToStatus("NEW");
        audit.setNote(bloggerId != null ? "Public website booking via referral link #" + linkId : "Direct public website booking");
        auditRepository.save(audit);

        notificationService.sendPatientBookingConfirmation(
                phone,
                req.patientName().trim(),
                bookingCode,
                otpCode,
                service.getTitle(),
                clinic.getName(),
                req.preferredDate(),
                req.preferredSlot(),
                price,
                clinic.getAddress(),
                clinic.getPhone(),
                clinic.getLocationUrl()
        );

        return new PublicBookingConfirmation(
                bookingCode,
                otpCode,
                qrToken,
                service.getTitle(),
                clinic.getName(),
                clinic.getAddress(),
                clinic.getLocationUrl(),
                clinic.getPhone(),
                price,
                req.preferredDate(),
                req.preferredSlot(),
                bloggerId != null
        );
    }

    private PublicAffiliateLink resolveEligibleLink(CreatePublicBookingRequest req, Long serviceId, Long clinicId) {
        if (req.promoCode() != null && !req.promoCode().isBlank()) {
            var byPromo = linkRepository.findByPromoCodeIgnoreCase(req.promoCode().trim());
            if (byPromo.isPresent() && linkMatchesService(byPromo.get(), serviceId, clinicId)) {
                return byPromo.get();
            }
        }
        if (req.refCode() != null && !req.refCode().isBlank()) {
            var byRef = linkRepository.findByRefCodeIgnoreCase(req.refCode().trim());
            if (byRef.isPresent() && linkMatchesService(byRef.get(), serviceId, clinicId)) {
                return byRef.get();
            }
        }
        return null;
    }

    private boolean linkMatchesService(PublicAffiliateLink link, Long serviceId, Long clinicId) {
        if (!"ACTIVE".equals(link.getStatus())) return false;
        if (link.getServiceId() != null) {
            return link.getServiceId().equals(serviceId);
        }
        // Clinic-level affiliate link attributes bookings on ANY service of that clinic
        return clinicId != null && clinicId.equals(link.getClinicId());
    }

    private String generateUniqueBookingCode() {
        for (int i = 0; i < 10; i++) {
            String code = CryptoUtil.randomBookingCode();
            if (!bookingRepository.existsByBookingCode(code)) {
                return code;
            }
        }
        return "REF-" + (System.currentTimeMillis() % 1_000_000L);
    }

    private BigDecimal readDecimalSetting(String key, BigDecimal fallback) {
        List<String> vals = jdbc.queryForList("SELECT setting_value FROM platform_settings WHERE setting_key = ?", String.class, key);
        if (vals.isEmpty()) return fallback;
        try {
            return new BigDecimal(vals.getFirst().trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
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
