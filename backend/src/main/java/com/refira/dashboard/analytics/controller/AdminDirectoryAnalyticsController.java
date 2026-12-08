package com.refira.dashboard.analytics.controller;

import com.refira.dashboard.common.response.ApiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Paginated performance directories for Doctors/Clinics and Bloggers/Creators
 * shown on the Admin Overview dashboard (interactions/clicks, bookings, completed visits, revenue/income).
 */
@RestController
@RequestMapping("/api/v1/admin/analytics")
public class AdminDirectoryAnalyticsController {

    public record DoctorPerformanceRow(
            Long userId,
            Long clinicId,
            String doctorName,
            String email,
            String whatsappPhone,
            String clinicName,
            String specialty,
            String city,
            String address,
            String locationUrl,
            String imageUrl,
            String licenseNumber,
            String verificationDocUrl,
            boolean multiDoctor,
            String clinicDoctorsJson,
            String inviteCode,
            String clinicStatus,
            String userStatus,
            String createdAt,
            long activeOffersCount,
            long totalBookings,
            long completedVisits,
            BigDecimal grossRevenue,
            BigDecimal platformFeesGenerated,
            BigDecimal totalSettled,
            BigDecimal currentDebt,
            BigDecimal creditLimit,
            int strikesCount
    ) {}

    public record BloggerPerformanceRow(
            Long userId,
            String fullName,
            String email,
            String whatsappPhone,
            String userStatus,
            int totalFollowers,
            String socialAccounts,
            String expectedMonthlyBookings,
            String contentBio,
            String inviteCode,
            String createdAt,
            long activeLinksCount,
            long totalClicks,
            long totalBookings,
            long completedVisits,
            BigDecimal totalEarned,
            BigDecimal availableBalance,
            BigDecimal pendingBalance,
            BigDecimal lockedBalance,
            BigDecimal totalWithdrawn
    ) {}

    private final JdbcTemplate jdbc;

