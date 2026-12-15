package com.refira.dashboard.user.service;

import com.refira.dashboard.clinic.entity.Clinic;
import com.refira.dashboard.clinic.entity.ClinicStatus;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.entity.UserStatus;
import com.refira.dashboard.user.repository.UserRepository;
import com.refira.dashboard.wallet.entity.Wallet;
import com.refira.dashboard.wallet.repository.WalletRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

@Service
public class AdminLeadService {

    public record SocialAccountView(String platform, String profileUrl, int followersCount) {}

    public record LandingLeadView(
            Long id,
            String leadType,
            String fullName,
            String entityName,
            String specialtyOrNiche,
            String city,
            String whatsappPhone,
            Instant createdAt,
            boolean converted,
            List<SocialAccountView> socialAccounts,
            Integer totalFollowers,
            Boolean termsAccepted,
            Long convertedUserId,
            String convertedEmail,
            String convertedStatus,
            boolean contacted,
            Instant contactedAt,
            String adminNotes
    ) {}

    public record UpdateContactStatusRequest(
            boolean contacted,
            @Size(max = 500) String adminNotes
    ) {}

    public record ConvertLeadRequest(
            @NotBlank @Email @Size(max = 150) String email,
            @Size(max = 100) String licenseNumber,
            @Size(max = 300) String address,
            BigDecimal creditLimit
    ) {}

    public record ConvertLeadResponse(
            Long userId,
            Long clinicId,
            String email,
            String temporaryPassword,
            Role role
    ) {}

    private final JdbcTemplate jdbc;
    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final WalletRepository walletRepository;
    private final PlatformSettingService settingService;
    private final PasswordEncoder passwordEncoder;
    private final BloggerTierService bloggerTierService;

    public AdminLeadService(JdbcTemplate jdbc,
                            UserRepository userRepository,
                            ClinicRepository clinicRepository,
                            WalletRepository walletRepository,
                            PlatformSettingService settingService,
                            PasswordEncoder passwordEncoder,
                            BloggerTierService bloggerTierService) {
        this.jdbc = jdbc;
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.walletRepository = walletRepository;
        this.settingService = settingService;
        this.passwordEncoder = passwordEncoder;
        this.bloggerTierService = bloggerTierService;
    }

    @Transactional(readOnly = true)
    public List<LandingLeadView> listLeads(String leadType) {
        String sql = """
                SELECT id, lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone, created_at,
                       platform, social_url, followers_count, terms_accepted, contacted, contacted_at, admin_notes
                FROM landing_leads
                WHERE deleted_at IS NULL
                """ + (leadType != null && !leadType.isBlank() ? " AND lead_type = ? " : "") + """
                ORDER BY created_at DESC
                LIMIT 200
                """;

        List<Map<String, Object>> rows = (leadType != null && !leadType.isBlank())
                ? jdbc.queryForList(sql, leadType.toUpperCase())
                : jdbc.queryForList(sql);

        if (rows.isEmpty()) return List.of();

        List<Long> ids = rows.stream().map(r -> ((Number) r.get("id")).longValue()).toList();
        Map<Long, List<SocialAccountView>> socialsByLead = fetchSocials(ids);
        Map<Long, Map<String, Object>> convertedByLead = fetchConvertedUsers(ids);

        List<LandingLeadView> result = new ArrayList<>();
        for (Map<String, Object> r : rows) {
            Long id = ((Number) r.get("id")).longValue();
            Timestamp ts = (Timestamp) r.get("created_at");

            List<SocialAccountView> socials = new ArrayList<>(socialsByLead.getOrDefault(id, List.of()));
            // Legacy single-account leads (platform/social_url columns) — surface them too
            String legacyPlatform = (String) r.get("platform");
            String legacyUrl = (String) r.get("social_url");
            if (legacyPlatform != null && legacyUrl != null && !legacyUrl.isBlank()
                    && socials.stream().noneMatch(s -> legacyPlatform.equalsIgnoreCase(s.platform()))) {
                int legacyFollowers = r.get("followers_count") != null ? ((Number) r.get("followers_count")).intValue() : 0;
                socials.add(new SocialAccountView(legacyPlatform, legacyUrl, legacyFollowers));
            }
            int totalFollowers = socials.stream().mapToInt(SocialAccountView::followersCount).sum();
            Object terms = r.get("terms_accepted");
            Boolean termsAccepted = terms == null ? null
                    : (terms instanceof Boolean b ? b : ((Number) terms).intValue() != 0);

            Map<String, Object> conv = convertedByLead.get(id);
            result.add(new LandingLeadView(
                    id,
                    (String) r.get("lead_type"),
                    (String) r.get("full_name"),
                    (String) r.get("entity_name"),
                    (String) r.get("specialty_or_niche"),
                    (String) r.get("city"),
                    (String) r.get("whatsapp_phone"),
                    ts != null ? ts.toInstant() : null,
                    conv != null,
                    socials,
                    socials.isEmpty() ? null : totalFollowers,
                    termsAccepted,
                    conv != null ? ((Number) conv.get("id")).longValue() : null,
                    conv != null ? (String) conv.get("email") : null,
                    conv != null ? (String) conv.get("status") : null,
                    toBool(r.get("contacted")),
                    r.get("contacted_at") != null ? ((Timestamp) r.get("contacted_at")).toInstant() : null,
                    (String) r.get("admin_notes")
            ));
        }
        return result;
    }

