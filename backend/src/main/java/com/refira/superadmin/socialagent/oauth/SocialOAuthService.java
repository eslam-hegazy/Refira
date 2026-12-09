package com.refira.superadmin.socialagent.oauth;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.dashboard.config.AppProperties;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import com.refira.superadmin.socialagent.crypto.TokenEncryptionService;
import com.refira.superadmin.socialagent.domain.SocialPlatform;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Isolated Super Admin OAuth2 connection manager for Refira's official brand accounts:
 * Facebook Page, Instagram Business (via Meta Graph), LinkedIn, and TikTok.
 * Uses HMAC-signed 10-minute state nonces (CSRF protection), AES-256-GCM token encryption,
 * and an automated daily background token-refresh scheduler.
 */
@Service
public class SocialOAuthService {

    private static final Logger log = LoggerFactory.getLogger(SocialOAuthService.class);
    private static final long STATE_TTL_SECONDS = 600L;

    public record BrandAccountView(
            Long id,
            String platform,
            String externalAccountId,
            String accountName,
            String accountHandle,
            String avatarUrl,
            String status,
            Instant tokenExpiresAt,
            Instant lastRefreshedAt,
            String lastError,
            boolean configured
    ) {}

    private final SocialAgentProperties socialProps;
    private final AppProperties appProps;
    private final TokenEncryptionService crypto;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final RestClient restClient;

    public SocialOAuthService(SocialAgentProperties socialProps,
                              AppProperties appProps,
                              TokenEncryptionService crypto,
                              JdbcTemplate jdbc,
                              ObjectMapper mapper) {
        this.socialProps = socialProps;
        this.appProps = appProps;
        this.crypto = crypto;
        this.jdbc = jdbc;
        this.mapper = mapper;
        this.restClient = RestClient.create();
    }

    public Map<String, Boolean> getPlatformConfigurationStatus() {
        Map<String, Boolean> map = new LinkedHashMap<>();
        boolean metaReady = isNotBlank(socialProps.getMetaAppId()) && isNotBlank(socialProps.getMetaAppSecret());
        map.put("FACEBOOK", metaReady);
        map.put("INSTAGRAM", metaReady);
        map.put("LINKEDIN", isNotBlank(socialProps.getLinkedinClientId()) && isNotBlank(socialProps.getLinkedinClientSecret()));
        map.put("TIKTOK", isNotBlank(socialProps.getTiktokClientKey()) && isNotBlank(socialProps.getTiktokClientSecret()));
        return map;
    }

    @Transactional(readOnly = true)
    public List<BrandAccountView> listConnectedAccounts() {
        Map<String, Boolean> cfg = getPlatformConfigurationStatus();
        return jdbc.query(
                "SELECT id, platform, external_account_id, account_name, account_handle, avatar_url, status, token_expires_at, last_refreshed_at, last_error " +
                        "FROM social_brand_accounts ORDER BY created_at DESC",
                (rs, idx) -> {
                    String plat = rs.getString("platform");
                    Timestamp exp = rs.getTimestamp("token_expires_at");
                    Timestamp ref = rs.getTimestamp("last_refreshed_at");
                    return new BrandAccountView(
                            rs.getLong("id"),
                            plat,
                            rs.getString("external_account_id"),
                            rs.getString("account_name"),
                            rs.getString("account_handle"),
                            rs.getString("avatar_url"),
                            rs.getString("status"),
                            exp != null ? exp.toInstant() : null,
                            ref != null ? ref.toInstant() : null,
                            rs.getString("last_error"),
                            cfg.getOrDefault(plat, false)
                    );
                }
        );
    }

