package com.refira.superadmin.socialagent.notify;

import com.refira.dashboard.config.AppProperties;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Notifies the Super Admin / platform owner at two key weekly touchpoints:
 * 1. Pre-sprint reminder (optional weekly ideas before AI generates).
 * 2. Weekly plan ready for review (4-5 posts in PENDING_REVIEW + direct Dashboard link).
 * Supports Meta WhatsApp Cloud API (if configured) and FREE Telegram Bot (if configured).
 */
@Service
public class OwnerNotificationService {

    private static final Logger log = LoggerFactory.getLogger(OwnerNotificationService.class);

    private final SocialAgentProperties socialProps;
    private final AppProperties appProps;
    private final RestClient restClient;

    public OwnerNotificationService(SocialAgentProperties socialProps, AppProperties appProps) {
        this.socialProps = socialProps;
        this.appProps = appProps;
        this.restClient = RestClient.create();
    }

    public void notifyWeeklyPlanReady(String ownerWhatsapp, long sprintId, int postsCount) {
        String link = buildDashboardLink("/admin/social-agent?sprint=" + sprintId);
        String msg = "✨ محتوى الأسبوع الجديد جاهز للمراجعة (" + postsCount + " بوستات)\n" +
                "تم تجهيز خطة الأسبوع بالصور وأفضل أوقات النشر لتحقيق أعلى Organic Views.\n" +
                "ادخل راجع المحتوى أو عدّل عليه واضغط «اعتماد» للنشر التلقائي:\n" + link;
        dispatch(ownerWhatsapp, msg);
    }

    public void notifyPreSprintIdeasReminder(String ownerWhatsapp) {
        String link = buildDashboardLink("/admin/social-agent?action=new-sprint");
        String msg = "💡 أسبوع تسويقي جديد قرب يبدأ في Refira!\n" +
                "لو عندك أي أفكار أو عروض خاصة للأسبوع ده (نص، فويس نوت، أو صور) ادخل ضيفها هنا:\n" + link + "\n" +
                "ولو مضافتش حاجة، الـ AI هيجهّز خطة الأسبوع تلقائياً من بروفايل البيزنس والعروض النشطة.";
        dispatch(ownerWhatsapp, msg);
    }

    private void dispatch(String ownerWhatsapp, String message) {
        boolean sent = false;

        // 1. Meta WhatsApp Cloud API (when configured)
        if (isNotBlank(socialProps.getWhatsappCloudToken())
                && isNotBlank(socialProps.getWhatsappPhoneNumberId())
                && isNotBlank(ownerWhatsapp)) {
            try {
                String cleanPhone = ownerWhatsapp.replaceAll("[^0-9]", "");
                if (cleanPhone.startsWith("0")) cleanPhone = "2" + cleanPhone;
                String url = "https://graph.facebook.com/v21.0/" + socialProps.getWhatsappPhoneNumberId() + "/messages";
                restClient.post()
                        .uri(url)
                        .header("Authorization", "Bearer " + socialProps.getWhatsappCloudToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of(
                                "messaging_product", "whatsapp",
                                "to", cleanPhone,
                                "type", "text",
                                "text", Map.of("body", message)
                        ))
                        .retrieve()
                        .toBodilessEntity();
                sent = true;
                log.info("Sent Social Agent WhatsApp Cloud notification to {}", cleanPhone);
            } catch (Exception e) {
                log.warn("WhatsApp Cloud notification failed: {}", e.getMessage());
            }
        }

        // 2. Free Telegram Bot notification (when configured)
        if (isNotBlank(socialProps.getTelegramBotToken()) && isNotBlank(socialProps.getTelegramChatId())) {
            try {
                String url = "https://api.telegram.org/bot" + socialProps.getTelegramBotToken() + "/sendMessage";
                restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("chat_id", socialProps.getTelegramChatId(), "text", message))
                        .retrieve()
                        .toBodilessEntity();
                sent = true;
                log.info("Sent Social Agent Telegram notification");
            } catch (Exception e) {
                log.warn("Telegram notification failed: {}", e.getMessage());
            }
        }

        if (!sent) {
            log.info("Social Agent owner notification logged (configure WHATSAPP_CLOUD_TOKEN or TELEGRAM_BOT_TOKEN for push): {}", message);
        }
    }

    private String buildDashboardLink(String path) {
        String base = appProps.dashboardBaseUrl();
        if (base == null || base.isBlank()) base = "https://refira-dashboard.vercel.app";
        return base.replaceAll("/+$", "") + path;
    }

    private boolean isNotBlank(String s) {
        return s != null && !s.isBlank();
    }
}
