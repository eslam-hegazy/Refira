package com.refira.dashboard.config.settings;

import com.refira.dashboard.common.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class PlatformSettingService {

    public static final String MIN_BLOGGER_COMMISSION = "min_blogger_commission_percent";
    public static final String PLATFORM_FEE = "platform_fee_percent";
    public static final String MAX_STRIKES = "max_strikes_before_suspend";
    public static final String MIN_PAYOUT_AMOUNT = "min_payout_amount";
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
    public static final String PAYOUT_COOLDOWN_DAYS = "payout_cooldown_days";
=======
    public static final String MAX_PAYOUT_AMOUNT = "max_payout_amount";
    public static final String MIN_SETTLEMENT_AMOUNT = "min_settlement_amount";
    public static final String MAX_SETTLEMENT_AMOUNT = "max_settlement_amount";
    public static final String MAX_FEATURED_PER_CLINIC = "max_featured_services_per_clinic";
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
    public static final String DEFAULT_CREDIT_LIMIT = "default_clinic_credit_limit";
    public static final String NO_SHOW_THRESHOLD = "no_show_alert_threshold_percent";
    public static final String INSTAPAY_ACCOUNT = "refira_instapay_account";
    public static final String EWALLET_NUMBER = "refira_ewallet_number";
    public static final String PARTNER_REFERRAL_PERCENT = "partner_referral_percent";
    public static final String BLOGGER_TIER1_MAX_SEATS = "blogger_tier1_max_seats";
    public static final String BLOGGER_TIER_STEP_PERCENT = "blogger_tier_step_percent";
    public static final String DOCTOR_REFERRAL_PERCENT = "doctor_referral_percent";
    public static final String SUPPORT_WHATSAPP_PHONE = "support_whatsapp_phone";

    private static final long CACHE_TTL_MILLIS = 300_000L; // 5 minutes, with instant write-through on update()
    private final Map<String, PlatformSetting> cache = new ConcurrentHashMap<>();
    private volatile long cacheExpiresAt = 0L;

    private final PlatformSettingRepository repository;

    public PlatformSettingService(PlatformSettingRepository repository) {
        this.repository = repository;
    }

    private void ensureLoaded() {
        if (System.currentTimeMillis() < cacheExpiresAt && !cache.isEmpty()) {
            return;
        }
        synchronized (this) {
            if (System.currentTimeMillis() < cacheExpiresAt && !cache.isEmpty()) {
                return;
            }
            List<PlatformSetting> all = repository.findAll();
            cache.clear();
            for (PlatformSetting s : all) {
                cache.put(s.getKey(), s);
            }
            cacheExpiresAt = System.currentTimeMillis() + CACHE_TTL_MILLIS;
        }
    }

    @Transactional(readOnly = true)
    public List<PlatformSetting> listAll() {
        ensureLoaded();
        return cache.values().stream()
                .sorted(Comparator.comparing(PlatformSetting::getKey))
                .toList();
    }

    @Transactional(readOnly = true)
    public BigDecimal getDecimal(String key, BigDecimal fallback) {
        ensureLoaded();
        PlatformSetting s = cache.get(key);
        return s != null ? new BigDecimal(s.getValue()) : fallback;
    }

    @Transactional(readOnly = true)
    public int getInt(String key, int fallback) {
        ensureLoaded();
        PlatformSetting s = cache.get(key);
        return s != null ? Integer.parseInt(s.getValue()) : fallback;
    }

    @Transactional(readOnly = true)
    public String getString(String key, String fallback) {
        ensureLoaded();
        PlatformSetting s = cache.get(key);
        return s != null ? s.getValue() : fallback;
    }

    @Transactional
    public PlatformSetting update(String key, String value, Long adminUserId) {
        PlatformSetting setting = repository.findById(key)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Setting not found: " + key));
        validateSettingValue(key, value);
        setting.setValue(value.trim());
        setting.setUpdatedBy(adminUserId);
        setting.setUpdatedAt(Instant.now());
        PlatformSetting saved = repository.save(setting);
        // Write-through cache update so all endpoints see the new setting immediately
        cache.put(saved.getKey(), saved);
        return saved;
    }

    private void validateSettingValue(String key, String value) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Setting value cannot be blank");
        }
        try {
            switch (key) {
                case MIN_BLOGGER_COMMISSION, PLATFORM_FEE, PARTNER_REFERRAL_PERCENT,
                        BLOGGER_TIER_STEP_PERCENT, DOCTOR_REFERRAL_PERCENT -> {
                    BigDecimal pct = new BigDecimal(value.trim());
                    if (pct.compareTo(BigDecimal.ZERO) < 0 || pct.compareTo(new BigDecimal("80")) > 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Percentage must be between 0 and 80");
                    }
                }
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
                case MIN_PAYOUT_AMOUNT -> {
                    BigDecimal amt = new BigDecimal(value.trim());
                    if (amt.compareTo(BigDecimal.ZERO) < 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Amount cannot be negative");
                    }
                }
                case DEFAULT_CREDIT_LIMIT -> {
=======
                case MIN_PAYOUT_AMOUNT, MAX_PAYOUT_AMOUNT, MIN_SETTLEMENT_AMOUNT, MAX_SETTLEMENT_AMOUNT, DEFAULT_CREDIT_LIMIT -> {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
                    BigDecimal amt = new BigDecimal(value.trim());
                    if (amt.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Amount must be positive");
                    }
                }
<<<<<<< Updated upstream:backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
                case PAYOUT_COOLDOWN_DAYS, BLOGGER_TIER1_MAX_SEATS -> {
                    int n = Integer.parseInt(value.trim());
                    if (n < 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Value cannot be negative");
                    }
                }
                case MAX_STRIKES, NO_SHOW_THRESHOLD -> {
=======
                case MAX_STRIKES, NO_SHOW_THRESHOLD, MAX_FEATURED_PER_CLINIC -> {
>>>>>>> Stashed changes:dashboard/dashboard-backend/src/main/java/com/refira/dashboard/config/settings/PlatformSettingService.java
                    int n = Integer.parseInt(value.trim());
                    if (n <= 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Value must be positive integer");
                    }
                }
                default -> { /* string setting */ }
            }
        } catch (NumberFormatException e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid numeric value for " + key);
        }
    }
}
