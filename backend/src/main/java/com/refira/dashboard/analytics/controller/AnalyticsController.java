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
import com.refira.dashboard.config.CacheConfig;
import com.refira.dashboard.payout.repository.PayoutRequestRepository;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.settlement.entity.ClinicSettlement;
import com.refira.dashboard.settlement.repository.ClinicSettlementRepository;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.repository.WalletRepository;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Supplier;

@RestController
public class AnalyticsController {

    private final CacheManager cacheManager;
    private final JdbcTemplate jdbc;

    @SuppressWarnings("unchecked")
    private <T> T cached(String key, Supplier<T> loader) {
        Cache cache = cacheManager.getCache(CacheConfig.CACHE_ANALYTICS);
        if (cache != null) {
            Cache.ValueWrapper wrapper = cache.get(key);
            if (wrapper != null && wrapper.get() != null) {
                return (T) wrapper.get();
            }
            T val = loader.get();
            cache.put(key, val);
            return val;
        }
        return loader.get();
    }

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
                               WalletRepository walletRepository,
                               CacheManager cacheManager,
                               JdbcTemplate jdbc) {
        this.bookingRepository = bookingRepository;
        this.clinicRepository = clinicRepository;
        this.linkRepository = linkRepository;
        this.userRepository = userRepository;
        this.settlementRepository = settlementRepository;
        this.payoutRepository = payoutRepository;
        this.walletRepository = walletRepository;
        this.cacheManager = cacheManager;
        this.jdbc = jdbc;
    }

    @GetMapping("/api/v1/doctor/analytics")
    @PreAuthorize("hasAuthority('CLINIC_ANALYTICS')")
    public ApiResponse<DoctorAnalyticsResponse> doctorAnalytics(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                @RequestParam(defaultValue = "month") String range) {
        Long clinicId = doctor.requireClinicId();
        return ApiResponse.ok(cached("doc:" + clinicId + ":" + range.toLowerCase(), () -> computeDoctorAnalytics(clinicId, range)));
    }

    private DoctorAnalyticsResponse computeDoctorAnalytics(Long clinicId, String range) {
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

        return new DoctorAnalyticsResponse(
                total, confirmed, completed, pending, noShow, rate,
                grossRevenue, totalCommissions, totalPaidSettlements, netClinicProfit,
                clinic.getCurrentDebt(), clinic.getCreditLimit(), clinic.getPrepaidBalance(), clinic.getStrikesCount(),
                buildDailySeries(recent, days)
        );
    }

    @GetMapping("/api/v1/blogger/analytics")
    @PreAuthorize("hasAuthority('BLOGGER_ANALYTICS')")
    public ApiResponse<BloggerAnalyticsResponse> bloggerAnalytics(@AuthenticationPrincipal AuthenticatedUser blogger,
                                                                  @RequestParam(defaultValue = "month") String range) {
        Long bloggerId = blogger.userId();
        return ApiResponse.ok(cached("blog:" + bloggerId + ":" + range.toLowerCase(), () -> {
            long clicks = linkRepository.findByBloggerUserIdAndStatusNotOrderByCreatedAtDesc(bloggerId, AffiliateLinkStatus.ARCHIVED)
                    .stream().mapToLong(AffiliateLink::getClicksCount).sum();

            List<Booking> all = bookingRepository.findByBloggerUserIdOrderByCreatedAtDesc(bloggerId);
            long total = all.size();
            long completed = all.stream().filter(b -> COMPLETED.contains(b.getStatus())).count();
            BigDecimal earned = all.stream()
                    .filter(b -> COMPLETED.contains(b.getStatus()))
                    .map(Booking::getBloggerCommissionAmount)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            double conv = clicks > 0 ? Math.round((completed * 10000.0) / clicks) / 100.0 : 0.0;

            int days = "week".equalsIgnoreCase(range) ? 7 : 30;
            List<Booking> recent = bookingRepository.findByBloggerUserIdAndCreatedAtAfter(
                    bloggerId, Instant.now().minus(days, ChronoUnit.DAYS)
            );

            return new BloggerAnalyticsResponse(
                    clicks, total, completed, conv, earned, buildDailySeries(recent, days)
            );
        }));
    }

    @GetMapping("/api/v1/admin/analytics/overview")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    @Transactional(readOnly = true)
    public ApiResponse<AdminOverviewResponse> adminOverview() {
        return ApiResponse.ok(cached("admin:overview", () -> {
            Map<String, Object> row = jdbc.queryForMap("""
                    SELECT
                      (SELECT COUNT(*) FROM users WHERE role = 'DOCTOR' AND deleted_at IS NULL) AS total_doctors,
                      (SELECT COUNT(*) FROM users WHERE role = 'BLOGGER' AND deleted_at IS NULL) AS total_bloggers,
                      (SELECT COUNT(*) FROM users WHERE role IN ('DOCTOR', 'BLOGGER') AND status = 'PENDING_APPROVAL' AND deleted_at IS NULL) AS pending_users,
                      (SELECT COUNT(*) FROM clinics WHERE status = 'ACTIVE') AS active_clinics,
                      (SELECT COUNT(*) FROM clinics WHERE status = 'SUSPENDED') AS suspended_clinics,
                      (SELECT COUNT(*) FROM bookings) AS total_bookings
                    """);
            return new AdminOverviewResponse(
                    ((Number) row.get("total_doctors")).longValue(),
                    ((Number) row.get("total_bloggers")).longValue(),
                    ((Number) row.get("pending_users")).longValue(),
                    ((Number) row.get("active_clinics")).longValue(),
                    ((Number) row.get("suspended_clinics")).longValue(),
                    ((Number) row.get("total_bookings")).longValue()
            );
        }));
    }

    @GetMapping("/api/v1/admin/analytics/finance")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    @Transactional(readOnly = true)
    public ApiResponse<AdminFinanceSummaryResponse> adminFinance(
            @RequestParam(defaultValue = "month") String range,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to) {
        String key = "admin:fin:" + range.toLowerCase() + ":" + from + ":" + to;
        return ApiResponse.ok(cached(key, () -> computeAdminFinance(range, from, to)));
    }

    private AdminFinanceSummaryResponse computeAdminFinance(String range, LocalDate from, LocalDate to) {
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

        Timestamp startTs = Timestamp.from(startInstant);
        Timestamp endTs = Timestamp.from(endInstant);
        Timestamp chartStartTs = Timestamp.from(chartStart.atStartOfDay().toInstant(ZoneOffset.UTC));

        // 1. Aggregated completed bookings (SQL SUM/COUNT instead of loading all Booking entities)
        Map<String, Object> bookingTotals = jdbc.queryForMap("""
                SELECT COUNT(*) AS cnt,
                       COALESCE(SUM(price_snapshot), 0) AS gross,
                       COALESCE(SUM(platform_fee_amount), 0) AS profit,
                       COALESCE(SUM(blogger_commission_amount), 0) AS blogger_comm
                FROM bookings
                WHERE status IN ('COMPLETED', 'FORCE_COMPLETED')
                  AND COALESCE(checked_in_at, created_at) >= ?
                  AND COALESCE(checked_in_at, created_at) < ?
                """, startTs, endTs);

        long completedCount = ((Number) bookingTotals.get("cnt")).longValue();
        BigDecimal grossVolume = toBigDecimal(bookingTotals.get("gross"));
        BigDecimal platformProfit = toBigDecimal(bookingTotals.get("profit"));
        BigDecimal bloggerCommissions = toBigDecimal(bookingTotals.get("blogger_comm"));

        jdbc.query("""
                SELECT CAST(COALESCE(checked_in_at, created_at) AS DATE) AS d,
                       COALESCE(SUM(platform_fee_amount), 0) AS profit
                FROM bookings
                WHERE status IN ('COMPLETED', 'FORCE_COMPLETED')
                  AND COALESCE(checked_in_at, created_at) >= ?
                  AND COALESCE(checked_in_at, created_at) < ?
                GROUP BY CAST(COALESCE(checked_in_at, created_at) AS DATE)
                """, rs -> {
            java.sql.Date dt = rs.getDate("d");
            if (dt != null) {
                BigDecimal[] arr = daily.get(dt.toLocalDate());
                if (arr != null) arr[2] = arr[2].add(rs.getBigDecimal("profit"));
            }
        }, chartStartTs, endTs);

        // 2. Aggregated approved clinic settlements (Money In)
        BigDecimal moneyIn = toBigDecimal(jdbc.queryForObject("""
                SELECT COALESCE(SUM(amount), 0)
                FROM clinic_settlements
                WHERE status = 'APPROVED'
                  AND COALESCE(reviewed_at, created_at) >= ?
                  AND COALESCE(reviewed_at, created_at) < ?
                """, BigDecimal.class, startTs, endTs));

        jdbc.query("""
                SELECT CAST(COALESCE(reviewed_at, created_at) AS DATE) AS d,
                       COALESCE(SUM(amount), 0) AS amt
                FROM clinic_settlements
                WHERE status = 'APPROVED'
                  AND COALESCE(reviewed_at, created_at) >= ?
                  AND COALESCE(reviewed_at, created_at) < ?
                GROUP BY CAST(COALESCE(reviewed_at, created_at) AS DATE)
                """, rs -> {
            java.sql.Date dt = rs.getDate("d");
            if (dt != null) {
                BigDecimal[] arr = daily.get(dt.toLocalDate());
                if (arr != null) arr[0] = arr[0].add(rs.getBigDecimal("amt"));
            }
        }, chartStartTs, endTs);

        // 3. Aggregated approved blogger payouts (Money Out)
        BigDecimal moneyOut = toBigDecimal(jdbc.queryForObject("""
                SELECT COALESCE(SUM(amount), 0)
                FROM payout_requests
                WHERE status = 'APPROVED'
                  AND COALESCE(reviewed_at, created_at) >= ?
                  AND COALESCE(reviewed_at, created_at) < ?
                """, BigDecimal.class, startTs, endTs));

        jdbc.query("""
                SELECT CAST(COALESCE(reviewed_at, created_at) AS DATE) AS d,
                       COALESCE(SUM(amount), 0) AS amt
                FROM payout_requests
                WHERE status = 'APPROVED'
                  AND COALESCE(reviewed_at, created_at) >= ?
                  AND COALESCE(reviewed_at, created_at) < ?
                GROUP BY CAST(COALESCE(reviewed_at, created_at) AS DATE)
                """, rs -> {
            java.sql.Date dt = rs.getDate("d");
            if (dt != null) {
                BigDecimal[] arr = daily.get(dt.toLocalDate());
                if (arr != null) arr[1] = arr[1].add(rs.getBigDecimal("amt"));
            }
        }, chartStartTs, endTs);

        // 4. Receivables & Payables in 1 lightweight SQL query
        Map<String, Object> balances = jdbc.queryForMap("""
                SELECT
                  (SELECT COALESCE(SUM(current_debt), 0) FROM clinics) AS receivables,
                  (SELECT COALESCE(SUM(pending_balance + available_balance + locked_balance), 0) FROM wallets) AS payables
                """);
        BigDecimal receivables = toBigDecimal(balances.get("receivables"));
        BigDecimal payables = toBigDecimal(balances.get("payables"));

        List<FinanceDailyPoint> chart = daily.entrySet().stream()
                .map(e -> new FinanceDailyPoint(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
                .toList();

        return new AdminFinanceSummaryResponse(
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
        );
    }

    private static BigDecimal toBigDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        return new BigDecimal(val.toString());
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