    public String buildAuthorizeUrl(SocialPlatform platform, Long superAdminUserId) {
        String state = signState(platform.name(), superAdminUserId);
        String callback = buildCallbackUrl(platform);

        return switch (platform) {
            case FACEBOOK, INSTAGRAM -> {
                requireConfigured(socialProps.getMetaAppId(), socialProps.getMetaAppSecret(), "META_APP_ID / META_APP_SECRET");
                String scopes = platform == SocialPlatform.INSTAGRAM
                        ? "pages_show_list,pages_read_engagement,instagram_basic,instagram_content_publish"
                        : "pages_show_list,pages_read_engagement,pages_manage_posts";
                yield UriComponentsBuilder.fromUriString("https://www.facebook.com/v21.0/dialog/oauth")
                        .queryParam("client_id", socialProps.getMetaAppId())
                        .queryParam("redirect_uri", callback)
                        .queryParam("state", state)
                        .queryParam("scope", scopes)
                        .queryParam("response_type", "code")
                        .build(true).toUriString();
            }
            case LINKEDIN -> {
                requireConfigured(socialProps.getLinkedinClientId(), socialProps.getLinkedinClientSecret(), "LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET");
                yield UriComponentsBuilder.fromUriString("https://www.linkedin.com/oauth/v2/authorization")
                        .queryParam("response_type", "code")
                        .queryParam("client_id", socialProps.getLinkedinClientId())
                        .queryParam("redirect_uri", callback)
                        .queryParam("state", state)
                        .queryParam("scope", "openid profile email w_member_social")
                        .build(true).toUriString();
            }
            case TIKTOK -> {
                requireConfigured(socialProps.getTiktokClientKey(), socialProps.getTiktokClientSecret(), "TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET");
                yield UriComponentsBuilder.fromUriString("https://www.tiktok.com/v2/auth/authorize/")
                        .queryParam("client_key", socialProps.getTiktokClientKey())
                        .queryParam("redirect_uri", callback)
                        .queryParam("state", state)
                        .queryParam("scope", "user.info.basic,video.publish,video.upload")
                        .queryParam("response_type", "code")
                        .build(true).toUriString();
            }
        };
    }

    @Transactional
    public String handleCallback(SocialPlatform platform, String code, String state) {
        Long superAdminUserId = verifyState(platform.name(), state);
        String callback = buildCallbackUrl(platform);

        switch (platform) {
            case FACEBOOK, INSTAGRAM -> exchangeMetaCode(platform, code, callback, superAdminUserId);
            case LINKEDIN -> exchangeLinkedInCode(code, callback, superAdminUserId);
            case TIKTOK -> exchangeTikTokCode(code, callback, superAdminUserId);
        }

        String dashboardBase = appProps.dashboardBaseUrl() != null ? appProps.dashboardBaseUrl().replaceAll("/+$", "") : "https://refira-dashboard.vercel.app";
        return dashboardBase + "/admin/social-agent?connected=" + platform.name();
    }

    @Transactional
    public void disconnect(Long accountId) {
        int deleted = jdbc.update("DELETE FROM social_brand_accounts WHERE id = ?", accountId);
        if (deleted == 0) {
            throw new BusinessException(HttpStatus.NOT_FOUND, "Connected brand account not found");
        }
    }

    /** Daily background scheduler: refreshes OAuth2 tokens expiring within 10 days. */
    @Scheduled(cron = "0 0 4 * * *")
    @Transactional
    public void refreshExpiringTokens() {
        Instant threshold = Instant.now().plus(10, ChronoUnit.DAYS);
        List<Map<String, Object>> expiring = jdbc.queryForList(
                "SELECT id, platform, access_token_enc, refresh_token_enc FROM social_brand_accounts " +
                        "WHERE status = 'ACTIVE' AND token_expires_at IS NOT NULL AND token_expires_at < ?",
                Timestamp.from(threshold)
        );
        for (Map<String, Object> row : expiring) {
            Long id = ((Number) row.get("id")).longValue();
            String platform = (String) row.get("platform");
            try {
                refreshSingleAccount(id, platform, (String) row.get("access_token_enc"), (String) row.get("refresh_token_enc"));
            } catch (Exception e) {
                log.warn("Token refresh failed for account #{} ({}): {}", id, platform, e.getMessage());
                jdbc.update("UPDATE social_brand_accounts SET status = 'ERROR', last_error = ? WHERE id = ?",
                        truncate(e.getMessage(), 480), id);
            }
        }
    }

