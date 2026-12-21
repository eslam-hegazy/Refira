package com.refira.dashboard.common.notify;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.clinic.repository.ClinicRepository;
import com.refira.dashboard.common.util.CryptoUtil;
import com.refira.dashboard.security.Role;
import com.refira.dashboard.user.entity.User;
import com.refira.dashboard.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * 100% Free Telegram Bot notification service for Doctors, Clinics, Bloggers, and Super Admins.
 * Uses One-Click Deep Link (https://t.me/<bot>?start=LINK_<token>) + Webhook to capture chat_id automatically.
 */
@Service
public class TelegramBotService {

    private static final Logger log = LoggerFactory.getLogger(TelegramBotService.class);

    public record TelegramStatusView(
            boolean configured,
            String botUsername,
            boolean linked,
            String telegramUsername,
            String linkUrl
    ) {}

    private final UserRepository userRepository;
    private final ClinicRepository clinicRepository;
    private final ObjectMapper objectMapper;
    private final String botToken;
    private final String botUsername;
    private final HttpClient httpClient;

    public TelegramBotService(UserRepository userRepository,
                              ClinicRepository clinicRepository,
                              ObjectMapper objectMapper,
                              @Value("${TELEGRAM_BOT_TOKEN:}") String botToken,
                              @Value("${TELEGRAM_BOT_USERNAME:}") String botUsername) {
        this.userRepository = userRepository;
        this.clinicRepository = clinicRepository;
        this.objectMapper = objectMapper;
        this.botToken = botToken != null ? botToken.trim() : "";
        this.botUsername = botUsername != null ? botUsername.trim().replaceFirst("^@", "") : "";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    public boolean isConfigured() {
        return !botToken.isBlank() && !botUsername.isBlank();
    }

    @Transactional
    public TelegramStatusView getStatusForUser(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null) {
            return new TelegramStatusView(isConfigured(), botUsername, false, null, null);
        }
        String token = user.getTelegramLinkToken();
        if (token == null || token.isBlank()) {
            token = CryptoUtil.randomUrlSafeToken(20);
            user.setTelegramLinkToken(token);
            userRepository.save(user);
        }
        String linkUrl = isConfigured()
                ? "https://t.me/" + botUsername + "?start=LINK_" + token
                : null;
        boolean linked = user.getTelegramChatId() != null && !user.getTelegramChatId().isBlank();
        return new TelegramStatusView(isConfigured(), botUsername, linked, user.getTelegramUsername(), linkUrl);
    }

    @Transactional
    public void unlinkUser(Long userId) {
        userRepository.findById(userId).ifPresent(u -> {
            u.setTelegramChatId(null);
            u.setTelegramUsername(null);
            u.setTelegramLinkToken(CryptoUtil.randomUrlSafeToken(20));
            userRepository.save(u);
        });
    }

    @Transactional(readOnly = true)
    public boolean sendTestToUser(Long userId) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || user.getTelegramChatId() == null || user.getTelegramChatId().isBlank()) {
            return false;
        }
        sendMessageSync(
                user.getTelegramChatId(),
                "✅ <b>إشعار تجريبي من ريفيرا (Refira)</b>\nمرحباً " + escapeHtml(user.getFullName()) + " — تم ربط حسابك بنجاح وستصلك التنبيهات هنا فوراً!"
        );
        return true;
    }

    /** Handles incoming Telegram webhook updates (especially /start LINK_<token>). */
    @Transactional
    public void handleWebhookUpdate(JsonNode update) {
        if (update == null) return;
        JsonNode message = update.path("message");
        if (message.isMissingNode()) return;

        String text = message.path("text").asText("").trim();
        String chatId = message.path("chat").path("id").asText("").trim();
        String username = message.path("from").path("username").asText("").trim();

        if (chatId.isBlank()) return;

        if (text.startsWith("/start LINK_")) {
            String token = text.substring("/start LINK_".length()).trim();
            var userOpt = userRepository.findByTelegramLinkToken(token);
            if (userOpt.isPresent()) {
                User user = userOpt.get();
                user.setTelegramChatId(chatId);
                user.setTelegramUsername(!username.isBlank() ? username : null);
                user.setTelegramLinkToken(CryptoUtil.randomUrlSafeToken(20)); // rotate after linking
                userRepository.save(user);
                sendMessageAsync(
                        chatId,
                        "✅ <b>تم ربط حسابك في ريفيرا (Refira) بنجاح!</b>\n"
                                + "👤 الحساب: " + escapeHtml(user.getFullName()) + "\n"
                                + "🔔 ستصلك إشعارات الحجوزات الجديدة والتنبيهات هنا فوراً."
                );
            } else {
                sendMessageAsync(
                        chatId,
                        "⚠️ رابط الربط غير صالح أو منتهي الصلاحية. يرجى فتح لوحة تحكم ريفيرا والضغط على زر ربط تليجرام مرة أخرى."
                );
            }
        } else if (text.equals("/start")) {
            sendMessageAsync(
                    chatId,
                    "👋 أهلاً بك في بوت إشعارات <b>ريفيرا (Refira)</b>!\nلربط حسابك وتلقي الإشعارات، اضغط على زر <b>ربط تليجرام</b> من داخل لوحة التحكم الخاصة بك."
            );
        }
    }

    public void notifyClinicOwnerAsync(Long clinicId, String htmlText) {
        if (!isConfigured() || clinicId == null) return;
        clinicRepository.findById(clinicId).ifPresent(clinic -> {
            if (clinic.getOwnerUserId() != null) {
                notifyUserAsync(clinic.getOwnerUserId(), htmlText);
            }
        });
    }

    public void notifyUserAsync(Long userId, String htmlText) {
        if (!isConfigured() || userId == null) return;
        userRepository.findById(userId).ifPresent(u -> {
            if (u.getTelegramChatId() != null && !u.getTelegramChatId().isBlank()) {
                sendMessageAsync(u.getTelegramChatId(), htmlText);
            }
        });
    }

    public void notifySuperAdminsAsync(String htmlText) {
        if (!isConfigured()) return;
        List<User> admins = userRepository.findByRoleAndTelegramChatIdIsNotNullAndDeletedAtIsNull(Role.SUPER_ADMIN);
        for (User admin : admins) {
            if (admin.getTelegramChatId() != null && !admin.getTelegramChatId().isBlank()) {
                sendMessageAsync(admin.getTelegramChatId(), htmlText);
            }
        }
    }

    private void sendMessageAsync(String chatId, String htmlText) {
        if (!isConfigured() || chatId == null || chatId.isBlank()) return;
        CompletableFuture.runAsync(() -> sendMessageSync(chatId, htmlText));
    }

    private void sendMessageSync(String chatId, String htmlText) {
        if (!isConfigured() || chatId == null || chatId.isBlank()) return;
        try {
            String url = "https://api.telegram.org/bot" + botToken + "/sendMessage";
            String payload = objectMapper.writeValueAsString(Map.of(
                    "chat_id", chatId,
                    "text", htmlText,
                    "parse_mode", "HTML",
                    "disable_web_page_preview", true
            ));
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                log.warn("Telegram sendMessage failed HTTP {}: {}", resp.statusCode(), resp.body());
            }
        } catch (Exception ex) {
            log.warn("Telegram notification error: {}", ex.getMessage());
        }
    }

    public static String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
