package com.refira.superadmin.socialagent.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.*;

/**
 * Single-shot Multimodal Gemini 2.5 Flash client with:
 * - thinkingBudget = 0 (minimum token cost)
 * - Strict Structured JSON Output (Media Buyer + Content Creator + Art Director in 1 call)
 * - Optional AI Image Generation via Gemini Image model (same GEMINI_API_KEY)
 * - Built-in exponential backoff retry (3 attempts) for API resilience
 */
@Service
public class GeminiMarketingClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiMarketingClient.class);
    private static final String GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

    public record InlineMediaPart(String mimeType, byte[] data) {}

    public record GeneratedPost(
            String platform,
            String audienceSegment,
            int dayOffset,
            String peakTimeCairo,
            String mediaBuyerReason,
            String hook,
            String captionBody,
            String callToAction,
            String hashtags,
            Integer matchedImageIndex,
            String visualDirection
    ) {}

    public record WeeklyPlanResult(
            String strategySummary,
            List<GeneratedPost> posts,
            Integer promptTokens,
            Integer outputTokens
    ) {}

    public record GeneratedImage(byte[] bytes, String mimeType) {}

    private final SocialAgentProperties props;
    private final ObjectMapper mapper;
    private final RestClient restClient;

    public GeminiMarketingClient(SocialAgentProperties props, ObjectMapper mapper) {
        this.props = props;
        this.mapper = mapper;
        this.restClient = RestClient.create();
    }

    public WeeklyPlanResult generateWeeklyPlan(String systemPrompt,
                                               String userPrompt,
                                               InlineMediaPart voiceNote,
                                               List<InlineMediaPart> resizedImages) {
        requireApiKey();
        List<Map<String, Object>> parts = new ArrayList<>();
        parts.add(Map.of("text", userPrompt));

        if (voiceNote != null && voiceNote.data() != null && voiceNote.data().length > 0) {
            parts.add(Map.of("inline_data", Map.of(
                    "mime_type", voiceNote.mimeType(),
                    "data", Base64.getEncoder().encodeToString(voiceNote.data())
            )));
        }
        if (resizedImages != null) {
            for (int i = 0; i < resizedImages.size(); i++) {
                InlineMediaPart img = resizedImages.get(i);
                parts.add(Map.of("text", "Attached Image #" + i + " (reference this index in matchedImageIndex if selected):"));
                parts.add(Map.of("inline_data", Map.of(
                        "mime_type", img.mimeType(),
                        "data", Base64.getEncoder().encodeToString(img.data())
                )));
            }
        }

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("system_instruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
        body.put("contents", List.of(Map.of("role", "user", "parts", parts)));
        body.put("generationConfig", Map.of(
                "temperature", 0.7,
                "responseMimeType", "application/json",
                "thinkingConfig", Map.of("thinkingBudget", 0),
                "responseSchema", buildResponseSchema()
        ));

        String url = GEMINI_BASE + props.getGeminiModel() + ":generateContent?key=" + props.getGeminiApiKey();
        JsonNode root = postWithRetry(url, body);

        try {
            String jsonText = root.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText();
            if (jsonText == null || jsonText.isBlank()) {
                throw new BusinessException(HttpStatus.BAD_GATEWAY, "Gemini returned an empty marketing plan");
            }
            JsonNode plan = mapper.readTree(jsonText);
            String summary = plan.path("strategySummary").asText("");
            List<GeneratedPost> posts = new ArrayList<>();
            for (JsonNode p : plan.path("posts")) {
                Integer matchedIdx = p.hasNonNull("matchedImageIndex") && p.get("matchedImageIndex").asInt(-1) >= 0
                        ? p.get("matchedImageIndex").asInt()
                        : null;
                posts.add(new GeneratedPost(
                        p.path("platform").asText("FACEBOOK").toUpperCase(),
                        p.path("audienceSegment").asText("PATIENTS").toUpperCase(),
                        Math.max(0, Math.min(6, p.path("dayOffset").asInt(0))),
                        p.path("peakTimeCairo").asText("20:00"),
                        p.path("mediaBuyerReason").asText(""),
                        p.path("hook").asText(""),
                        p.path("captionBody").asText(""),
                        p.path("callToAction").asText(""),
                        p.path("hashtags").asText(""),
                        matchedIdx,
                        p.path("visualDirection").asText("")
                ));
            }
            JsonNode usage = root.path("usageMetadata");
            Integer promptTokens = usage.hasNonNull("promptTokenCount") ? usage.get("promptTokenCount").asInt() : null;
            Integer outputTokens = usage.hasNonNull("candidatesTokenCount") ? usage.get("candidatesTokenCount").asInt() : null;
            return new WeeklyPlanResult(summary, posts, promptTokens, outputTokens);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse Gemini weekly plan JSON", e);
            throw new BusinessException(HttpStatus.BAD_GATEWAY, "Failed to parse AI weekly plan response");
        }
    }

    /** Generates a clean commercial marketing image using Gemini Image model (same GEMINI_API_KEY). */
    public Optional<GeneratedImage> generateMarketingImage(String visualDirection, String brandColors) {
        if (props.getGeminiApiKey() == null || props.getGeminiApiKey().isBlank()) {
            return Optional.empty();
        }
        String prompt = "Create a high-end, clean commercial social media marketing photo (no watermarks, no messy text) " +
                "for a medical/aesthetic healthcare platform in Egypt. Brand palette accents: " + brandColors + ". " +
                "Art direction: " + visualDirection;
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of("responseModalities", List.of("IMAGE", "TEXT"))
        );
        String url = GEMINI_BASE + props.getGeminiImageModel() + ":generateContent?key=" + props.getGeminiApiKey();
        try {
            JsonNode root = postWithRetry(url, body);
            for (JsonNode part : root.path("candidates").path(0).path("content").path("parts")) {
                JsonNode inline = part.has("inlineData") ? part.get("inlineData") : part.get("inline_data");
                if (inline != null && inline.hasNonNull("data")) {
                    String mime = inline.hasNonNull("mimeType") ? inline.get("mimeType").asText()
                            : inline.path("mime_type").asText("image/png");
                    byte[] imgBytes = Base64.getDecoder().decode(inline.get("data").asText());
                    return Optional.of(new GeneratedImage(imgBytes, mime));
                }
            }
        } catch (Exception e) {
            log.warn("AI image generation skipped/failed for prompt: {}", e.getMessage());
        }
        return Optional.empty();
    }

    private JsonNode postWithRetry(String url, Map<String, Object> body) {
        Exception lastErr = null;
        for (int attempt = 1; attempt <= 3; attempt++) {
            try {
                String raw = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
                return mapper.readTree(raw);
            } catch (Exception e) {
                lastErr = e;
                log.warn("Gemini API attempt {}/3 failed: {}", attempt, e.getMessage());
                if (attempt < 3) {
                    try {
                        Thread.sleep(800L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        break;
                    }
                }
            }
        }
        throw new BusinessException(HttpStatus.BAD_GATEWAY,
                "Gemini API request failed after retries: " + (lastErr != null ? lastErr.getMessage() : "unknown error"));
    }

    private void requireApiKey() {
        if (props.getGeminiApiKey() == null || props.getGeminiApiKey().isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    "GEMINI_API_KEY is not configured yet. Please add GEMINI_API_KEY in Railway environment variables.");
        }
    }

    private Map<String, Object> buildResponseSchema() {
        Map<String, Object> postProps = new LinkedHashMap<>();
        postProps.put("platform", Map.of("type", "STRING", "enum", List.of("FACEBOOK", "INSTAGRAM", "LINKEDIN", "TIKTOK")));
        postProps.put("audienceSegment", Map.of("type", "STRING", "enum", List.of("PATIENTS", "DOCTORS", "BLOGGERS")));
        postProps.put("dayOffset", Map.of("type", "INTEGER"));
        postProps.put("peakTimeCairo", Map.of("type", "STRING"));
        postProps.put("mediaBuyerReason", Map.of("type", "STRING"));
        postProps.put("hook", Map.of("type", "STRING"));
        postProps.put("captionBody", Map.of("type", "STRING"));
        postProps.put("callToAction", Map.of("type", "STRING"));
        postProps.put("hashtags", Map.of("type", "STRING"));
        postProps.put("matchedImageIndex", Map.of("type", "INTEGER", "nullable", true));
        postProps.put("visualDirection", Map.of("type", "STRING"));

        return Map.of(
                "type", "OBJECT",
                "required", List.of("strategySummary", "posts"),
                "properties", Map.of(
                        "strategySummary", Map.of("type", "STRING"),
                        "posts", Map.of(
                                "type", "ARRAY",
                                "items", Map.of(
                                        "type", "OBJECT",
                                        "required", List.of("platform", "audienceSegment", "dayOffset", "peakTimeCairo", "hook", "captionBody", "callToAction", "hashtags", "visualDirection"),
                                        "properties", postProps
                                )
                        )
                )
        );
    }
}
