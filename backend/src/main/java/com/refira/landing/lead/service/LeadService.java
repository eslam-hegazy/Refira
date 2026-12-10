package com.refira.landing.lead.service;

import com.refira.dashboard.common.notify.PlatformNotificationService;
import com.refira.landing.common.exception.BusinessException;
import com.refira.landing.common.i18n.MessageResolver;
import com.refira.landing.lead.dto.LeadCreatedResponse;
import com.refira.landing.lead.dto.LeadRequest;
import com.refira.landing.lead.dto.LeadResponse;
import com.refira.landing.lead.dto.LeadStatsResponse;
import com.refira.landing.lead.dto.SocialAccountRequest;
import com.refira.landing.lead.entity.Lead;
import com.refira.landing.lead.entity.LeadType;
import com.refira.landing.lead.mapper.LeadMapper;
import com.refira.landing.lead.repository.LeadRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Service
public class LeadService {

    private static final Logger log = LoggerFactory.getLogger(LeadService.class);
    private static final Pattern EGYPT_MOBILE = Pattern.compile("^01[0125][0-9]{8}$");

    private final LeadRepository repository;
    private final LeadMapper mapper;
    private final MessageResolver messages;
    private final PlatformNotificationService notificationService;

    public LeadService(LeadRepository repository,
                       LeadMapper mapper,
                       MessageResolver messages,
                       PlatformNotificationService notificationService) {
        this.repository = repository;
        this.mapper = mapper;
        this.messages = messages;
        this.notificationService = notificationService;
    }

    @Transactional
    public LeadCreatedResponse create(LeadRequest req, String sourceIp) {
        // Honeypot: bots fill hidden fields. Pretend success, store nothing.
        if (req.website() != null && !req.website().isBlank()) {
            log.warn("Honeypot triggered from ip={}", sourceIp);
            return new LeadCreatedResponse(0L);
        }

        String phone = normalizePhone(req.whatsappPhone());
        validateByType(req, phone);

        if (repository.existsByWhatsappPhone(phone)) {
            String dup = messages.get("lead.duplicate.phone");
            throw new BusinessException(HttpStatus.CONFLICT, dup, Map.of("whatsappPhone", dup));
        }

        Lead lead = mapper.toEntity(req, phone);
        lead.setSourceIp(sourceIp);
        Lead saved = repository.saveAndFlush(lead);
        log.info("New {} lead id={} (platforms={})", saved.getLeadType(), saved.getId(), saved.getSocialAccounts().size());
        notificationService.notifyPlatformNewLandingLead(
                saved.getLeadType().name(),
                saved.getFullName(),
                saved.getEntityName(),
                saved.getSpecialtyOrNiche(),
                saved.getCity(),
                saved.getWhatsappPhone()
        );
        return new LeadCreatedResponse(saved.getId());
    }

    @Transactional(readOnly = true)
    public Page<LeadResponse> list(LeadType type, Pageable pageable) {
        Page<Lead> page = (type == null) ? repository.findAll(pageable) : repository.findByLeadType(type, pageable);
        return page.map(mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public LeadStatsResponse stats() {
        long doctors = repository.countByLeadType(LeadType.DOCTOR);
        long bloggers = repository.countByLeadType(LeadType.BLOGGER);
        return new LeadStatsResponse(doctors + bloggers, doctors, bloggers);
    }

    // ---------------------------------------------------------------------

    private void validateByType(LeadRequest req, String phone) {
        Map<String, String> errors = new LinkedHashMap<>();

        if (phone == null || !EGYPT_MOBILE.matcher(phone).matches()) {
            errors.put("whatsappPhone", messages.get("validation.phone.invalid"));
        }

        if (!Boolean.TRUE.equals(req.termsAccepted())) {
            errors.put("termsAccepted", messages.get("validation.terms.required"));
        }

        if (req.leadType() == LeadType.DOCTOR) {
            requireText(errors, "entityName", req.entityName(), messages.get("validation.entityName.required"));
            requireText(errors, "specialtyOrNiche", req.specialtyOrNiche(), messages.get("validation.specialty.required"));
            requireText(errors, "city", req.city(), messages.get("validation.city.required"));
            if (hasText(req.socialUrl()) && !isValidUrl(req.socialUrl())) {
                errors.put("socialUrl", messages.get("validation.socialUrl.invalid"));
            }
        } else if (req.leadType() == LeadType.BLOGGER) {
            requireText(errors, "specialtyOrNiche", req.specialtyOrNiche(), messages.get("validation.niche.required"));

            List<SocialAccountRequest> accounts = req.socialAccounts();
            if (accounts != null && !accounts.isEmpty()) {
                Set<String> seen = new HashSet<>();
                for (int i = 0; i < accounts.size(); i++) {
                    SocialAccountRequest acc = accounts.get(i);
                    if (acc.platform() != null && !seen.add(acc.platform())) {
                        errors.put("socialAccounts[" + i + "].platform", messages.get("validation.platform.duplicate"));
                    }
                    if (!hasText(acc.profileUrl()) || !isValidUrl(acc.profileUrl())) {
                        errors.put("socialAccounts[" + i + "].profileUrl", messages.get("validation.socialUrl.invalid"));
                    }
                }
            } else if (hasText(req.platform()) || hasText(req.socialUrl()) || req.followersCount() != null) {
                // Legacy single-platform fallback
                requireText(errors, "platform", req.platform(), messages.get("validation.platform.required"));
                if (!hasText(req.socialUrl())) {
                    errors.put("socialUrl", messages.get("validation.socialUrl.required"));
                } else if (!isValidUrl(req.socialUrl())) {
                    errors.put("socialUrl", messages.get("validation.socialUrl.invalid"));
                }
                if (req.followersCount() == null) {
                    errors.put("followersCount", messages.get("validation.followers.required"));
                }
            } else {
                errors.put("socialAccounts", messages.get("validation.socialAccounts.required"));
            }
        }

        if (!errors.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, messages.get("lead.validation.failed"), errors);
        }
    }

    static String normalizePhone(String raw) {
        if (raw == null) return null;
        StringBuilder sb = new StringBuilder();
        for (char c : raw.toCharArray()) {
            if (c >= '\u0660' && c <= '\u0669') sb.append((char) ('0' + (c - '\u0660')));
            else if (c >= '\u06F0' && c <= '\u06F9') sb.append((char) ('0' + (c - '\u06F0')));
            else if (Character.isDigit(c)) sb.append(c);
            else if (c == '+') sb.append(c);
        }
        String p = sb.toString();
        if (p.startsWith("+20")) p = "0" + p.substring(3);
        else if (p.startsWith("0020")) p = "0" + p.substring(4);
        else if (p.startsWith("20") && p.length() == 12) p = "0" + p.substring(2);
        return p;
    }

    private static boolean isValidUrl(String value) {
        try {
            URI uri = URI.create(value.strip());
            String scheme = uri.getScheme();
            return ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))
                    && uri.getHost() != null && uri.getHost().contains(".");
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static void requireText(Map<String, String> errors, String field, String value, String msg) {
        if (!hasText(value)) errors.put(field, msg);
    }

    private static boolean hasText(String v) {
        return v != null && !v.isBlank();
    }
}
