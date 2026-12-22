package com.refira.dashboard.analytics.controller;

import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.config.CacheConfig;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.*;

/**
 * Optimized paginated performance directories for Doctors/Clinics and Bloggers/Creators.
 * Uses two-phase pagination: fetches only the current page's IDs first (LIMIT/OFFSET),
 * then runs indexed IN(...) aggregate queries strictly on those <= 50 IDs instead of full-table GROUP BYs.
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
            String ownerIdCardUrl,
            String idCardFrontUrl,
            String idCardBackUrl,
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
            int commissionTier,
            int totalFollowers,
            String socialAccounts,
            String expectedMonthlyBookings,
            String contentBio,
            String inviteCode,
            String idCardFrontUrl,
            String idCardBackUrl,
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

    @GetMapping("/doctors/by-clinic/{clinicId}")
    @PreAuthorize("hasAnyAuthority('ADMIN_ANALYTICS', 'ADMIN_CLINICS')")
    @Transactional(readOnly = true)
    public ApiResponse<DoctorPerformanceRow> getDoctorPerformanceByClinic(@PathVariable Long clinicId) {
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
                       c.owner_id_card_url AS owner_id_card_url,
                       u.id_card_front_url AS id_card_front_url,
                       u.id_card_back_url AS id_card_back_url,
                       COALESCE(c.is_multi_doctor, FALSE) AS is_multi_doctor,
                       c.clinic_doctors_json AS clinic_doctors_json,
                       u.invite_code AS invite_code,
                       c.status AS clinic_status,
                       u.status AS user_status,
                       u.created_at AS created_at,
                       COALESCE(c.current_debt, 0) AS current_debt,
                       COALESCE(c.credit_limit, 0) AS credit_limit,
                       COALESCE(c.strikes_count, 0) AS strikes_count
                FROM clinics c
                JOIN users u ON u.id = c.owner_user_id
                WHERE c.id = ?
                """;
        List<Map<String, Object>> rows = jdbc.queryForList(sql, clinicId);
        if (rows.isEmpty()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Clinic not found");
        }
        return ApiResponse.ok(hydrateDoctorRows(rows).getFirst());
    }

    @GetMapping("/doctors")
    @PreAuthorize("hasAnyAuthority('ADMIN_ANALYTICS', 'ADMIN_CLINICS')")
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheConfig.CACHE_ANALYTICS, key = "'dir:doc:' + #page + ':' + #size + ':' + (#q == null ? '' : #q.trim().toLowerCase())")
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

        String whereClause = " WHERE u.role = 'DOCTOR' AND u.deleted_at IS NULL " + (hasSearch
                ? " AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(c.name, '')) LIKE ? OR LOWER(COALESCE(c.city, '')) LIKE ?) "
                : "");

        Long totalObj = hasSearch
                ? jdbc.queryForObject(
                        "SELECT COUNT(*) FROM users u LEFT JOIN clinics c ON c.owner_user_id = u.id" + whereClause,
                        Long.class, like, like, like, like)
                : jdbc.queryForObject(
                        "SELECT COUNT(*) FROM users u" + whereClause,
                        Long.class);
        long total = totalObj != null ? totalObj : 0L;
        if (total == 0L) {
            return ApiResponse.ok(new PageImpl<>(List.of(), PageRequest.of(safePage, safeSize), 0));
        }

        // Phase 1: fetch ONLY the current page's doctors & clinics (indexed by role + created_at)
        String baseSql = """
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
                       c.owner_id_card_url AS owner_id_card_url,
                       u.id_card_front_url AS id_card_front_url,
                       u.id_card_back_url AS id_card_back_url,
                       COALESCE(c.is_multi_doctor, FALSE) AS is_multi_doctor,
                       c.clinic_doctors_json AS clinic_doctors_json,
                       u.invite_code AS invite_code,
                       c.status AS clinic_status,
                       u.status AS user_status,
                       u.created_at AS created_at,
                       COALESCE(c.current_debt, 0) AS current_debt,
                       COALESCE(c.credit_limit, 0) AS credit_limit,
                       COALESCE(c.strikes_count, 0) AS strikes_count
                FROM users u
                LEFT JOIN clinics c ON c.owner_user_id = u.id
                """ + whereClause + """
                ORDER BY u.created_at DESC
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

        List<Map<String, Object>> pageRows = jdbc.queryForList(baseSql, params.toArray());
        List<DoctorPerformanceRow> content = hydrateDoctorRows(pageRows);
        return ApiResponse.ok(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    @GetMapping("/bloggers")
    @PreAuthorize("hasAuthority('ADMIN_ANALYTICS')")
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheConfig.CACHE_ANALYTICS, key = "'dir:blg:' + #page + ':' + #size + ':' + (#q == null ? '' : #q.trim().toLowerCase())")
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

        String whereClause = " WHERE u.role = 'BLOGGER' AND u.deleted_at IS NULL " + (hasSearch
                ? " AND (LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.whatsapp_phone, '')) LIKE ?) "
                : "");

        Long totalObj = hasSearch
                ? jdbc.queryForObject("SELECT COUNT(*) FROM users u" + whereClause, Long.class, like, like, like)
                : jdbc.queryForObject("SELECT COUNT(*) FROM users u" + whereClause, Long.class);
        long total = totalObj != null ? totalObj : 0L;
        if (total == 0L) {
            return ApiResponse.ok(new PageImpl<>(List.of(), PageRequest.of(safePage, safeSize), 0));
        }

        // Phase 1: fetch ONLY the current page's bloggers & wallets
        String baseSql = """
                SELECT u.id AS user_id,
                       u.full_name AS full_name,
                       u.email AS email,
                       u.whatsapp_phone AS whatsapp_phone,
                       u.status AS user_status,
                       COALESCE(u.commission_tier, 1) AS commission_tier,
                       COALESCE(u.total_followers, 0) AS total_followers,
                       u.social_accounts AS social_accounts,
                       u.expected_monthly_bookings AS expected_monthly_bookings,
                       u.content_bio AS content_bio,
                       u.invite_code AS invite_code,
                       u.id_card_front_url AS id_card_front_url,
                       u.id_card_back_url AS id_card_back_url,
                       u.created_at AS created_at,
                       COALESCE(w.total_earned, 0) AS total_earned,
                       COALESCE(w.available_balance, 0) AS available_balance,
                       COALESCE(w.pending_balance, 0) AS pending_balance,
                       COALESCE(w.locked_balance, 0) AS locked_balance,
                       COALESCE(w.total_withdrawn, 0) AS total_withdrawn
                FROM users u
                LEFT JOIN wallets w ON w.user_id = u.id
                """ + whereClause + """
                ORDER BY COALESCE(w.total_earned, 0) DESC, u.created_at DESC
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

        List<Map<String, Object>> pageRows = jdbc.queryForList(baseSql, params.toArray());
        if (pageRows.isEmpty()) {
            return ApiResponse.ok(new PageImpl<>(List.of(), PageRequest.of(safePage, safeSize), total));
        }

        // Phase 2: batch-aggregate ONLY for the page's blogger user IDs using IN(...)
        List<Long> bloggerIds = pageRows.stream().map(r -> toLong(r.get("user_id"))).toList();
        String inPlaceholders = placeholders(bloggerIds.size());
        Object[] idArgs = bloggerIds.toArray();

        Map<Long, long[]> linkStats = new HashMap<>();
        jdbc.queryForList(
                "SELECT blogger_user_id, COUNT(*) AS cnt, COALESCE(SUM(clicks_count), 0) AS clicks " +
                        "FROM affiliate_links WHERE blogger_user_id IN (" + inPlaceholders + ") GROUP BY blogger_user_id",
                idArgs
        ).forEach(r -> linkStats.put(toLong(r.get("blogger_user_id")), new long[]{toLong(r.get("cnt")), toLong(r.get("clicks"))}));

        Map<Long, long[]> bookingStats = new HashMap<>();
        jdbc.queryForList(
                "SELECT blogger_user_id, COUNT(*) AS total_b, " +
                        "SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN 1 ELSE 0 END) AS completed_b " +
                        "FROM bookings WHERE blogger_user_id IN (" + inPlaceholders + ") GROUP BY blogger_user_id",
                idArgs
        ).forEach(r -> bookingStats.put(toLong(r.get("blogger_user_id")), new long[]{toLong(r.get("total_b")), toLong(r.get("completed_b"))}));

        List<BloggerPerformanceRow> content = pageRows.stream().map(r -> {
            Long uid = toLong(r.get("user_id"));
            long[] ls = linkStats.getOrDefault(uid, new long[]{0L, 0L});
            long[] bs = bookingStats.getOrDefault(uid, new long[]{0L, 0L});
            return new BloggerPerformanceRow(
                    uid,
                    (String) r.get("full_name"),
                    (String) r.get("email"),
                    (String) r.get("whatsapp_phone"),
                    (String) r.get("user_status"),
                    (int) toLong(r.get("commission_tier")),
                    (int) toLong(r.get("total_followers")),
                    (String) r.get("social_accounts"),
                    (String) r.get("expected_monthly_bookings"),
                    (String) r.get("content_bio"),
                    (String) r.get("invite_code"),
                    (String) r.get("id_card_front_url"),
                    (String) r.get("id_card_back_url"),
                    r.get("created_at") != null ? r.get("created_at").toString() : null,
                    ls[0],
                    ls[1],
                    bs[0],
                    bs[1],
                    toDecimal(r.get("total_earned")),
                    toDecimal(r.get("available_balance")),
                    toDecimal(r.get("pending_balance")),
                    toDecimal(r.get("locked_balance")),
                    toDecimal(r.get("total_withdrawn"))
            );
        }).toList();

        return ApiResponse.ok(new PageImpl<>(content, PageRequest.of(safePage, safeSize), total));
    }

    /** Phase 2 hydration for a small page of doctor/clinic rows (strictly IN(clinicIds)). */
    private List<DoctorPerformanceRow> hydrateDoctorRows(List<Map<String, Object>> pageRows) {
        if (pageRows.isEmpty()) return List.of();

        List<Long> clinicIds = pageRows.stream()
                .map(r -> r.get("clinic_id"))
                .filter(Objects::nonNull)
                .map(this::toLong)
                .distinct()
                .toList();

        Map<Long, Long> offerCounts = new HashMap<>();
        Map<Long, Object[]> bookingStats = new HashMap<>();
        Map<Long, BigDecimal> settledTotals = new HashMap<>();

        if (!clinicIds.isEmpty()) {
            String inPlaceholders = placeholders(clinicIds.size());
            Object[] idArgs = clinicIds.toArray();

            jdbc.queryForList(
                    "SELECT clinic_id, COUNT(*) AS cnt FROM services " +
                            "WHERE status = 'ACTIVE' AND approval_status = 'APPROVED' AND clinic_id IN (" + inPlaceholders + ") GROUP BY clinic_id",
                    idArgs
            ).forEach(r -> offerCounts.put(toLong(r.get("clinic_id")), toLong(r.get("cnt"))));

            jdbc.queryForList(
                    "SELECT clinic_id, COUNT(*) AS total_b, " +
                            "SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN 1 ELSE 0 END) AS completed_b, " +
                            "SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN price_snapshot ELSE 0 END) AS gross_rev, " +
                            "SUM(CASE WHEN status IN ('COMPLETED', 'FORCE_COMPLETED') THEN platform_fee_amount ELSE 0 END) AS plat_fee " +
                            "FROM bookings WHERE clinic_id IN (" + inPlaceholders + ") GROUP BY clinic_id",
                    idArgs
            ).forEach(r -> bookingStats.put(toLong(r.get("clinic_id")), new Object[]{
                    toLong(r.get("total_b")),
                    toLong(r.get("completed_b")),
                    toDecimal(r.get("gross_rev")),
                    toDecimal(r.get("plat_fee"))
            }));

            jdbc.queryForList(
                    "SELECT clinic_id, COALESCE(SUM(amount), 0) AS total_s FROM clinic_settlements " +
                            "WHERE status = 'APPROVED' AND clinic_id IN (" + inPlaceholders + ") GROUP BY clinic_id",
                    idArgs
            ).forEach(r -> settledTotals.put(toLong(r.get("clinic_id")), toDecimal(r.get("total_s"))));
        }

        return pageRows.stream().map(r -> {
            Long cid = r.get("clinic_id") != null ? toLong(r.get("clinic_id")) : null;
            long offers = cid != null ? offerCounts.getOrDefault(cid, 0L) : 0L;
            Object[] bs = cid != null ? bookingStats.get(cid) : null;
            BigDecimal settled = cid != null ? settledTotals.getOrDefault(cid, BigDecimal.ZERO) : BigDecimal.ZERO;

            return new DoctorPerformanceRow(
                    toLong(r.get("user_id")),
                    cid,
                    (String) r.get("doctor_name"),
                    (String) r.get("email"),
                    (String) r.get("whatsapp_phone"),
                    (String) r.get("clinic_name"),
                    (String) r.get("specialty"),
                    (String) r.get("city"),
                    (String) r.get("address"),
                    (String) r.get("location_url"),
                    (String) r.get("image_url"),
                    (String) r.get("licenseNumber") != null ? (String) r.get("licenseNumber") : (String) r.get("license_number"),
                    (String) r.get("verification_doc_url"),
                    (String) r.get("owner_id_card_url"),
                    (String) r.get("id_card_front_url"),
                    (String) r.get("id_card_back_url"),
                    toBool(r.get("is_multi_doctor")),
                    (String) r.get("clinic_doctors_json"),
                    (String) r.get("invite_code"),
                    (String) r.get("clinic_status"),
                    (String) r.get("user_status"),
                    r.get("created_at") != null ? r.get("created_at").toString() : null,
                    offers,
                    bs != null ? (Long) bs[0] : 0L,
                    bs != null ? (Long) bs[1] : 0L,
                    bs != null ? (BigDecimal) bs[2] : BigDecimal.ZERO,
                    bs != null ? (BigDecimal) bs[3] : BigDecimal.ZERO,
                    settled,
                    toDecimal(r.get("current_debt")),
                    toDecimal(r.get("credit_limit")),
                    (int) toLong(r.get("strikes_count"))
            );
        }).toList();
    }

    private String placeholders(int count) {
        return String.join(",", Collections.nCopies(count, "?"));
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
