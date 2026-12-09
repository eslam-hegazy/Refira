package com.refira.superadmin.socialagent.publisher;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.superadmin.socialagent.domain.SocialPlatform;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Strategy Pattern registry for multi-platform publishing (Facebook Page, Instagram Business, LinkedIn, TikTok).
 * Supports both AI-generated/uploaded IMAGES and optional user-uploaded VIDEOS.
 */
@Component
public class PlatformPublisherRegistry {

    public record PublishPayload(
            String externalAccountId,
            String accessToken,
            String fullCaption,
            String mediaType,   // IMAGE or VIDEO
            String mediaUrl
    ) {}

    public record PublishResult(
            String externalPostId,
            String externalPostUrl,
            String rawResponse
    ) {}

    public interface PlatformPublisher {
        SocialPlatform platform();
        PublishResult publish(PublishPayload payload) throws Exception;
    }

    private final Map<SocialPlatform, PlatformPublisher> strategies = new LinkedHashMap<>();

    public PlatformPublisherRegistry(ObjectMapper mapper) {
        RestClient rest = RestClient.create();

        // 1. Facebook Page Publisher (supports Image, Video, or Text)
        strategies.put(SocialPlatform.FACEBOOK, new PlatformPublisher() {
            @Override public SocialPlatform platform() { return SocialPlatform.FACEBOOK; }
            @Override public PublishResult publish(PublishPayload p) throws Exception {
                String endpoint;
                Map<String, Object> body = new LinkedHashMap<>();
                body.put("access_token", p.accessToken());
                if ("VIDEO".equalsIgnoreCase(p.mediaType()) && isNotBlank(p.mediaUrl())) {
                    endpoint = "https://graph.facebook.com/v21.0/" + p.externalAccountId() + "/videos";
                    body.put("file_url", p.mediaUrl());
                    body.put("description", p.fullCaption());
                } else if (isNotBlank(p.mediaUrl())) {
                    endpoint = "https://graph.facebook.com/v21.0/" + p.externalAccountId() + "/photos";
                    body.put("url", p.mediaUrl());
                    body.put("caption", p.fullCaption());
                } else {
                    endpoint = "https://graph.facebook.com/v21.0/" + p.externalAccountId() + "/feed";
                    body.put("message", p.fullCaption());
                }
                String raw = rest.post().uri(endpoint).contentType(MediaType.APPLICATION_JSON).body(body).retrieve().body(String.class);
                JsonNode node = mapper.readTree(raw);
                String postId = node.path("post_id").asText(node.path("id").asText(""));
                return new PublishResult(postId, "https://facebook.com/" + postId, raw);
            }
        });

        // 2. Instagram Business Publisher (2-step Container Create -> Media Publish, supports Image & Reels Video)
        strategies.put(SocialPlatform.INSTAGRAM, new PlatformPublisher() {
            @Override public SocialPlatform platform() { return SocialPlatform.INSTAGRAM; }
            @Override public PublishResult publish(PublishPayload p) throws Exception {
                if (!isNotBlank(p.mediaUrl())) {
                    throw new BusinessException(HttpStatus.BAD_REQUEST, "Instagram requires an image or video URL to publish");
                }
                Map<String, Object> createBody = new LinkedHashMap<>();
                createBody.put("caption", p.fullCaption());
                createBody.put("access_token", p.accessToken());
                if ("VIDEO".equalsIgnoreCase(p.mediaType())) {
                    createBody.put("media_type", "REELS");
                    createBody.put("video_url", p.mediaUrl());
                } else {
                    createBody.put("image_url", p.mediaUrl());
                }
                String createRaw = rest.post()
                        .uri("https://graph.facebook.com/v21.0/" + p.externalAccountId() + "/media")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(createBody).retrieve().body(String.class);
                String creationId = mapper.readTree(createRaw).path("id").asText();

                String pubRaw = rest.post()
                        .uri("https://graph.facebook.com/v21.0/" + p.externalAccountId() + "/media_publish")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of("creation_id", creationId, "access_token", p.accessToken()))
                        .retrieve().body(String.class);
                String mediaId = mapper.readTree(pubRaw).path("id").asText(creationId);
                return new PublishResult(mediaId, "https://instagram.com", pubRaw);
            }
        });

        // 3. LinkedIn Publisher (Posts API)
        strategies.put(SocialPlatform.LINKEDIN, new PlatformPublisher() {
            @Override public SocialPlatform platform() { return SocialPlatform.LINKEDIN; }
            @Override public PublishResult publish(PublishPayload p) throws Exception {
                Map<String, Object> body = Map.of(
                        "author", p.externalAccountId(),
                        "commentary", p.fullCaption(),
                        "visibility", "PUBLIC",
                        "distribution", Map.of("feedDistribution", "MAIN_FEED"),
                        "lifecycleState", "PUBLISHED"
                );
                var resp = rest.post()
                        .uri("https://api.linkedin.com/rest/posts")
                        .header("Authorization", "Bearer " + p.accessToken())
                        .header("X-Restli-Protocol-Version", "2.0.0")
                        .header("LinkedIn-Version", "202411")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .toEntity(String.class);
                String postId = resp.getHeaders().getFirst("x-restli-id");
                if (postId == null) postId = "li-published";
                return new PublishResult(postId, "https://www.linkedin.com/feed/update/" + postId, String.valueOf(resp.getBody()));
            }
        });

        // 4. TikTok Content Posting API v2 (PULL_FROM_URL for user-uploaded video or Photo Mode)
        strategies.put(SocialPlatform.TIKTOK, new PlatformPublisher() {
            @Override public SocialPlatform platform() { return SocialPlatform.TIKTOK; }
            @Override public PublishResult publish(PublishPayload p) throws Exception {
                if (!isNotBlank(p.mediaUrl())) {
                    throw new BusinessException(HttpStatus.BAD_REQUEST, "TikTok requires an uploaded video or photo URL");
                }
                Map<String, Object> body = Map.of(
                        "post_info", Map.of("title", p.fullCaption().substring(0, Math.min(150, p.fullCaption().length())), "privacy_level", "SELF_ONLY"),
                        "source_info", Map.of("source", "PULL_FROM_URL", "video_url", p.mediaUrl())
                );
                String raw = rest.post()
                        .uri("https://open.tiktokapis.com/v2/post/publish/video/init/")
                        .header("Authorization", "Bearer " + p.accessToken())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body).retrieve().body(String.class);
                String publishId = mapper.readTree(raw).path("data").path("publish_id").asText("tt-queued");
                return new PublishResult(publishId, "https://www.tiktok.com", raw);
            }
        });
    }

    public PlatformPublisher get(SocialPlatform platform) {
        PlatformPublisher p = strategies.get(platform);
        if (p == null) throw new BusinessException(HttpStatus.BAD_REQUEST, "Unsupported platform: " + platform);
        return p;
    }

    private boolean isNotBlank(String s) { return s != null && !s.isBlank(); }
}