    private void refreshSingleAccount(Long id, String platform, String accessEnc, String refreshEnc) throws Exception {
        if (("FACEBOOK".equals(platform) || "INSTAGRAM".equals(platform)) && isNotBlank(socialProps.getMetaAppId())) {
            String currentToken = crypto.decrypt(accessEnc);
            String url = UriComponentsBuilder.fromUriString("https://graph.facebook.com/v21.0/oauth/access_token")
                    .queryParam("grant_type", "fb_exchange_token")
                    .queryParam("client_id", socialProps.getMetaAppId())
                    .queryParam("client_secret", socialProps.getMetaAppSecret())
                    .queryParam("fb_exchange_token", currentToken)
                    .toUriString();
            JsonNode res = mapper.readTree(restClient.get().uri(url).retrieve().body(String.class));
            String nextToken = res.path("access_token").asText();
            long expiresIn = res.path("expires_in").asLong(5184000L);
            if (isNotBlank(nextToken)) {
                jdbc.update(
                        "UPDATE social_brand_accounts SET access_token_enc = ?, token_expires_at = ?, last_refreshed_at = ?, status = 'ACTIVE', last_error = NULL WHERE id = ?",
                        crypto.encrypt(nextToken), Timestamp.from(Instant.now().plusSeconds(expiresIn)), Timestamp.from(Instant.now()), id
                );
            }
        } else if ("TIKTOK".equals(platform) && isNotBlank(refreshEnc)) {
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("client_key", socialProps.getTiktokClientKey());
            form.add("client_secret", socialProps.getTiktokClientSecret());
            form.add("grant_type", "refresh_token");
            form.add("refresh_token", crypto.decrypt(refreshEnc));
            JsonNode res = mapper.readTree(restClient.post()
                    .uri("https://open.tiktokapis.com/v2/oauth/token/")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(String.class));
            String nextAccess = res.path("access_token").asText();
            String nextRefresh = res.path("refresh_token").asText(null);
            long expiresIn = res.path("expires_in").asLong(86400L);
            if (isNotBlank(nextAccess)) {
                jdbc.update(
                        "UPDATE social_brand_accounts SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc), token_expires_at = ?, last_refreshed_at = ?, status = 'ACTIVE', last_error = NULL WHERE id = ?",
                        crypto.encrypt(nextAccess), nextRefresh != null ? crypto.encrypt(nextRefresh) : null,
                        Timestamp.from(Instant.now().plusSeconds(expiresIn)), Timestamp.from(Instant.now()), id
                );
            }
        }
    }

    private void exchangeMetaCode(SocialPlatform platform, String code, String callback, Long userId) {
        try {
            String tokenUrl = UriComponentsBuilder.fromUriString("https://graph.facebook.com/v21.0/oauth/access_token")
                    .queryParam("client_id", socialProps.getMetaAppId())
                    .queryParam("redirect_uri", callback)
                    .queryParam("client_secret", socialProps.getMetaAppSecret())
                    .queryParam("code", code)
                    .toUriString();
            JsonNode shortRes = mapper.readTree(restClient.get().uri(tokenUrl).retrieve().body(String.class));
            String userToken = shortRes.path("access_token").asText();

            // Exchange for 60-day long-lived user token
            String llUrl = UriComponentsBuilder.fromUriString("https://graph.facebook.com/v21.0/oauth/access_token")
                    .queryParam("grant_type", "fb_exchange_token")
                    .queryParam("client_id", socialProps.getMetaAppId())
                    .queryParam("client_secret", socialProps.getMetaAppSecret())
                    .queryParam("fb_exchange_token", userToken)
                    .toUriString();
            JsonNode llRes = mapper.readTree(restClient.get().uri(llUrl).retrieve().body(String.class));
            String longUserToken = llRes.path("access_token").asText(userToken);
            long expiresIn = llRes.path("expires_in").asLong(5184000L);

            // Fetch managed Facebook Pages + linked Instagram Business account
            String pagesUrl = "https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name}&access_token=" + longUserToken;
            JsonNode pages = mapper.readTree(restClient.get().uri(pagesUrl).retrieve().body(String.class)).path("data");
            if (!pages.isArray() || pages.isEmpty()) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "No Facebook Pages found on this Meta account");
            }
            JsonNode firstPage = pages.get(0);
            String pageToken = firstPage.path("access_token").asText(longUserToken);

