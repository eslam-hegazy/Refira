package com.refira.dashboard.common.notify;

import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.config.settings.PlatformSettingService;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Unified non-blocking WhatsApp Cloud API (+ optional free Telegram Bot) notification service:
 * 1. Sends instant booking confirmation (Code, OTP, Clinic, Offer, Price, Map) to the patient's WhatsApp.
 * 2. Sends instant Admin alerts whenever a new request awaits approval in the Dashboard
 *    (Doctor/Blogger registration, new Clinic Service/Offer, Settlement, Payout, or Landing Lead).
 */
@Service
public class PlatformNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PlatformNotificationService.class);

    private final SocialAgentProperties socialProps;
    private final PlatformSettingService settingService;
    private final AppProperties appProps;
    private final RestClient restClient;

    public PlatformNotificationService(SocialAgentProperties socialProps,
                                       PlatformSettingService settingService,
                                       AppProperties appProps) {
        this.socialProps = socialProps;
        this.settingService = settingService;
        this.appProps = appProps;
        this.restClient = RestClient.create();
    }

    /** Sends full booking details (Code, OTP, Offer, Clinic, Amount, Map) directly to the patient's WhatsApp. */
    public void sendPatientBookingConfirmation(String patientPhone,
                                               String patientName,
                                               String bookingCode,
                                               String otpCode,
                                               String serviceTitle,
                                               String clinicName,
                                               LocalDate preferredDate,
                                               String preferredSlot,
                                               BigDecimal amountToPay,
                                               String clinicAddress,
                                               String clinicPhone,
                                               String clinicLocationUrl) {
        if (!isNotBlank(patientPhone)) return;
        StringBuilder sb = new StringBuilder();
        sb.append("✅ تم تأكيد حجزك في ريفيرا (Refira) بنجاح!\n\n");
        if (isNotBlank(patientName)) sb.append("👤 الاسم: ").append(patientName).append("\n");
        sb.append("🏥 العيادة: ").append(clinicName).append("\n");
        sb.append("✨ العرض: ").append(serviceTitle).append("\n");
        if (preferredDate != null) {
            sb.append("📅 الميعاد المفضل: ").append(preferredDate);
            if (isNotBlank(preferredSlot)) sb.append(" (").append(preferredSlot).append(")");
            sb.append("\n");
        }
        if (amountToPay != null) sb.append("💵 المبلغ المطلوب بالعيادة: ").append(amountToPay).append(" ج.م\n");
        sb.append("\n🔐 بيانات تأكيد الحضور بالعيادة:\n");
        sb.append("• رقم الحجز: *").append(bookingCode).append("*\n");
        sb.append("• كود التحقق (OTP): *").append(otpCode).append("*\n");
        if (isNotBlank(clinicAddress)) sb.append("\n📍 العنوان: ").append(clinicAddress);
        if (isNotBlank(clinicLocationUrl)) sb.append("\n🗺️ الخريطة: ").append(clinicLocationUrl);
        if (isNotBlank(clinicPhone)) sb.append("\n📞 هاتف العيادة: ").append(clinicPhone);
        sb.append("\n\nأبرز هذه الرسالة أو الـ QR Code في استقبال العيادة عند الحضور.");

        String message = sb.toString();
        CompletableFuture.runAsync(() -> sendWhatsAppCloud(patientPhone, message, "patient-booking:" + bookingCode));
    }

    /** Sends an instant alert to the Admin WhatsApp (and Telegram if configured) for any pending approval item. */
    public void notifyAdminPendingApproval(String title, String details, String dashboardPath) {
        String adminPhone = settingService.getString(PlatformSettingService.SUPPORT_WHATSAPP_PHONE, "+201557888572");
        String base = appProps.dashboardBaseUrl();
        if (!isNotBlank(base)) base = "https://refira-dashboard.vercel.app";
        String link = base.replaceAll("/+$", "") + dashboardPath;

        String msg = "🔔 تنبيه أدمن ريفيرا — " + title + "\n\n" +
                details + "\n\n" +
                "🔗 للمراجعة والموافقة من لوحة التحكم:\n" + link;

        CompletableFuture.runAsync(() -> {
            boolean waSent = sendWhatsAppCloud(adminPhone, msg, "admin-alert:" + title);
            boolean tgSent = sendTelegram(msg);
            if (!waSent && !tgSent) {
                log.info("Admin pending-approval alert logged (set WHATSAPP_CLOUD_TOKEN or TELEGRAM_BOT_TOKEN for live push): {} -> {}", title, link);
            }
        });
    }

    private boolean sendWhatsAppCloud(String rawPhone, String body, String tag) {
        if (!isNotBlank(socialProps.getWhatsappCloudToken())
                || !isNotBlank(socialProps.getWhatsappPhoneNumberId())
                || !isNotBlank(rawPhone)) {
            return false;
        }
        try {
            String phone = normalizeEgyptPhone(rawPhone);
            String url = "https://graph.facebook.com/v21.0/" + socialProps.getWhatsappPhoneNumberId() + "/messages";
            restClient.post()
                    .uri(url)
                    .header("Authorization", "Bearer " + socialProps.getWhatsappCloudToken())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "messaging_product", "whatsapp",
                            "to", phone,
                            "type", "text",
                            "text", Map.of("body", body)
                    ))
                    .retrieve()
                    .toBodilessEntity();
            log.info("WhatsApp Cloud message sent [{}] to {}", tag, phone);
            return true;
        } catch (Exception e) {
            log.warn("WhatsApp Cloud send failed [{}]: {}", tag, e.getMessage());
            return false;
        }
    }

    private boolean sendTelegram(String text) {
        if (!isNotBlank(socialProps.getTelegramBotToken()) || !isNotBlank(socialProps.getTelegramChatId())) {
            return false;
        }
        try {
            String url = "https://api.telegram.org/bot" + socialProps.getTelegramBotToken() + "/sendMessage";
            restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("chat_id", socialProps.getTelegramChatId(), "text", text))
                    .retrieve()
                    .toBodilessEntity();
            return true;
        } catch (Exception e) {
            log.warn("Telegram admin alert failed: {}", e.getMessage());
            return false;
        }
    }

    private String normalizeEgyptPhone(String raw) {
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.startsWith("0")) return "2" + digits;
        return digits;
    }

    private boolean isNotBlank(String s) {
        return s != null && !s.isBlank();
    }
}
