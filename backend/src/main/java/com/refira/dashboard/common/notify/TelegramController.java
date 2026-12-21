package com.refira.dashboard.common.notify;

import com.fasterxml.jackson.databind.JsonNode;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class TelegramController {

    private final TelegramBotService telegramBotService;

    public TelegramController(TelegramBotService telegramBotService) {
        this.telegramBotService = telegramBotService;
    }

    @GetMapping("/api/v1/telegram/status")
    public ApiResponse<TelegramBotService.TelegramStatusView> status(@AuthenticationPrincipal AuthenticatedUser user) {
        return ApiResponse.ok(telegramBotService.getStatusForUser(user.userId()));
    }

    @DeleteMapping("/api/v1/telegram/unlink")
    public ApiResponse<Void> unlink(@AuthenticationPrincipal AuthenticatedUser user) {
        telegramBotService.unlinkUser(user.userId());
        return ApiResponse.ok("Telegram unlinked", null);
    }

    @PostMapping("/api/v1/telegram/test")
    public ApiResponse<Void> test(@AuthenticationPrincipal AuthenticatedUser user) {
        boolean sent = telegramBotService.sendTestToUser(user.userId());
        if (!sent) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Telegram account is not linked yet");
        }
        return ApiResponse.ok("Test Telegram notification sent", null);
    }

    /** Public webhook endpoint called by Telegram servers when users click /start LINK_<token>. */
    @PostMapping("/api/v1/public/telegram/webhook")
    public ApiResponse<Void> webhook(@RequestBody JsonNode update) {
        telegramBotService.handleWebhookUpdate(update);
        return ApiResponse.ok("OK", null);
    }
}
