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
import com.refira.dashboard.config.OpenApiConfig;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@SecurityRequirement(name = OpenApiConfig.BEARER_SCHEME)
public class AnalyticsController {

    private static final Set<BookingStatus> COMPLETED = Set.of(BookingStatus.COMPLETED, BookingStatus.FORCE_COMPLETED);
    private static final Set<BookingStatus> PENDING = Set.of(BookingStatus.NEW, BookingStatus.CONTACTED, BookingStatus.CONFIRMED);
    private static final Set<BookingStatus> NO_SHOW_OR_CANCEL = Set.of(BookingStatus.NO_SHOW, BookingStatus.CANCELLED, BookingStatus.EXPIRED);

    public record DailyPoint(LocalDate date, long totalBookings, long completedPatients) {}

    public record DoctorAnalyticsResponse(
            long totalBookings,
            long completedPatients,
            long pendingFollowUps,
            long noShowOrCancelled,
            double attendanceRatePercent,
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

    private final BookingRepository bookingRepository;
    private final ClinicRepository clinicRepository;
    private final AffiliateLinkRepository linkRepository;
    private final UserRepository userRepository;

    public AnalyticsController(BookingRepository bookingRepository,
                               ClinicRepository clinicRepository,
                               AffiliateLinkRepository linkRepository,
                               UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.clinicRepository = clinicRepository;
        this.linkRepository = linkRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/api/v1/doctor/analytics")
    @PreAuthorize("hasAuthority('CLINIC_ANALYTICS')")
    @Tag(name = "03-C5. Doctor — Analytics & Charts")
    @Operation(summary = "Doctor KPIs and daily completed-patients chart (range: week | month | quarter)")
    public ApiResponse<DoctorAnalyticsResponse> doctorAnalytics(@AuthenticationPrincipal AuthenticatedUser doctor,
                                                                @RequestParam(defaultValue = "month") String range) {
        Long clinicId = doctor.requireClinicId();
        Clinic clinic = clinicRepository.findById(clinicId)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found"));

        long total = bookingRepository.countByClinicId(clinicId);
        long completed = bookingRepository.countByClinicIdAndStatusIn(clinicId, COMPLETED);
        long pending = bookingRepository.countByClinicIdAndStatusIn(clinicId, PENDING);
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

        return ApiResponse.ok(new DoctorAnalyticsResponse(
                total, completed, pending, noShow, rate,
                clinic.getCurrentDebt(), clinic.getCreditLimit(), clinic.getPrepaidBalance(), clinic.getStrikesCount(),
                buildDailySeries(recent, days)
        ));
    }

    @GetMapping("/api/v1/blogger/analytics")
    @PreAuthorize("hasAuthority('BLOGGER_ANALYTICS')")
    @Tag(name = "03-E3. Blogger — Analytics")
    @Operation(summary = "Blogger KPIs and daily bookings/completed chart (range: week | month)")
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
    @Tag(name = "03-B9. Admin — Analytics")
    @Operation(summary = "Platform-wide overview counts for Super Admin")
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

    private List<DailyPoint> buildDailySeries(List<Booking> bookings, int days) {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        Map<LocalDate, long[]> counts = new LinkedHashMap<>();
        for (int i = days - 1; i >= 0; i--) {
            counts.put(today.minusDays(i), new long[]{0L, 0L});
        }
        for (Booking b : bookings) {
            LocalDate d = b.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            long[] pair = counts.get(d);
            if (pair != null) {
                pair[0]++;
                if (COMPLETED.contains(b.getStatus())) {
                    pair[1]++;
                }
            }
        }
        return counts.entrySet().stream()
                .map(e -> new DailyPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
    }
}