    @Transactional
    public ConvertLeadResponse convertLead(Long leadId, ConvertLeadRequest req, Long adminUserId) {
        if (userRepository.existsBySourceLeadId(leadId)) {
            throw new BusinessException(HttpStatus.CONFLICT, "This lead has already been converted");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException(HttpStatus.CONFLICT, "Email is already in use");
        }

        List<Map<String, Object>> rows = jdbc.queryForList(
                "SELECT id, lead_type, full_name, entity_name, specialty_or_niche, city, whatsapp_phone FROM landing_leads WHERE id = ?",
                leadId
        );
        if (rows.isEmpty()) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Landing lead not found");
        }
        Map<String, Object> lead = rows.getFirst();
        String leadType = (String) lead.get("lead_type");
        Role role = "DOCTOR".equalsIgnoreCase(leadType) ? Role.DOCTOR : Role.BLOGGER;

        String tempPassword = "Ref@" + CryptoUtil.randomCode("", 6);
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        user.setFullName((String) lead.get("full_name"));
        user.setWhatsappPhone((String) lead.get("whatsapp_phone"));
        user.setRole(role);
        user.setStatus(UserStatus.ACTIVE);
        user.setMustChangePassword(true);
        user.setSourceLeadId(leadId);
        if (role == Role.BLOGGER) {
            user.setCommissionTier(bloggerTierService.assignTierForNewBlogger(null));
        }
        user = userRepository.save(user);

        Long clinicId = null;
        if (role == Role.DOCTOR) {
            Clinic clinic = new Clinic();
            clinic.setOwnerUserId(user.getId());
            String entityName = (String) lead.get("entity_name");
            clinic.setName(entityName != null && !entityName.isBlank() ? entityName : user.getFullName());
            String spec = (String) lead.get("specialty_or_niche");
            clinic.setSpecialty(spec != null && !spec.isBlank() ? spec : "GENERAL");
            String city = (String) lead.get("city");
            clinic.setCity(city != null && !city.isBlank() ? city : "Cairo");
            clinic.setAddress(req.address());
            clinic.setPhone(user.getWhatsappPhone());
            clinic.setLicenseNumber(req.licenseNumber());
            clinic.setVerifiedAt(Instant.now());
            clinic.setVerifiedByAdminId(adminUserId);
            BigDecimal defaultLimit = settingService.getDecimal(PlatformSettingService.DEFAULT_CREDIT_LIMIT, new BigDecimal("5000.00"));
            clinic.setCreditLimit(req.creditLimit() != null ? req.creditLimit() : defaultLimit);
            clinic.setStatus(ClinicStatus.ACTIVE);
            clinicId = clinicRepository.save(clinic).getId();
        } else {
            Wallet wallet = new Wallet();
            wallet.setUserId(user.getId());
            walletRepository.save(wallet);
        }

        return new ConvertLeadResponse(user.getId(), clinicId, user.getEmail(), tempPassword, role);
    }

    @Transactional
    public void softDeleteLead(Long leadId) {
        int updated = jdbc.update(
                "UPDATE landing_leads SET deleted_at = ? WHERE id = ? AND deleted_at IS NULL",
                Timestamp.from(Instant.now()),
                leadId
        );
        if (updated == 0) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Landing lead not found");
        }
    }

    @Transactional
    public void updateContactStatus(Long leadId, UpdateContactStatusRequest req) {
        int updated = jdbc.update(
                "UPDATE landing_leads SET contacted = ?, contacted_at = ?, admin_notes = COALESCE(?, admin_notes) WHERE id = ?",
                req.contacted(),
                req.contacted() ? Timestamp.from(Instant.now()) : null,
                req.adminNotes(),
                leadId
        );
        if (updated == 0) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Landing lead not found");
        }
    }

    private boolean toBool(Object v) {
        if (v == null) return false;
        if (v instanceof Boolean b) return b;
        if (v instanceof Number n) return n.intValue() != 0;
        return Boolean.parseBoolean(v.toString());
    }

    private Map<Long, Map<String, Object>> fetchConvertedUsers(List<Long> leadIds) {
        String placeholders = String.join(",", Collections.nCopies(leadIds.size(), "?"));
        String sql = "SELECT id, email, status, source_lead_id FROM users WHERE source_lead_id IN (" + placeholders + ")";
        Map<Long, Map<String, Object>> map = new HashMap<>();
        for (Map<String, Object> r : jdbc.queryForList(sql, leadIds.toArray())) {
            map.put(((Number) r.get("source_lead_id")).longValue(), r);
        }
        return map;
    }

    private Map<Long, List<SocialAccountView>> fetchSocials(List<Long> leadIds) {
        String placeholders = String.join(",", Collections.nCopies(leadIds.size(), "?"));
        String sql = "SELECT lead_id, platform, profile_url, followers_count FROM landing_lead_social_accounts WHERE lead_id IN (" + placeholders + ")";
        List<Map<String, Object>> rows = jdbc.queryForList(sql, leadIds.toArray());
        Map<Long, List<SocialAccountView>> map = new HashMap<>();
        for (Map<String, Object> r : rows) {
            Long lid = ((Number) r.get("lead_id")).longValue();
            int followers = r.get("followers_count") != null ? ((Number) r.get("followers_count")).intValue() : 0;
            map.computeIfAbsent(lid, k -> new ArrayList<>())
                    .add(new SocialAccountView((String) r.get("platform"), (String) r.get("profile_url"), followers));
        }
        return map;
    }
}
