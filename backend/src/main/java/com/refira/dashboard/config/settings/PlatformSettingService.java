package com.refira.dashboard.config.settings;

import com.refira.dashboard.common.exception.BusinessException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class PlatformSettingService {

    public static final String MIN_BLOGGER_COMMISSION = "min_blogger_commission_percent";
    public static final String PLATFORM_FEE = "platform_fee_percent";
    public static final String MAX_STRIKES = "max_strikes_before_suspend";
    public static final String MIN_PAYOUT_AMOUNT = "min_payout_amount";
    public static final String DEFAULT_CREDIT_LIMIT = "default_clinic_credit_limit";
    public static final String NO_SHOW_THRESHOLD = "no_show_alert_threshold_percent";
    public static final String INSTAPAY_ACCOUNT = "refira_instapay_account";
    public static final String EWALLET_NUMBER = "refira_ewallet_number";
    public static final String PARTNER_REFERRAL_PERCENT = "partner_referral_percent";
    public static final String SUPPORT_WHATSAPP_PHONE = "support_whatsapp_phone";

    private final PlatformSettingRepository repository;

    public PlatformSettingService(PlatformSettingRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<PlatformSetting> listAll() {
        return repository.findAll();
    }

    @Transactional(readOnly = true)
    public BigDecimal getDecimal(String key, BigDecimal fallback) {
        return repository.findById(key)
                .map(s -> new BigDecimal(s.getValue()))
                .orElse(fallback);
    }

    @Transactional(readOnly = true)
    public int getInt(String key, int fallback) {
        return repository.findById(key)
                .map(s -> Integer.parseInt(s.getValue()))
                .orElse(fallback);
    }

    @Transactional(readOnly = true)
    public String getString(String key, String fallback) {
        return repository.findById(key)
                .map(PlatformSetting::getValue)
                .orElse(fallback);
    }

    @Transactional
    public PlatformSetting update(String key, String value, Long adminUserId) {
        PlatformSetting setting = repository.findById(key)
                .orElseThrow(() -> new BusinessException(HttpStatus.NOT_FOUND, "Setting not found: " + key));
        validateSettingValue(key, value);
        setting.setValue(value.trim());
        setting.setUpdatedBy(adminUserId);
        setting.setUpdatedAt(Instant.now());
        return repository.save(setting);
    }

    private void validateSettingValue(String key, String value) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Setting value cannot be blank");
        }
        try {
            switch (key) {
                case MIN_BLOGGER_COMMISSION, PLATFORM_FEE, PARTNER_REFERRAL_PERCENT -> {
                    BigDecimal pct = new BigDecimal(value.trim());
                    if (pct.compareTo(BigDecimal.ZERO) < 0 || pct.compareTo(new BigDecimal("80")) > 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Percentage must be between 0 and 80");
                    }
                }
                case MIN_PAYOUT_AMOUNT, DEFAULT_CREDIT_LIMIT -> {
                    BigDecimal amt = new BigDecimal(value.trim());
                    if (amt.compareTo(BigDecimal.ZERO) <= 0) {
                        throw new BusinessException(HttpStatus.BAD_REQUEST, "Amount must be positive");
                    }
                }
                case MAX_STRIKES, NO_SHOW_THRESHOLD -> {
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
