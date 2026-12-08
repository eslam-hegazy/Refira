package com.refira.dashboard.config.settings;

import com.refira.dashboard.common.response.ApiResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.concurrent.TimeUnit;

/**
 * Public non-sensitive platform config for Registration, Doctor, and Blogger UIs
 * (support WhatsApp number & partner referral commission %).
 */
@RestController
@RequestMapping("/api/v1/public/config")
public class PublicConfigController {

    private static final CacheControl CONFIG_CACHE = CacheControl.maxAge(120, TimeUnit.SECONDS).cachePublic().staleWhileRevalidate(300, TimeUnit.SECONDS);

    public record PublicPlatformConfig(
            String supportWhatsappPhone,
            BigDecimal partnerReferralPercent
    ) {}

    private final PlatformSettingService settingService;

    public PublicConfigController(PlatformSettingService settingService) {
        this.settingService = settingService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PublicPlatformConfig>> getConfig() {
        return ResponseEntity.ok()
                .cacheControl(CONFIG_CACHE)
                .body(ApiResponse.ok(new PublicPlatformConfig(
                        settingService.getString(PlatformSettingService.SUPPORT_WHATSAPP_PHONE, "+201557888572"),
                        settingService.getDecimal(PlatformSettingService.PARTNER_REFERRAL_PERCENT, new BigDecimal("1.50"))
                )));
    }
}
