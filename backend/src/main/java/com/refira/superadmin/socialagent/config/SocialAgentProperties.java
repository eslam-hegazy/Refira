package com.refira.superadmin.socialagent.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "refira.social-agent")
public class SocialAgentProperties {

    private String geminiApiKey = "";
    private String geminiModel = "gemini-2.5-flash";
    private String geminiImageModel = "gemini-2.5-flash-image";
    private String tokenEncryptionKey = "";
    private String metaAppId = "";
    private String metaAppSecret = "";
    private String linkedinClientId = "";
    private String linkedinClientSecret = "";
    private String tiktokClientKey = "";
    private String tiktokClientSecret = "";
    private String telegramBotToken = "";
    private String telegramChatId = "";
    private String whatsappCloudToken = "";
    private String whatsappPhoneNumberId = "";

    public String getGeminiApiKey() { return geminiApiKey; }
    public void setGeminiApiKey(String geminiApiKey) { this.geminiApiKey = geminiApiKey; }
    public String getGeminiModel() { return geminiModel; }
    public void setGeminiModel(String geminiModel) { this.geminiModel = geminiModel; }
    public String getGeminiImageModel() { return geminiImageModel; }
    public void setGeminiImageModel(String geminiImageModel) { this.geminiImageModel = geminiImageModel; }
    public String getTokenEncryptionKey() { return tokenEncryptionKey; }
    public void setTokenEncryptionKey(String tokenEncryptionKey) { this.tokenEncryptionKey = tokenEncryptionKey; }
    public String getMetaAppId() { return metaAppId; }
    public void setMetaAppId(String metaAppId) { this.metaAppId = metaAppId; }
    public String getMetaAppSecret() { return metaAppSecret; }
    public void setMetaAppSecret(String metaAppSecret) { this.metaAppSecret = metaAppSecret; }
    public String getLinkedinClientId() { return linkedinClientId; }
    public void setLinkedinClientId(String linkedinClientId) { this.linkedinClientId = linkedinClientId; }
    public String getLinkedinClientSecret() { return linkedinClientSecret; }
    public void setLinkedinClientSecret(String linkedinClientSecret) { this.linkedinClientSecret = linkedinClientSecret; }
    public String getTiktokClientKey() { return tiktokClientKey; }
    public void setTiktokClientKey(String tiktokClientKey) { this.tiktokClientKey = tiktokClientKey; }
    public String getTiktokClientSecret() { return tiktokClientSecret; }
    public void setTiktokClientSecret(String tiktokClientSecret) { this.tiktokClientSecret = tiktokClientSecret; }
    public String getTelegramBotToken() { return telegramBotToken; }
    public void setTelegramBotToken(String telegramBotToken) { this.telegramBotToken = telegramBotToken; }
    public String getTelegramChatId() { return telegramChatId; }
    public void setTelegramChatId(String telegramChatId) { this.telegramChatId = telegramChatId; }
    public String getWhatsappCloudToken() { return whatsappCloudToken; }
    public void setWhatsappCloudToken(String whatsappCloudToken) { this.whatsappCloudToken = whatsappCloudToken; }
    public String getWhatsappPhoneNumberId() { return whatsappPhoneNumberId; }
    public void setWhatsappPhoneNumberId(String whatsappPhoneNumberId) { this.whatsappPhoneNumberId = whatsappPhoneNumberId; }
}
