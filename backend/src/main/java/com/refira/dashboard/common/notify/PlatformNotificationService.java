package com.refira.dashboard.common.notify;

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
 * Non-blocking WhatsApp Cloud API confirmation sender for patient bookings.
 * Sends booking details (Code, OTP, Clinic, Offer, Date/Slot, Amount, Address, Map)
 * directly to the patient's entered WhatsApp number upon booking creation.
 */
@Service
public class PlatformNotificationService {

    private static final Logger log = LoggerFactory.getLogger(PlatformNotificationService.class);

    private final SocialAgentProperties socialProps;
    private final RestClient restClient;

    public PlatformNotificationService(SocialAgentProperties socialProps) {
        this.socialProps = socialProps;
        this.restClient = RestClient.create();
    }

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
        CompletableFuture.runAsync(() -> sendWhatsAppCloud(patientPhone, message, bookingCode));
    }

    private void sendWhatsAppCloud(String rawPhone, String body, String bookingCode) {
        if (!isNotBlank(socialProps.getWhatsappCloudToken())
                || !isNotBlank(socialProps.getWhatsappPhoneNumberId())) {
            log.debug("WhatsApp Cloud API not configured; skipping auto-send for booking {}", bookingCode);
            return;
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
            log.info("Sent patient booking WhatsApp confirmation [{}] to {}", bookingCode, phone);
        } catch (Exception e) {
            log.warn("Patient booking WhatsApp confirmation failed [{}]: {}", bookingCode, e.getMessage());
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