    public AdminDirectoryAnalyticsController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping("/doctors")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    @Transactional(readOnly = true)
    public ApiResponse<Page<DoctorPerformanceRow>> listDoctorsPerformance(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String q
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        int offset = safePage * safeSize;

        boolean hasSearch = q != null && !q.isBlank();
        String like = hasSearch ? "%" + q.trim().toLowerCase() + "%" : null;

        String whereClause = " WHERE u.role = 'DOCTOR' " + (hasSearch
                ? " AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(c.name, '')) LIKE ? OR LOWER(COALESCE(c.city, '')) LIKE ?) "
                : "");

        Long totalObj = hasSearch
                ? jdbc.queryForObject(
                        "SELECT COUNT(*) FROM users u LEFT JOIN clinics c ON c.owner_user_id = u.id" + whereClause,
                        Long.class, like, like, like, like)
                : jdbc.queryForObject(
                        "SELECT COUNT(*) FROM users u LEFT JOIN clinics c ON c.owner_user_id = u.id" + whereClause,
                        Long.class);
        long total = totalObj != null ? totalObj : 0L;

        String sql = """
                SELECT u.id AS user_id,
                       c.id AS clinic_id,
                       u.full_name AS doctor_name,
                       u.email AS email,
                       u.whatsapp_phone AS whatsapp_phone,
                       c.name AS clinic_name,
                       c.specialty AS specialty,
                       c.city AS city,
                       c.address AS address,
                       c.location_url AS location_url,
                       c.image_url AS image_url,
                       c.license_number AS license_number,
                       c.verification_doc_url AS verification_doc_url,
                       COALESCE(c.is_multi_doctor, 0) AS is_multi_doctor,
                       c.clinic_doctors_json AS clinic_doctors_json,
                       u.invite_code AS invite_code,
                       c.status AS clinic_status,
                       u.status AS user_status,
                       u.created_at AS created_at,
                       COALESCE(s.active_offers, 0) AS active_offers_count,
                       COALESCE(b.total_bookings, 0) AS total_bookings,
                       COALESCE(b.completed_visits, 0) AS completed_visits,
                       COALESCE(b.gross_revenue, 0) AS gross_revenue,
                       COALESCE(b.platform_fees, 0) AS platform_fees,
                       COALESCE(st.total_settled, 0) AS total_settled,
                       COALESCE(c.current_debt, 0) AS current_debt,
                       COALESCE(c.credit_limit, 0) AS credit_limit,
                       COALESCE(c.strikes_count, 0) AS strikes_count
                FROM users u
                LEFT JOIN clinics c ON c.owner_user_id = u.id
                LEFT JOIN (
                    SELECT clinic_id, COUNT(*) AS active_offers
                    FROM services
                    WHERE status = 'ACTIVE' AND approval_status = 'APPROVED'
                    GROUP BY clinic_id
                ) s ON s.clinic_id = c.id
                LEFT JOIN (
                    SELECT clinic_id,
                           COUNT(*) AS total_bookings,
                           SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN 1 ELSE 0 END) AS completed_visits,
                           SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN price_snapshot ELSE 0 END) AS gross_revenue,
                           SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN platform_fee_amount ELSE 0 END) AS platform_fees
                    FROM bookings
                    GROUP BY clinic_id
                ) b ON b.clinic_id = c.id
                LEFT JOIN (
                    SELECT clinic_id, SUM(amount) AS total_settled
                    FROM clinic_settlements
                    WHERE status = 'APPROVED'
                    GROUP BY clinic_id
                ) st ON st.clinic_id = c.id
                """ + whereClause + """
                ORDER BY COALESCE(b.gross_revenue, 0) DESC, u.created_at DESC
                LIMIT ? OFFSET ?
                """;

        List<Object> params = new ArrayList<>();
        if (hasSearch) {
            params.add(like);
            params.add(like);
            params.add(like);
            params.add(like);
        }
        params.add(safeSize);
        params.add(offset);

        List<Map<String, Object>> rows = jdbc.queryForList(sql, params.toArray());
        List<DoctorPerformanceRow> content = rows.stream().map(r -> new DoctorPerformanceRow(
                toLong(r.get("user_id")),
                r.get("clinic_id") != null ? toLong(r.get("clinic_id")) : null,
                (String) r.get("doctor_name"),
                (String) r.get("email"),
                (String) r.get("whatsapp_phone"),
                (String) r.get("clinic_name"),
                (String) r.get("specialty"),
                (String) r.get("city"),
                (String) r.get("address"),
                (String) r.get("location_url"),
                (String) r.get("image_url"),
                (String) r.get("license_number"),
                (String) r.get("verification_doc_url"),
                toBool(r.get("is_multi_doctor")),
                (String) r.get("clinic_doctors_json"),
                (String) r.get("invite_code"),
                (String) r.get("clinic_status"),
                (String) r.get("user_status"),
                r.get("created_at") != null ? r.get("created_at").toString() : null,
                toLong(r.get("active_offers_count")),
                toLong(r.get("total_bookings")),
                toLong(r.get("completed_visits")),
                toDecimal(r.get("gross_revenue")),
                toDecimal(r.get("platform_fees")),
                toDecimal(r.get("total_settled")),
                toDecimal(r.get("current_debt")),
                toDecimal(r.get("credit_limit")),
                (int) toLong(r.get("strikes_count"))
        )).toList();

        return ApiResponse.ok(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    @GetMapping("/bloggers")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    @Transactional(readOnly = true)
    public ApiResponse<Page<BloggerPerformanceRow>> listBloggersPerformance(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String q
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        int offset = safePage * safeSize;

        boolean hasSearch = q != null && !q.isBlank();
        String like = hasSearch ? "%" + q.trim().toLowerCase() + "%" : null;

        String whereClause = " WHERE u.role = 'BLOGGER' " + (hasSearch
                ? " AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.whatsapp_phone, '')) LIKE ?) "
                : "");

        Long totalObj = hasSearch
                ? jdbc.queryForObject("SELECT COUNT(*) FROM users u" + whereClause, Long.class, like, like, like)
                : jdbc.queryForObject("SELECT COUNT(*) FROM users u" + whereClause, Long.class);
        long total = totalObj != null ? totalObj : 0L;

        String sql = """
                SELECT u.id AS user_id,
                       u.full_name AS full_name,
                       u.email AS email,
                       u.whatsapp_phone AS whatsapp_phone,
                       u.status AS user_status,
                       COALESCE(u.total_followers, 0) AS total_followers,
                       u.social_accounts AS social_accounts,
                       u.expected_monthly_bookings AS expected_monthly_bookings,
                       u.content_bio AS content_bio,
                       u.invite_code AS invite_code,
                       u.created_at AS created_at,
                       COALESCE(l.active_links, 0) AS active_links_count,
                       COALESCE(l.total_clicks, 0) AS total_clicks,
                       COALESCE(b.total_bookings, 0) AS total_bookings,
                       COALESCE(b.completed_visits, 0) AS completed_visits,
                       COALESCE(w.total_earned, 0) AS total_earned,
                       COALESCE(w.available_balance, 0) AS available_balance,
                       COALESCE(w.pending_balance, 0) AS pending_balance,
                       COALESCE(w.locked_balance, 0) AS locked_balance,
                       COALESCE(w.total_withdrawn, 0) AS total_withdrawn
                FROM users u
                LEFT JOIN (
                    SELECT blogger_user_id,
                           COUNT(*) AS active_links,
                           SUM(clicks_count) AS total_clicks
                    FROM affiliate_links
                    GROUP BY blogger_user_id
                ) l ON l.blogger_user_id = u.id
                LEFT JOIN (
                    SELECT blogger_user_id,
                           COUNT(*) AS total_bookings,
                           SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN 1 ELSE 0 END) AS completed_visits
                    FROM bookings
                    GROUP BY blogger_user_id
                ) b ON b.blogger_user_id = u.id
                LEFT JOIN wallets w ON w.user_id = u.id
                """ + whereClause + """
                ORDER BY COALESCE(w.total_earned, 0) DESC, COALESCE(l.total_clicks, 0) DESC, u.created_at DESC
                LIMIT ? OFFSET ?
                """;

        List<Object> params = new ArrayList<>();
        if (hasSearch) {
            params.add(like);
            params.add(like);
            params.add(like);
        }
        params.add(safeSize);
        params.add(offset);

        List<Map<String, Object>> rows = jdbc.queryForList(sql, params.toArray());
        List<BloggerPerformanceRow> content = rows.stream().map(r -> new BloggerPerformanceRow(
                toLong(r.get("user_id")),
                (String) r.get("full_name"),
                (String) r.get("email"),
                (String) r.get("whatsapp_phone"),
                (String) r.get("user_status"),
                (int) toLong(r.get("total_followers")),
                (String) r.get("social_accounts"),
                (String) r.get("expected_monthly_bookings"),
                (String) r.get("content_bio"),
                (String) r.get("invite_code"),
                r.get("created_at") != null ? r.get("created_at").toString() : null,
                toLong(r.get("active_links_count")),
                toLong(r.get("total_clicks")),
                toLong(r.get("total_bookings")),
                toLong(r.get("completed_visits")),
                toDecimal(r.get("total_earned")),
                toDecimal(r.get("available_balance")),
                toDecimal(r.get("pending_balance")),
                toDecimal(r.get("locked_balance")),
                toDecimal(r.get("total_withdrawn"))
        )).toList();

        return ApiResponse.ok(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    private boolean toBool(Object val) {
        if (val == null) return false;
        if (val instanceof Boolean b) return b;
        if (val instanceof Number n) return n.intValue() != 0;
        return Boolean.parseBoolean(val.toString());
    }

    private long toLong(Object val) {
        if (val == null) return 0L;
        if (val instanceof Number n) return n.longValue();
        return Long.parseLong(val.toString());
    }

    private BigDecimal toDecimal(Object val) {
        if (val == null) return BigDecimal.ZERO;
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return new BigDecimal(val.toString());
    }
}
