package com.refira.dashboard.analytics.controller;

import com.refira.dashboard.affiliate.entity.AffiliateLink;
import com.refira.dashboard.affiliate.entity.AffiliateLinkStatus;
import com.refira.dashboard.affiliate.repository.AffiliateLinkRepository;
import com.refira.dashboard.booking.entity.Booking;
import com.refira.dashboard.booking.entity.BookingStatus;
import com.refira.dashboard.booking.repository.BookingRepository;
import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.payout.entity.PayoutRequest;
import com.refira.dashboard.payout.repository.PayoutRequestRepository;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.repository.ClinicSettlementRepository;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
public class AnalyticsController {

    private static final Set<BookingStatus> COMPLETED = Set.of(BookingStatus.COMPLETED, BookingStatus.FORCE_COMPLETED);
    private static final Set<BookingStatus> PENDING = Set.of(BookingStatus.NEW, BookingStatus.CONTACTED, BookingStatus.CONFIRMED);
    private static final Set<BookingStatus> NO_SHOW_OR_CANCEL = Set.of(BookingStatus.NO_SHOW, BookingStatus.CANCELLED, BookingStatus.EXPIRED);

    public record DailyPoint(LocalDate date, long totalBookings, long confirmedAppointments, long completedPatients) {}

    public record DoctorAnalyticsResponse(
            long totalBookings,
            long confirmedAppointments,
            long completedPatients,
            long pendingFollowUps,
            long noShowOrCancelled,
            double attendanceRatePercent,
            BigDecimal grossRevenue,
            BigDecimal totalCommissionsCharged,
            BigDecimal totalPaidSettlements,
            BigDecimal netClinicProfit,
            BigDecimal currentDebt,
            BigDecimal creditLimit,
            BigDecimal prepaidBalance,
            int strikesCount,
            List<DailyPoint> chart
    ) {}

    public record BloggerAnalyticsResponse(
            long totalClicks,
            long totalBookings,
            long completedVisits,
            double conversionRatePercent,
            BigDecimal totalEarned,
            List<DailyPoint> chart
    ) {}

    public record AdminOverviewResponse(
            long totalDoctors,
            long totalBloggers,
            long pendingUsers,
            long activeClinics,
            long suspendedClinics,
            long totalBookings
    ) {}

    public record FinanceDailyPoint(
            LocalDate date,
            BigDecimal moneyIn,
            BigDecimal moneyOut,
            BigDecimal platformProfit
    ) {}

    public record AdminFinanceSummaryResponse(
            long completedBookingsCount,
            BigDecimal grossBookingsVolume,
            BigDecimal platformProfit,
            BigDecimal bloggerCommissionsTotal,
            BigDecimal moneyInFromClinics,
            BigDecimal moneyOutToBloggers,
            BigDecimal netCashflow,
            BigDecimal pendingClinicReceivables,
            BigDecimal pendingBloggerPayables,
            List<FinanceDailyPoint> chart
    ) {}

    private final BookingRepository bookingRepository;
    private final ClinicRepository clinicRepository;
    private final AffiliateLinkRepository linkRepository;
    private final UserRepository userRepository;
    private final ClinicSettlementRepository settlementRepository;
    private final PayoutRequestRepository payoutRepository;
    private final WalletRepository walletRepository;

    public AnalyticsController(BookingRepository bookingRepository,
                               ClinicRepository clinicRepository,
                               AffiliateLinkRepository linkRepository,
                               UserRepository userRepository,
                               ClinicSettlementRepository settlementRepository,
                               PayoutRequestRepository payoutRepository,
                               WalletRepository walletRepository) {
        this.bookingRepository = bookingRepository;
        this.clinicRepository = clinicRepository;
        this.linkRepository = linkRepository;
        this.userRepository = userRepository;
        this.settlementRepository = settlementRepository;
        this.payoutRepository = payoutRepository;
        this.walletRepository = walletRepository;
    }