            if (platform == SocialPlatform.INSTAGRAM) {
                JsonNode ig = firstPage.path("instagram_business_account");
                if (ig.isMissingNode() || ig.path("id").asText("").isBlank()) {
                    throw new BusinessException(HttpStatus.BAD_REQUEST, "No Instagram Business account linked to your Facebook Page");
                }
                upsertAccount(SocialPlatform.INSTAGRAM, ig.path("id").asText(),
                        ig.path("name").asText(ig.path("username").asText("Refira Instagram")),
                        "@" + ig.path("username").asText(""), pageToken, null,
                        Instant.now().plusSeconds(expiresIn), userId);
            } else {
                upsertAccount(SocialPlatform.FACEBOOK, firstPage.path("id").asText(),
                        firstPage.path("name").asText("Refira Facebook Page"),
                        null, pageToken, null,
                        Instant.now().plusSeconds(expiresIn), userId);
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(HttpStatus.BAD_GATEWAY, "Meta OAuth exchange failed: " + e.getMessage());
        }
    }

    private void exchangeLinkedInCode(String code, String callback, Long userId) {
        try {
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("grant_type", "authorization_code");
            form.add("code", code);
            form.add("redirect_uri", callback);
            form.add("client_id", socialProps.getLinkedinClientId());
            form.add("client_secret", socialProps.getLinkedinClientSecret());
            JsonNode tok = mapper.readTree(restClient.post()
                    .uri("https://www.linkedin.com/oauth/v2/accessToken")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(String.class));
            String access = tok.path("access_token").asText();
            long expiresIn = tok.path("expires_in").asLong(5184000L);
            JsonNode me = mapper.readTree(restClient.get()
                    .uri("https://api.linkedin.com/v2/userinfo")
                    .header("Authorization", "Bearer " + access)
                    .retrieve().body(String.class));
            String sub = me.path("sub").asText();
            upsertAccount(SocialPlatform.LINKEDIN, "urn:li:person:" + sub,
                    me.path("name").asText("Refira LinkedIn"), me.path("email").asText(null),
                    access, tok.path("refresh_token").asText(null),
                    Instant.now().plusSeconds(expiresIn), userId);
        } catch (Exception e) {
            throw new BusinessException(HttpStatus.BAD_GATEWAY, "LinkedIn OAuth exchange failed: " + e.getMessage());
        }
    }

    private void exchangeTikTokCode(String code, String callback, Long userId) {
        try {
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("client_key", socialProps.getTiktokClientKey());
            form.add("client_secret", socialProps.getTiktokClientSecret());
            form.add("code", code);
            form.add("grant_type", "authorization_code");
            form.add("redirect_uri", callback);
            JsonNode tok = mapper.readTree(restClient.post()
                    .uri("https://open.tiktokapis.com/v2/oauth/token/")
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(form).retrieve().body(String.class));
            String access = tok.path("access_token").asText();
            String openId = tok.path("open_id").asText();
            long expiresIn = tok.path("expires_in").asLong(86400L);
            upsertAccount(SocialPlatform.TIKTOK, openId, "Refira TikTok", null,
                    access, tok.path("refresh_token").asText(null),
                    Instant.now().plusSeconds(expiresIn), userId);
        } catch (Exception e) {
            throw new BusinessException(HttpStatus.BAD_GATEWAY, "TikTok OAuth exchange failed: " + e.getMessage());
        }
    }

    private void upsertAccount(SocialPlatform platform, String extId, String name, String handle,
                               String accessToken, String refreshToken, Instant expiresAt, Long userId) {
        List<Long> existing = jdbc.queryForList(
                "SELECT id FROM social_brand_accounts WHERE platform = ? AND external_account_id = ?",
                Long.class, platform.name(), extId
        );
        if (existing.isEmpty()) {
            jdbc.update(
                    "INSERT INTO social_brand_accounts (platform, external_account_id, account_name, account_handle, access_token_enc, refresh_token_enc, token_expires_at, status, last_refreshed_at, connected_by_user_id) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)",
                    platform.name(), extId, name, handle, crypto.encrypt(accessToken),
                    refreshToken != null ? crypto.encrypt(refreshToken) : null,
                    Timestamp.from(expiresAt), Timestamp.from(Instant.now()), userId
            );
        } else {
            jdbc.update(
                    "UPDATE social_brand_accounts SET account_name = ?, account_handle = ?, access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc), token_expires_at = ?, status = 'ACTIVE', last_refreshed_at = ?, last_error = NULL WHERE id = ?",
                    name, handle, crypto.encrypt(accessToken),
                    refreshToken != null ? crypto.encrypt(refreshToken) : null,
                    Timestamp.from(expiresAt), Timestamp.from(Instant.now()), existing.getFirst()
            );
        }
    }

    private String buildCallbackUrl(SocialPlatform platform) {
        String apiBase = appProps.dashboardMediaBaseUrl();
        if (apiBase == null || apiBase.isBlank()) apiBase = "https://refira-production.up.railway.app";
        return apiBase.replaceAll("/+$", "") + "/api/v1/super-admin/social-agent/oauth/" + platform.name().toLowerCase() + "/callback";
    }

    private String signState(String platform, Long userId) {
        String payload = platform + ":" + userId + ":" + Instant.now().getEpochSecond();
        String sig = hmacHex(payload);
        return Base64.getUrlEncoder().withoutPadding().encodeToString((payload + ":" + sig).getBytes(StandardCharsets.UTF_8));
    }

    private Long verifyState(String expectedPlatform, String encodedState) {
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(encodedState), StandardCharsets.UTF_8);
            String[] parts = decoded.split(":");
            if (parts.length != 4) throw new IllegalArgumentException("Bad state");
            String payload = parts[0] + ":" + parts[1] + ":" + parts[2];
            if (!expectedPlatform.equals(parts[0])) throw new IllegalArgumentException("Platform mismatch");
            if (!hmacHex(payload).equals(parts[3])) throw new IllegalArgumentException("Invalid state signature");
            long issued = Long.parseLong(parts[2]);
            if (Math.abs(Instant.now().getEpochSecond() - issued) > STATE_TTL_SECONDS) {
                throw new IllegalArgumentException("OAuth state expired");
            }
            return Long.parseLong(parts[1]);
        } catch (Exception e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Invalid or expired OAuth state parameter");
        }
    }

    private String hmacHex(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(appProps.jwt().secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : raw) sb.append(String.format("%02x", b));
            return sb.toString();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private void requireConfigured(String id, String secret, String envNames) {
        if (!isNotBlank(id) || !isNotBlank(secret)) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    "OAuth credentials not configured yet. Please add " + envNames + " in Railway environment variables.");
        }
    }

    private boolean isNotBlank(String s) { return s != null && !s.isBlank(); }
    private String truncate(String s, int max) { return s == null ? null : (s.length() <= max ? s : s.substring(0, max)); }
}
