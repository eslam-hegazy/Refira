package com.refira.dashboard.affiliate.service;

import com.refira.dashboard.affiliate.entity.AffiliateLink;
import com.refira.dashboard.affiliate.entity.AffiliateLinkStatus;
import com.refira.dashboard.affiliate.repository.AffiliateLinkRepository;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.config.CacheConfig;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.service.entity.ClinicService;
import com.refira.dashboard.service.entity.ServiceApprovalStatus;
import com.refira.dashboard.service.entity.ServiceStatus;
import com.refira.dashboard.service.repository.ClinicServiceRepository;
import com.refira.dashboard.user.service.BloggerTierService;
import jakarta.validation.constraints.NotNull;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AffiliateLinkService {

    private static final Set<BookingStatus> COMPLETED_STATUSES = Set.of(BookingStatus.COMPLETED, BookingStatus.FORCE_COMPLETED);
    private static final Set<BookingStatus> PENDING_STATUSES = Set.of(BookingStatus.NEW, BookingStatus.CONTACTED, BookingStatus.CONFIRMED);

    public record GenerateLinkRequest(@NotNull Long serviceId) {}
    public record GenerateClinicLinkRequest(@NotNull Long clinicId) {}

    public record MarketplaceOfferView(
            Long serviceId,
            Long clinicId,
            String clinicName,
            String clinicImageUrl,
            String city,
            String title,
            String description,
            String specialty,
            BigDecimal originalPrice,
            BigDecimal offerPrice,
            BigDecimal bloggerCommissionPercent,
            BigDecimal estimatedBloggerProfit,
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/affiliate/service/AffiliateLinkService.java
            Integer waitingTimeMinutes,
            String availableSlots,
            String performingDoctors
    ) {}

    public record BloggerClinicProfileView(
            Long id,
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
            List<MarketplaceOfferView> services
=======
            boolean featured
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/affiliate/service/AffiliateLinkService.java
    ) {}

    public record AffiliateLinkSummary(
            Long id,
            Long serviceId,
            Long clinicId,
            String linkType,
            String serviceTitle,
            String clinicName,
            String refCode,
            String promoCode,
            String shareUrl,
            AffiliateLinkStatus status,
            long clicksCount,
            long totalBookings,
            long pendingBookings,
            long completedBookings,
            double conversionRatePercent,
            BigDecimal totalCommissionEarned,
            Instant createdAt
    ) {}

    /** Non-PII booking row shown to the blogger (never exposes patient name or phone). */
    public record BloggerBookingItem(
            String bookingCode,
            BookingStatus status,
            LocalDate preferredDate,
            BigDecimal commissionAmount,
            boolean settledWithClinic,
            Instant createdAt,
            Instant checkedInAt
    ) {}

    public record AffiliateLinkDetails(
            AffiliateLinkSummary summary,
            List<BloggerBookingItem> bookings
    ) {}

    private final AffiliateLinkRepository linkRepository;
    private final ClinicServiceRepository serviceRepository;
    private final ClinicRepository clinicRepository;
    private final BookingRepository bookingRepository;
    private final AppProperties props;
    private final BloggerTierService bloggerTierService;

    public AffiliateLinkService(AffiliateLinkRepository linkRepository,
                                ClinicServiceRepository serviceRepository,
                                ClinicRepository clinicRepository,
                                BookingRepository bookingRepository,
                                AppProperties props,
                                BloggerTierService bloggerTierService) {
        this.linkRepository = linkRepository;
        this.serviceRepository = serviceRepository;
        this.clinicRepository = clinicRepository;
        this.bookingRepository = bookingRepository;
        this.props = props;
        this.bloggerTierService = bloggerTierService;
    }

    @Transactional(readOnly = true)
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/affiliate/service/AffiliateLinkService.java
    public Page<MarketplaceOfferView> listMarketplace(AuthenticatedUser blogger, Pageable pageable) {
        int tier = blogger != null ? bloggerTierService.getUserTier(blogger.userId()) : 1;
        Page<ClinicService> page = serviceRepository.findMarketplaceOffers(pageable);
        // Batch-fetch clinics in a single IN query (eliminates N+1 queries)
        Set<Long> clinicIds = page.getContent().stream().map(ClinicService::getClinicId).collect(Collectors.toSet());
        Map<Long, Clinic> clinics = clinicIds.isEmpty()
                ? Collections.emptyMap()
                : clinicRepository.findAllById(clinicIds).stream()
                        .collect(Collectors.toMap(Clinic::getId, Function.identity()));
        return page.map(s -> {
            Clinic c = clinics.get(s.getClinicId());
            if (c == null) throw new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found");
            return toMarketplaceOffer(s, c, tier);
=======
    public Page<MarketplaceOfferView> listMarketplace(Pageable pageable) {
        return serviceRepository.findMarketplaceOffers(pageable).map(s -> {
            Clinic c = clinicRepository.findById(s.getClinicId()).orElseThrow();
            BigDecimal profit = s.getOfferPrice()
                    .multiply(s.getBloggerCommissionPercent())
                    .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
            return new MarketplaceOfferView(
                    s.getId(), c.getId(), c.getName(), c.getCity(),
                    s.getTitle(), s.getDescription(), s.getSpecialty(),
                    s.getOriginalPrice(), s.getOfferPrice(),
                    s.getBloggerCommissionPercent(), profit, s.isFeatured()
            );
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/affiliate/service/AffiliateLinkService.java
        });
    }

    @Transactional(readOnly = true)
    public BloggerClinicProfileView getClinicProfile(AuthenticatedUser blogger, Long clinicId) {
        int tier = blogger != null ? bloggerTierService.getUserTier(blogger.userId()) : 1;
        Clinic c = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        List<MarketplaceOfferView> offers = serviceRepository.findByClinicIdAndStatusNot(clinicId, ServiceStatus.ARCHIVED)
                .stream()
                .filter(s -> s.getApprovalStatus() == ServiceApprovalStatus.APPROVED && s.getStatus() == ServiceStatus.ACTIVE)
                .map(s -> toMarketplaceOffer(s, c, tier))
                .toList();
        return new BloggerClinicProfileView(
                c.getId(), c.getName(), c.getSpecialty(), c.getCity(),
                c.getAddress(), c.getLocationUrl(), c.getImageUrl(),
                c.getPhone(), c.getAdditionalPhones(), c.getLicenseNumber(),
                c.getVerifiedAt() != null, offers
        );
    }

    private MarketplaceOfferView toMarketplaceOffer(ClinicService s, Clinic c, int bloggerTier) {
        BigDecimal effectivePct = bloggerTierService.effectiveCommissionPercent(s.getBloggerCommissionPercent(), bloggerTier);
        BigDecimal profit = s.getOfferPrice()
                .multiply(effectivePct)
                .divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
        return new MarketplaceOfferView(
                s.getId(), c.getId(), c.getName(), c.getImageUrl(), c.getCity(),
                s.getTitle(), s.getDescription(), s.getSpecialty(),
                s.getOriginalPrice(), s.getOfferPrice(),
                effectivePct, profit,
                s.getWaitingTimeMinutes(), s.getAvailableSlots(), s.getPerformingDoctors()
        );
    }

    @Transactional
    public AffiliateLinkSummary generateForService(AuthenticatedUser blogger, Long serviceId) {
        ClinicService s = serviceRepository.findById(serviceId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Service not found"));
        if (s.getApprovalStatus() != ServiceApprovalStatus.APPROVED || s.getStatus() != ServiceStatus.ACTIVE) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "This service is not currently available for referral links");
        }
        Clinic c = clinicRepository.findById(s.getClinicId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!c.isEligibleForBookings()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Clinic is not currently accepting bookings");
        }

        // Idempotent: 1 active link per (blogger, service)
        AffiliateLink link = linkRepository.findByBloggerUserIdAndServiceId(blogger.userId(), serviceId)
                .orElseGet(() -> {
                    AffiliateLink created = new AffiliateLink();
                    created.setBloggerUserId(blogger.userId());
                    created.setServiceId(serviceId);
                    created.setClinicId(c.getId());
                    created.setLinkType("SERVICE");
                    created.setRefCode(CryptoUtil.randomCode("rf", 8).toLowerCase());
                    created.setPromoCode(CryptoUtil.randomCode("REF", 5));
                    created.setStatus(AffiliateLinkStatus.ACTIVE);
                    return linkRepository.save(created);
                });

        return buildSummary(link, s, c);
    }

    @Transactional
    public AffiliateLinkSummary generateForClinic(AuthenticatedUser blogger, Long clinicId) {
        Clinic c = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));
        if (!c.isEligibleForBookings()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Clinic is not currently accepting bookings");
        }

        // Idempotent: 1 permanent clinic-level link per (blogger, clinic)
        AffiliateLink link = linkRepository.findFirstByBloggerUserIdAndClinicIdAndLinkType(blogger.userId(), clinicId, "CLINIC")
                .orElseGet(() -> {
                    AffiliateLink created = new AffiliateLink();
                    created.setBloggerUserId(blogger.userId());
                    created.setServiceId(null);
                    created.setClinicId(c.getId());
                    created.setLinkType("CLINIC");
                    created.setRefCode(CryptoUtil.randomCode("rc", 8).toLowerCase());
                    created.setPromoCode(CryptoUtil.randomCode("CLN", 5));
                    created.setStatus(AffiliateLinkStatus.ACTIVE);
                    return linkRepository.save(created);
                });

        return buildSummary(link, null, c);
    }

    @Transactional(readOnly = true)
    public List<AffiliateLinkSummary> listMyLinks(AuthenticatedUser blogger) {
        List<AffiliateLink> links = linkRepository.findByBloggerUserIdAndStatusNotOrderByCreatedAtDesc(blogger.userId(), AffiliateLinkStatus.ARCHIVED);
        if (links.isEmpty()) return List.of();
        Set<Long> serviceIds = links.stream().map(AffiliateLink::getServiceId).filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        Set<Long> clinicIds = links.stream().map(AffiliateLink::getClinicId).collect(Collectors.toSet());
        Map<Long, ClinicService> services = serviceIds.isEmpty()
                ? Collections.emptyMap()
                : serviceRepository.findAllById(serviceIds).stream()
                        .collect(Collectors.toMap(ClinicService::getId, Function.identity()));
        Map<Long, Clinic> clinics = clinicRepository.findAllById(clinicIds).stream()
                .collect(Collectors.toMap(Clinic::getId, Function.identity()));
        return links.stream()
                .filter(link -> clinics.containsKey(link.getClinicId()) && (link.getServiceId() == null || services.containsKey(link.getServiceId())))
                .map(link -> buildSummary(link, link.getServiceId() != null ? services.get(link.getServiceId()) : null, clinics.get(link.getClinicId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public AffiliateLinkDetails getLinkDetails(AuthenticatedUser blogger, Long linkId) {
        AffiliateLink link = linkRepository.findByIdAndBloggerUserId(linkId, blogger.userId())
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Referral link not found"));
        ClinicService s = link.getServiceId() != null ? serviceRepository.findById(link.getServiceId()).orElse(null) : null;
        Clinic c = clinicRepository.findById(link.getClinicId()).orElseThrow();

        List<Booking> bookings = bookingRepository.findByAffiliateLinkIdOrderByCreatedAtDesc(link.getId());
        List<BloggerBookingItem> items = bookings.stream()
                .map(b -> new BloggerBookingItem(
                        b.getBookingCode(), b.getStatus(), b.getPreferredDate(),
                        b.getBloggerCommissionAmount(), b.isSettledWithClinic(),
                        b.getCreatedAt(), b.getCheckedInAt()
                ))
                .toList();

        return new AffiliateLinkDetails(buildSummary(link, s, c), items);
    }

    private AffiliateLinkSummary buildSummary(AffiliateLink link, ClinicService s, Clinic c) {
        long total = bookingRepository.countByAffiliateLinkId(link.getId());
        long completed = bookingRepository.countByAffiliateLinkIdAndStatusIn(link.getId(), COMPLETED_STATUSES);
        long pending = bookingRepository.countByAffiliateLinkIdAndStatusIn(link.getId(), PENDING_STATUSES);

        BigDecimal earned = bookingRepository.findByAffiliateLinkIdOrderByCreatedAtDesc(link.getId()).stream()
                .filter(b -> COMPLETED_STATUSES.contains(b.getStatus()))
                .map(Booking::getBloggerCommissionAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double convRate = link.getClicksCount() > 0
                ? Math.round((completed * 10000.0) / link.getClicksCount()) / 100.0
                : 0.0;

        String base = props.websiteBaseUrl() != null ? props.websiteBaseUrl().replaceAll("/$", "") : "";
        String shareUrl = base + "/r/" + link.getRefCode();

        String linkType = link.getLinkType() != null ? link.getLinkType() : (s == null ? "CLINIC" : "SERVICE");
        String title = s != null ? s.getTitle() : "كل خدمات العيادة (" + c.getName() + ")";

        return new AffiliateLinkSummary(
                link.getId(), s != null ? s.getId() : null, c.getId(), linkType, title, c.getName(),
                link.getRefCode(), link.getPromoCode(), shareUrl,
                link.getStatus(), link.getClicksCount(),
                total, pending, completed, convRate, earned, link.getCreatedAt()
        );
    }
}