    @GetMapping("/api/v1/doctor/analytics")
    @PreAuthorize("hasAuthority('CLINIC_ANALYTICS')")
    public ApiResponse<DoctorAnalyticsResponse> doctorAnalytics(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                @RequestParam(defaultValue = "month") String range) {
        Long clinicId = doctor.requireClinicId();
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        long total = bookingRepository.countByClinicId(clinicId);
        long confirmed = bookingRepository.countByClinicIdAndStatusIn(clinicId, Set.of(BookingStatus.CONFIRMED));
        long completed = bookingRepository.countByClinicIdAndStatusIn(clinicId, COMPLETED);
        long pending = bookingRepository.countByClinicIdAndStatusIn(clinicId, Set.of(BookingStatus.NEW, BookingStatus.CONTACTED));
        long noShow = bookingRepository.countByClinicIdAndStatusIn(clinicId, NO_SHOW_OR_CANCEL);
        double rate = total > 0 ? Math.round((completed * 10000.0) / total) / 100.0 : 0.0;

        int days = switch (range.toLowerCase()) {
            case "week" -> 7;
            case "quarter" -> 90;
            default -> 30;
        };
        Instant after = Instant.now().minus(days, ChronoUnit.DAYS);
        List<Booking> recent = bookingRepository.findByClinicIdAndStatusInAndCreatedAtAfter(
                clinicId, EnumSet.allOf(BookingStatus.class), after
        );

        BigDecimal grossRevenue = BigDecimal.ZERO;
        BigDecimal totalCommissions = BigDecimal.ZERO;
        for (Booking b : recent) {
            if (COMPLETED.contains(b.getStatus())) {
                grossRevenue = grossRevenue.add(b.getPriceSnapshot());
                totalCommissions = totalCommissions.add(b.totalClinicCharge());
            }
        }
        BigDecimal totalPaidSettlements = settlementRepository.findByClinicIdOrderByCreatedAtDesc(clinicId).stream()
                .filter(s -> "APPROVED".equals(s.getStatus()))
                .filter(s -> {
                    Instant ts = s.getReviewedAt() != null ? s.getReviewedAt() : s.getCreatedAt();
                    return ts != null && !ts.isBefore(after);
                })
                .map(ClinicSettlement::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal netClinicProfit = grossRevenue.subtract(totalCommissions);

        return ApiResponse.ok(new DoctorAnalyticsResponse(
                total, confirmed, completed, pending, noShow, rate,
                grossRevenue, totalCommissions, totalPaidSettlements, netClinicProfit,
                clinic.getCurrentDebt(), clinic.getCreditLimit(), clinic.getPrepaidBalance(), clinic.getStrikesCount(),
                buildDailySeries(recent, days)
        ));
    }

    @GetMapping("/api/v1/blogger/analytics")
    @PreAuthorize("hasAuthority('BLOGGER_ANALYTICS')")
    public ApiResponse<BloggerAnalyticsResponse> bloggerAnalytics(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                  @RequestParam(defaultValue = "month") String range) {
        long clicks = linkRepository.findByBloggerUserIdAndStatusNotOrderByCreatedAtDesc(blogger.userId(), AffiliateLinkStatus.ARCHIVED)
                .stream().mapToLong(AffiliateLink::getClicksCount).sum();

        List<Booking> all = bookingRepository.findByBloggerUserIdOrderByCreatedAtDesc(blogger.userId());
        long total = all.size();
        long completed = all.stream().filter(b -> COMPLETED.contains(b.getStatus())).count();
        BigDecimal earned = all.stream()
                .filter(b -> COMPLETED.contains(b.getStatus()))
                .map(Booking::getBloggerCommissionAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        double conv = clicks > 0 ? Math.round((completed * 10000.0) / clicks) / 100.0 : 0.0;

        int days = "week".equalsIgnoreCase(range) ? 7 : 30;
        List<Booking> recent = bookingRepository.findByBloggerUserIdAndCreatedAtAfter(
                blogger.userId(), Instant.now().minus(days, ChronoUnit.DAYS)
        );

        return ApiResponse.ok(new BloggerAnalyticsResponse(
                clicks, total, completed, conv, earned, buildDailySeries(recent, days)
        ));
    }

    @GetMapping("/api/v1/admin/analytics/overview")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    public ApiResponse<AdminOverviewResponse> adminOverview() {
        return ApiResponse.ok(new AdminOverviewResponse(
                userRepository.countByRole(Role.DOCTOR),
                userRepository.countByRole(Role.BLOGGER),
                userRepository.countByRoleAndStatus(Role.DOCTOR, UserStatus.PENDING_APPROVAL)
                        + userRepository.countByRoleAndStatus(Role.BLOGGER, UserStatus.PENDING_APPROVAL),
                clinicRepository.countByStatus(ClinicStatus.ACTIVE),
                clinicRepository.countByStatus(ClinicStatus.SUSPENDED),
                bookingRepository.count()
        ));
    }

    @GetMapping("/api/v1/admin/analytics/finance")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    public ApiResponse<AdminFinanceSummaryResponse> adminFinance(
            @RequestParam(defaultValue = "month") String range,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate startDate;
        LocalDate endDate = (to != null) ? to : today;

        if (from != null) {
            startDate = from;
        } else {
            startDate = switch (range.toLowerCase()) {
                case "today" -> today;
                case "week" -> today.minusDays(6);
                case "quarter" -> today.minusDays(89);
                case "all" -> today.minusDays(364);
                default -> today.minusDays(29);
            };
        }
        if (startDate.isAfter(endDate)) {
            startDate = endDate;
        }

        Instant startInstant = startDate.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant endInstant = endDate.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);

        // Prepare daily map (capped to 90 days for clean chart rendering)
        LocalDate chartStart = startDate.isBefore(endDate.minusDays(89)) ? endDate.minusDays(89) : startDate;
        Map<LocalDate, BigDecimal[]> daily = new LinkedHashMap<>();
        for (LocalDate d = chartStart; !d.isAfter(endDate); d = d.plusDays(1)) {
            daily.put(d, new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO});
        }

        long completedCount = 0;
        BigDecimal grossVolume = BigDecimal.ZERO;
        BigDecimal platformProfit = BigDecimal.ZERO;
        BigDecimal bloggerCommissions = BigDecimal.ZERO;

        for (Booking b : bookingRepository.findAll()) {
            if (!COMPLETED.contains(b.getStatus())) continue;
            Instant ts = b.getCheckedInAt() != null ? b.getCheckedInAt() : b.getCreatedAt();
            if (ts == null || ts.isBefore(startInstant) || !ts.isBefore(endInstant)) continue;
            completedCount++;
            grossVolume = grossVolume.add(b.getPriceSnapshot());
            platformProfit = platformProfit.add(b.getPlatformFeeAmount());
            bloggerCommissions = bloggerCommissions.add(b.getBloggerCommissionAmount());

            LocalDate d = ts.atZone(ZoneOffset.UTC).toLocalDate();
            BigDecimal[] arr = daily.get(d);
            if (arr != null) {
                arr[2] = arr[2].add(b.getPlatformFeeAmount());
            }
        }

        BigDecimal moneyIn = BigDecimal.ZERO;
        for (ClinicSettlement s : settlementRepository.findAll()) {
            if (!"APPROVED".equals(s.getStatus())) continue;
            Instant ts = s.getReviewedAt() != null ? s.getReviewedAt() : s.getCreatedAt();
            if (ts == null || ts.isBefore(startInstant) || !ts.isBefore(endInstant)) continue;
            moneyIn = moneyIn.add(s.getAmount());

            LocalDate d = ts.atZone(ZoneOffset.UTC).toLocalDate();
            BigDecimal[] arr = daily.get(d);
            if (arr != null) {
                arr[0] = arr[0].add(s.getAmount());
            }
        }

        BigDecimal moneyOut = BigDecimal.ZERO;
        for (PayoutRequest p : payoutRepository.findAll()) {
            if (!"APPROVED".equals(p.getStatus())) continue;
            Instant ts = p.getReviewedAt() != null ? p.getReviewedAt() : p.getCreatedAt();
            if (ts == null || ts.isBefore(startInstant) || !ts.isBefore(endInstant)) continue;
            moneyOut = moneyOut.add(p.getAmount());

            LocalDate d = ts.atZone(ZoneOffset.UTC).toLocalDate();
            BigDecimal[] arr = daily.get(d);
            if (arr != null) {
                arr[1] = arr[1].add(p.getAmount());
            }
        }

        BigDecimal receivables = clinicRepository.findAll().stream()
                .map(Clinic::getCurrentDebt)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal payables = walletRepository.findAll().stream()
                .map(w -> w.getPendingBalance().add(w.getAvailableBalance()).add(w.getLockedBalance()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<FinanceDailyPoint> chart = daily.entrySet().stream()
                .map(e -> new FinanceDailyPoint(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .toList();

        return ApiResponse.ok(new AdminFinanceSummaryResponse(
                completedCount,
                grossVolume,
                platformProfit,
                bloggerCommissions,
                moneyIn,
                moneyOut,
                moneyIn.subtract(moneyOut),
                receivables,
                payables,
                chart
        ));
    }

    private List<DailyPoint> buildDailySeries(List<Booking> bookings, int days) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<LocalDate, long[]> counts = new LinkedHashMap<>();
        for (int i = days - 1; i >= 0; i--) {
            counts.put(today.minusDays(i), new long[]{0L, 0L, 0L});
        }
        for (Booking b : bookings) {
            LocalDate d = b.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            long[] triple = counts.get(d);
            if (triple != null) {
                triple[0]++;
                if (b.getStatus() == BookingStatus.CONFIRMED) {
                    triple[1]++;
                }
                if (COMPLETED.contains(b.getStatus())) {
                    triple[2]++;
                }
            }
        }
        return counts.entrySet().stream()
                .map(e -> new DailyPoint(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .toList();
    }
}
