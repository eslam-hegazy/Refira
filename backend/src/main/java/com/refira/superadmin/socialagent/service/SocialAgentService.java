package com.refira.superadmin.socialagent.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.exception.BusinessException;
import com.refira.website.common.util.PublicIdCipher;
import com.refira.dashboard.config.AppProperties;
import com.refira.superadmin.socialagent.ai.GeminiMarketingClient;
import com.refira.superadmin.socialagent.config.SocialAgentProperties;
import com.refira.superadmin.socialagent.crypto.TokenEncryptionService;
import com.refira.superadmin.socialagent.domain.PostStatus;
import com.refira.superadmin.socialagent.domain.SocialPlatform;
import com.refira.superadmin.socialagent.media.TempSocialMediaService;
import com.refira.superadmin.socialagent.notify.OwnerNotificationService;
import com.refira.superadmin.socialagent.publisher.PlatformPublisherRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;

/**
 * Core orchestrator for Refira's autonomous Super Admin AI Social Agent:
 * - Permanent Business Brand Profile (enter project idea once -> runs autonomously every week)
 * - Live Refira offers injection + Anti-repetition memory (last 10 hooks) + 3-audience mix + UTM links
 * - Single-shot Gemini 2.5 Flash weekly plan (4-5 posts in PENDING_REVIEW) + AI Image generation
 * - Optional manual Video (MP4/MOV) or Image upload override per post
 * - Autonomous Publishing Scheduler + immediate Auto-Purge of temporary media after publish
 */
@Service
public class SocialAgentService {

    private static final Logger log = LoggerFactory.getLogger(SocialAgentService.class);
    private static final ZoneId CAIRO_ZONE = ZoneId.of("Africa/Cairo");
    private static final int MAX_PUBLISH_RETRIES = 3;

    public record BrandProfileDto(
            Long id,
            String brandName,
            String businessIdea,
            String targetAudience,
            String brandTone,
            String brandColors,
            String defaultLanguage,
            int postsPerWeek,
            String weekStartDay,
            boolean autopilotEnabled,
            boolean autoGenerateImages,
            String ownerWhatsappPhone,
            List<String> defaultPlatforms
    ) {}

    public record WeeklySprintDto(
            Long id,
            LocalDate weekStartDate,
            List<String> targetPlatforms,
            String languageMode,
            String textNotes,
            boolean hasVoiceNote,
            int uploadedImagesCount,
            String strategySummary,
            String geminiModel,
            Integer promptTokens,
            Integer outputTokens,
            String triggeredBy,
            String status,
            Instant createdAt
    ) {}

    public record ScheduledPostDto(
            Long id,
            Long sprintId,
            Long brandAccountId,
            String platform,
            String audienceSegment,
            Instant scheduledAt,
            String hook,
            String captionBody,
            String callToAction,
            String hashtags,
            String utmUrl,
            String mediaType,
            String mediaUrl,
            String visualDirection,
            String mediaBuyerReason,
            String status,
            int retryCount,
            String externalPostId,
            String externalPostUrl,
            String lastError,
            Instant publishedAt
    ) {}

    public record UpdatePostRequest(
            String hook,
            String captionBody,
            String callToAction,
            String hashtags,
            Instant scheduledAt,
            Long brandAccountId,
            String status
    ) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final GeminiMarketingClient gemini;
    private final TempSocialMediaService mediaService;
    private final PlatformPublisherRegistry publishers;
    private final TokenEncryptionService crypto;
    private final OwnerNotificationService notifier;
    private final PublicIdCipher idCipher;
    private final SocialAgentProperties socialProps;
    private final AppProperties appProps;

    public SocialAgentService(JdbcTemplate jdbc,
                              ObjectMapper mapper,
                              GeminiMarketingClient gemini,
                              TempSocialMediaService mediaService,
                              PlatformPublisherRegistry publishers,
                              TokenEncryptionService crypto,
                              OwnerNotificationService notifier,
                              PublicIdCipher idCipher,
                              SocialAgentProperties socialProps,
                              AppProperties appProps) {
        this.jdbc = jdbc;
        this.mapper = mapper;
        this.gemini = gemini;
        this.mediaService = mediaService;
        this.publishers = publishers;
        this.crypto = crypto;
        this.notifier = notifier;
        this.idCipher = idCipher;
        this.socialProps = socialProps;
        this.appProps = appProps;
    }

    // ==================== BRAND PROFILE (ONE-TIME SETUP) ====================

    @Transactional
    public BrandProfileDto getOrInitBrandProfile() {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM social_brand_profile ORDER BY id ASC LIMIT 1");
        if (rows.isEmpty()) {
            String defaultIdea = "ريفيرا (Refira) منصة تسويق بالعمولة طبية وتجميلية في مصر تربط العيادات والأطباء بصنّاع المحتوى (البلوجرز) والمرضى بنظام الدفع مقابل الحجز الفعلي المؤكد فقط (0 جنيه إعلانات مقدمة).";
            String defaultAudience = "1) المرضى الباحثون عن عروض تجميل وليزر وأسنان وجلدية موثوقة في مصر. 2) أصحاب العيادات والأطباء الراغبون في زيادة حجوزاتهم المؤكدة بدون حرق ميزانية إعلانات. 3) البلوجرز وصنّاع المحتوى الباحثون عن عمولات مضمونة.";
            jdbc.update(
                    "INSERT INTO social_brand_profile (brand_name, business_idea, target_audience, brand_tone, brand_colors, default_language, posts_per_week, week_start_day, autopilot_enabled, auto_generate_images, default_platforms_json) " +
                            "VALUES ('Refira', ?, ?, 'مصري احترافي وودود يركز على الثقة والنتائج', '#0F4C5C (Teal), #F59E0B (Gold)', 'AR_EG', 5, 'SATURDAY', TRUE, TRUE, '[\"FACEBOOK\",\"INSTAGRAM\",\"LINKEDIN\"]')",
                    defaultIdea, defaultAudience
            );
            rows = jdbc.queryForList("SELECT * FROM social_brand_profile ORDER BY id ASC LIMIT 1");
        }
        return mapProfile(rows.getFirst());
    }

    @Transactional
    public BrandProfileDto saveBrandProfile(BrandProfileDto req, Long superAdminUserId) {
        BrandProfileDto current = getOrInitBrandProfile();
        String platformsJson = writeJson(req.defaultPlatforms() != null && !req.defaultPlatforms().isEmpty()
                ? req.defaultPlatforms() : List.of("FACEBOOK", "INSTAGRAM", "LINKEDIN"));
        int safeCount = Math.max(1, Math.min(7, req.postsPerWeek() > 0 ? req.postsPerWeek() : 5));
        jdbc.update(
                "UPDATE social_brand_profile SET brand_name = ?, business_idea = ?, target_audience = ?, brand_tone = ?, brand_colors = ?, " +
                        "default_language = ?, posts_per_week = ?, week_start_day = ?, autopilot_enabled = ?, auto_generate_images = ?, " +
                        "owner_whatsapp_phone = ?, default_platforms_json = ?, updated_by_user_id = ? WHERE id = ?",
                nonBlank(req.brandName(), "Refira"),
                nonBlank(req.businessIdea(), current.businessIdea()),
                req.targetAudience(),
                nonBlank(req.brandTone(), current.brandTone()),
                nonBlank(req.brandColors(), current.brandColors()),
                nonBlank(req.defaultLanguage(), "AR_EG"),
                safeCount,
                nonBlank(req.weekStartDay(), "SATURDAY"),
                req.autopilotEnabled(),
                req.autoGenerateImages(),
                req.ownerWhatsappPhone(),
                platformsJson,
                superAdminUserId,
                current.id()
        );
        return getOrInitBrandProfile();
    }

    // ==================== WEEKLY CONTENT SPRINT GENERATION ====================

    @Transactional
    public Map<String, Object> generateWeeklySprint(LocalDate weekStartDate,
                                                    List<String> platforms,
                                                    String languageMode,
                                                    String textNotes,
                                                    MultipartFile voiceNote,
                                                    List<MultipartFile> images,
                                                    String triggeredBy,
                                                    Long superAdminUserId) {
        BrandProfileDto profile = getOrInitBrandProfile();
        LocalDate start = weekStartDate != null ? weekStartDate : LocalDate.now(CAIRO_ZONE);
        List<String> targetPlatforms = (platforms != null && !platforms.isEmpty()) ? platforms : profile.defaultPlatforms();
        String langMode = nonBlank(languageMode, profile.defaultLanguage());

        // 1. Prepare optional voice note + resized images (<= 1024px for Gemini; originals kept temp for publish)
        GeminiMarketingClient.InlineMediaPart voicePart = null;
        if (voiceNote != null && !voiceNote.isEmpty()) {
            try {
                String vMime = nonBlank(voiceNote.getContentType(), "audio/webm");
                voicePart = new GeminiMarketingClient.InlineMediaPart(vMime, voiceNote.getBytes());
            } catch (Exception e) {
                throw new BusinessException(HttpStatus.BAD_REQUEST, "Unable to read voice note");
            }
        }

        List<GeminiMarketingClient.InlineMediaPart> geminiImages = new ArrayList<>();
        List<TempSocialMediaService.StoredTempMedia> uploadedTemps = new ArrayList<>();
        if (images != null) {
            int limit = Math.min(images.size(), 6);
            for (int i = 0; i < limit; i++) {
                MultipartFile img = images.get(i);
                if (img == null || img.isEmpty()) continue;
                try {
                    byte[] raw = img.getBytes();
                    byte[] resized = mediaService.resizeForGemini(raw);
                    geminiImages.add(new GeminiMarketingClient.InlineMediaPart("image/jpeg", resized));
                    uploadedTemps.add(mediaService.storeTempImage(raw, nonBlank(img.getContentType(), "image/jpeg")));
                } catch (Exception e) {
                    log.warn("Skipped unreadable sprint image #{}: {}", i, e.getMessage());
                }
            }
        }

        // 2. Inject Live Refira Active Offers + Anti-Repetition Memory (last 10 hooks)
        String liveOffersContext = fetchLiveOffersSnippet();
        String recentHooksContext = fetchRecentHooksSnippet();

        String systemPrompt = buildSystemPrompt(profile, targetPlatforms, langMode);
        String userPrompt = buildUserPrompt(profile, start, targetPlatforms, textNotes, liveOffersContext, recentHooksContext, uploadedTemps.size());

        // 3. Single-shot Gemini 2.5 Flash call (thinkingBudget=0, structured JSON)
        GeminiMarketingClient.WeeklyPlanResult plan = gemini.generateWeeklyPlan(systemPrompt, userPrompt, voicePart, geminiImages);

        // 4. Persist Weekly Sprint record
        final boolean hasVoice = voicePart != null;
        KeyHolder sprintKh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO social_weekly_sprints (week_start_date, target_platforms_json, language_mode, text_notes, has_voice_note, uploaded_images_count, strategy_summary, gemini_model, prompt_tokens, output_tokens, triggered_by, status, created_by_user_id) " +
                            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'READY', ?)",
                    Statement.RETURN_GENERATED_KEYS
            );
            ps.setDate(1, Date.valueOf(start));
            ps.setString(2, writeJson(targetPlatforms));
            ps.setString(3, langMode);
            ps.setString(4, textNotes);
            ps.setBoolean(5, hasVoice);
            ps.setInt(6, uploadedTemps.size());
            ps.setString(7, plan.strategySummary());
            ps.setString(8, socialProps.getGeminiModel());
            ps.setObject(9, plan.promptTokens());
            ps.setObject(10, plan.outputTokens());
            ps.setString(11, nonBlank(triggeredBy, "MANUAL"));
            ps.setObject(12, superAdminUserId);
            return ps;
        }, sprintKh);
        Long sprintId = Objects.requireNonNull(sprintKh.getKey()).longValue();

        // Map default active brand account per platform
        Map<String, Long> defaultAccountByPlatform = fetchActiveAccountsByPlatform();

        // 5. Persist 4-5 posts in PENDING_REVIEW + attach uploaded or AI-generated temp images
        Set<Integer> usedUploadIndexes = new HashSet<>();
        List<ScheduledPostDto> savedPosts = new ArrayList<>();
        for (GeminiMarketingClient.GeneratedPost gp : plan.posts()) {
            String plat = targetPlatforms.contains(gp.platform()) ? gp.platform() : targetPlatforms.getFirst();
            Instant scheduledAt = resolveCairoPeakInstant(start, gp.dayOffset(), gp.peakTimeCairo());
            String utmUrl = buildUtmUrl(gp.audienceSegment(), plat, start);

            String tempFilename = null;
            String mediaUrl = null;
            if (gp.matchedImageIndex() != null && gp.matchedImageIndex() >= 0 && gp.matchedImageIndex() < uploadedTemps.size()) {
                var chosen = uploadedTemps.get(gp.matchedImageIndex());
                tempFilename = chosen.filename();
                mediaUrl = chosen.publicUrl();
                usedUploadIndexes.add(gp.matchedImageIndex());
            } else if (profile.autoGenerateImages() && gp.visualDirection() != null && !gp.visualDirection().isBlank()) {
                var aiImg = gemini.generateMarketingImage(gp.visualDirection(), profile.brandColors());
                if (aiImg.isPresent()) {
                    var stored = mediaService.storeTempImage(aiImg.get().bytes(), aiImg.get().mimeType());
                    tempFilename = stored.filename();
                    mediaUrl = stored.publicUrl();
                }
            }

            Long accountId = defaultAccountByPlatform.get(plat);
            KeyHolder postKh = new GeneratedKeyHolder();
            final String fTemp = tempFilename;
            final String fUrl = mediaUrl;
            jdbc.update(con -> {
                PreparedStatement ps = con.prepareStatement(
                        "INSERT INTO social_scheduled_posts (sprint_id, brand_account_id, platform, audience_segment, scheduled_at, hook, caption_body, call_to_action, hashtags, utm_url, media_type, temp_media_filename, media_url, visual_direction, media_buyer_reason, status) " +
                                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'IMAGE', ?, ?, ?, ?, 'PENDING_REVIEW')",
                        Statement.RETURN_GENERATED_KEYS
                );
                ps.setLong(1, sprintId);
                ps.setObject(2, accountId);
                ps.setString(3, plat);
                ps.setString(4, gp.audienceSegment());
                ps.setTimestamp(5, Timestamp.from(scheduledAt));
                ps.setString(6, truncate(gp.hook(), 290));
                ps.setString(7, gp.captionBody());
                ps.setString(8, truncate(gp.callToAction(), 290));
                ps.setString(9, truncate(gp.hashtags(), 490));
                ps.setString(10, truncate(utmUrl, 490));
                ps.setString(11, fTemp);
                ps.setString(12, fUrl);
                ps.setString(13, gp.visualDirection());
                ps.setString(14, truncate(gp.mediaBuyerReason(), 390));
                return ps;
            }, postKh);
            Long postId = Objects.requireNonNull(postKh.getKey()).longValue();
            savedPosts.add(getPostById(postId));
        }

        // Immediately purge any uploaded images that were NOT matched to any post (zero waste)
        for (int i = 0; i < uploadedTemps.size(); i++) {
            if (!usedUploadIndexes.contains(i)) {
                mediaService.purge(uploadedTemps.get(i).filename());
            }
        }

        // Notify owner that the weekly plan is ready in PENDING_REVIEW
        notifier.notifyWeeklyPlanReady(profile.ownerWhatsappPhone(), sprintId, savedPosts.size());

        return Map.of(
                "sprint", getSprintById(sprintId),
                "posts", savedPosts
        );
    }

    // ==================== POST MANAGEMENT & MANUAL VIDEO / IMAGE OVERRIDE ====================

    @Transactional(readOnly = true)
    public List<WeeklySprintDto> listSprints() {
        return jdbc.queryForList("SELECT * FROM social_weekly_sprints ORDER BY created_at DESC LIMIT 20")
                .stream().map(this::mapSprint).toList();
    }

    @Transactional(readOnly = true)
    public List<ScheduledPostDto> listPosts(Long sprintId, String platform, String status) {
        StringBuilder sql = new StringBuilder("SELECT * FROM social_scheduled_posts WHERE 1=1");
        List<Object> params = new ArrayList<>();
        if (sprintId != null) { sql.append(" AND sprint_id = ?"); params.add(sprintId); }
        if (platform != null && !platform.isBlank()) { sql.append(" AND platform = ?"); params.add(platform.toUpperCase()); }
        if (status != null && !status.isBlank()) { sql.append(" AND status = ?"); params.add(status.toUpperCase()); }
        sql.append(" ORDER BY scheduled_at ASC LIMIT 100");
        return jdbc.queryForList(sql.toString(), params.toArray()).stream().map(this::mapPost).toList();
    }

    @Transactional
    public ScheduledPostDto updatePost(Long postId, UpdatePostRequest req) {
        ScheduledPostDto existing = getPostById(postId);
        String nextStatus = nonBlank(req.status(), existing.status());
        jdbc.update(
                "UPDATE social_scheduled_posts SET hook = ?, caption_body = ?, call_to_action = ?, hashtags = ?, scheduled_at = ?, brand_account_id = ?, status = ? WHERE id = ?",
                req.hook() != null ? truncate(req.hook(), 290) : existing.hook(),
                req.captionBody() != null ? req.captionBody() : existing.captionBody(),
                req.callToAction() != null ? truncate(req.callToAction(), 290) : existing.callToAction(),
                req.hashtags() != null ? truncate(req.hashtags(), 490) : existing.hashtags(),
                Timestamp.from(req.scheduledAt() != null ? req.scheduledAt() : existing.scheduledAt()),
                req.brandAccountId() != null ? req.brandAccountId() : existing.brandAccountId(),
                nextStatus,
                postId
        );
        if ("CANCELLED".equalsIgnoreCase(nextStatus)) {
            purgePostTempMedia(postId);
        }
        return getPostById(postId);
    }

    @Transactional
    public int approveAllInSprint(Long sprintId) {
        int updated = jdbc.update(
                "UPDATE social_scheduled_posts SET status = 'APPROVED' WHERE sprint_id = ? AND status = 'PENDING_REVIEW'",
                sprintId
        );
        jdbc.update("UPDATE social_weekly_sprints SET status = 'APPROVED' WHERE id = ?", sprintId);
        return updated;
    }

    /** Lets the Super Admin upload their own custom Video (MP4/MOV) or Image to replace the post's media. */
    @Transactional
    public ScheduledPostDto attachCustomMedia(Long postId, MultipartFile file) {
        getPostById(postId);
        if (file == null || file.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Media file is required");
        }
        // Purge any previous temp media on this post first
        purgePostTempMedia(postId);

        try {
            String contentType = nonBlank(file.getContentType(), "");
            String origName = nonBlank(file.getOriginalFilename(), "");
            boolean isVideo = contentType.startsWith("video/")
                    || origName.toLowerCase().endsWith(".mp4")
                    || origName.toLowerCase().endsWith(".mov")
                    || origName.toLowerCase().endsWith(".webm");

            TempSocialMediaService.StoredTempMedia stored = isVideo
                    ? mediaService.storeTempVideo(file.getBytes(), origName)
                    : mediaService.storeTempImage(file.getBytes(), nonBlank(contentType, "image/jpeg"));

            jdbc.update(
                    "UPDATE social_scheduled_posts SET media_type = ?, temp_media_filename = ?, media_url = ? WHERE id = ?",
                    stored.mediaType(), stored.filename(), stored.publicUrl(), postId
            );
            return getPostById(postId);
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Failed to process uploaded media: " + e.getMessage());
        }
    }

    /** Regenerates a fresh AI marketing image for a single post on demand. */
    @Transactional
    public ScheduledPostDto regeneratePostImage(Long postId) {
        ScheduledPostDto post = getPostById(postId);
        BrandProfileDto profile = getOrInitBrandProfile();
        String direction = nonBlank(post.visualDirection(), post.hook() + " — " + post.captionBody());
        var generated = gemini.generateMarketingImage(direction, profile.brandColors())
                .orElseThrow(() -> new BusinessException(HttpStatus.BAD_GATEWAY, "AI image generation unavailable (check GEMINI_API_KEY)"));
        purgePostTempMedia(postId);
        var stored = mediaService.storeTempImage(generated.bytes(), generated.mimeType());
        jdbc.update(
                "UPDATE social_scheduled_posts SET media_type = 'IMAGE', temp_media_filename = ?, media_url = ? WHERE id = ?",
                stored.filename(), stored.publicUrl(), postId
        );
        return getPostById(postId);
    }

    @Transactional
    public void deletePost(Long postId) {
        purgePostTempMedia(postId);
        int deleted = jdbc.update("DELETE FROM social_scheduled_posts WHERE id = ?", postId);
        if (deleted == 0) throw new BusinessException(HttpStatus.NOT_FOUND, "Post not found");
    }

    // ==================== AUTONOMOUS PUBLISHING ENGINE + AUTO-PURGE ====================

    /** Runs every 2 minutes: publishes any due APPROVED posts and auto-purges temp media right after publish. */
    @Scheduled(fixedDelay = 120_000L, initialDelay = 60_000L)
    public void publishDuePosts() {
        List<Long> dueIds = jdbc.queryForList(
                "SELECT id FROM social_scheduled_posts WHERE status = 'APPROVED' AND scheduled_at <= ? ORDER BY scheduled_at ASC LIMIT 10",
                Long.class, Timestamp.from(Instant.now())
        );
        for (Long postId : dueIds) {
            try {
                publishPostNow(postId);
            } catch (Exception e) {
                log.warn("Scheduled publish failed for post #{}: {}", postId, e.getMessage());
            }
        }
    }

    @Transactional
    public ScheduledPostDto publishPostNow(Long postId) {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM social_scheduled_posts WHERE id = ?", postId);
        if (rows.isEmpty()) throw new BusinessException(HttpStatus.NOT_FOUND, "Scheduled post not found");
        Map<String, Object> postRow = rows.getFirst();

        String platformStr = (String) postRow.get("platform");
        SocialPlatform platform = SocialPlatform.valueOf(platformStr);
        Long accountId = postRow.get("brand_account_id") != null ? ((Number) postRow.get("brand_account_id")).longValue() : null;
        if (accountId == null) {
            accountId = fetchActiveAccountsByPlatform().get(platformStr);
        }
        if (accountId == null) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    "No connected " + platformStr + " account found. Connect your official Refira " + platformStr + " account first.");
        }

        List<Map<String, Object>> accRows = jdbc.queryForList(
                "SELECT external_account_id, access_token_enc FROM social_brand_accounts WHERE id = ? AND status = 'ACTIVE'",
                accountId
        );
        if (accRows.isEmpty()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Connected brand account is inactive or expired");
        }

        String extId = (String) accRows.getFirst().get("external_account_id");
        String accessToken = crypto.decrypt((String) accRows.getFirst().get("access_token_enc"));
        String fullCaption = assembleFullCaption(postRow);
        String mediaType = nonBlank((String) postRow.get("media_type"), "IMAGE");
        String mediaUrl = (String) postRow.get("media_url");
        String tempFilename = (String) postRow.get("temp_media_filename");
        int attempt = ((Number) postRow.get("retry_count")).intValue() + 1;

        jdbc.update("UPDATE social_scheduled_posts SET status = 'PUBLISHING', brand_account_id = ? WHERE id = ?", accountId, postId);

        try {
            var res = publishers.get(platform).publish(new PlatformPublisherRegistry.PublishPayload(
                    extId, accessToken, fullCaption, mediaType, mediaUrl
            ));
            jdbc.update(
                    "UPDATE social_scheduled_posts SET status = 'PUBLISHED', external_post_id = ?, external_post_url = ?, published_at = ?, last_error = NULL, temp_media_filename = NULL, media_url = NULL WHERE id = ?",
                    res.externalPostId(), res.externalPostUrl(), Timestamp.from(Instant.now()), postId
            );
            jdbc.update(
                    "INSERT INTO social_publish_logs (post_id, attempt_number, http_status, success, provider_response) VALUES (?, ?, 200, TRUE, ?)",
                    postId, attempt, truncate(res.rawResponse(), 1500)
            );
            // AUTO-PURGE temporary image/video immediately after confirmed publish!
            mediaService.purge(tempFilename);
            return getPostById(postId);
        } catch (Exception e) {
            String nextStatus = attempt >= MAX_PUBLISH_RETRIES ? PostStatus.FAILED.name() : PostStatus.APPROVED.name();
            jdbc.update(
                    "UPDATE social_scheduled_posts SET status = ?, retry_count = ?, last_error = ? WHERE id = ?",
                    nextStatus, attempt, truncate(e.getMessage(), 480), postId
            );
            jdbc.update(
                    "INSERT INTO social_publish_logs (post_id, attempt_number, http_status, success, provider_response) VALUES (?, ?, 500, FALSE, ?)",
                    postId, attempt, truncate(e.getMessage(), 1500)
            );
            throw new BusinessException(HttpStatus.BAD_GATEWAY, "Publishing to " + platform + " failed: " + e.getMessage());
        }
    }

    // ==================== WEEKLY AUTOPILOT SCHEDULERS ====================

    /** Runs daily at 18:00 Cairo (16:00 UTC): if tomorrow is week_start_day and autopilot is ON, send pre-sprint ideas reminder. */
    @Scheduled(cron = "0 0 16 * * *")
    public void sendWeeklyPreSprintReminderIfDue() {
        try {
            BrandProfileDto profile = getOrInitBrandProfile();
            if (!profile.autopilotEnabled()) return;
            DayOfWeek tomorrow = LocalDate.now(CAIRO_ZONE).plusDays(1).getDayOfWeek();
            if (tomorrow.name().equalsIgnoreCase(profile.weekStartDay())) {
                notifier.notifyPreSprintIdeasReminder(profile.ownerWhatsappPhone());
            }
        } catch (Exception e) {
            log.warn("Pre-sprint reminder check skipped: {}", e.getMessage());
        }
    }

    /** Runs daily at 10:00 Cairo (08:00 UTC): if today is week_start_day and autopilot is ON and no sprint exists yet for this week, auto-generate! */
    @Scheduled(cron = "0 0 8 * * *")
    public void autoGenerateWeeklySprintIfDue() {
        try {
            if (socialProps.getGeminiApiKey() == null || socialProps.getGeminiApiKey().isBlank()) return;
            BrandProfileDto profile = getOrInitBrandProfile();
            if (!profile.autopilotEnabled()) return;
            LocalDate today = LocalDate.now(CAIRO_ZONE);
            if (!today.getDayOfWeek().name().equalsIgnoreCase(profile.weekStartDay())) return;

            Integer existing = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM social_weekly_sprints WHERE week_start_date = ?",
                    Integer.class, Date.valueOf(today)
            );
            if (existing != null && existing > 0) return;

            generateWeeklySprint(today, profile.defaultPlatforms(), profile.defaultLanguage(),
                    null, null, null, "AUTOPILOT", null);
            log.info("Autopilot generated weekly social sprint for {}", today);
        } catch (Exception e) {
            log.warn("Autopilot weekly sprint generation skipped/failed: {}", e.getMessage());
        }
    }

    // ==================== HELPERS ====================

    private String fetchLiveOffersSnippet() {
        try {
            List<Map<String, Object>> offers = jdbc.queryForList(
                    "SELECT s.id, s.title, s.specialty, s.original_price, s.offer_price, c.name AS clinic_name, c.city " +
                            "FROM services s JOIN clinics c ON c.id = s.clinic_id " +
                            "WHERE s.status = 'ACTIVE' AND s.approval_status = 'APPROVED' AND c.status = 'ACTIVE' " +
                            "ORDER BY s.created_at DESC LIMIT 3"
            );
            if (offers.isEmpty()) return "No active clinic offers published yet (focus on Refira brand awareness & clinic/blogger signups).";
            String webBase = appProps.websiteBaseUrl() != null ? appProps.websiteBaseUrl().replaceAll("/+$", "") : "https://refira-website.vercel.app";
            StringBuilder sb = new StringBuilder();
            for (Map<String, Object> o : offers) {
                Long id = ((Number) o.get("id")).longValue();
                String token = idCipher.encodeOfferId(id);
                sb.append("- ").append(o.get("title"))
                        .append(" | Clinic: ").append(o.get("clinic_name")).append(" (").append(o.get("city")).append(")")
                        .append(" | Offer: ").append(o.get("offer_price")).append(" EGP (was ").append(o.get("original_price")).append(")")
                        .append(" | Link: ").append(webBase).append("/offers/").append(token).append("\n");
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private String fetchRecentHooksSnippet() {
        try {
            List<String> hooks = jdbc.queryForList(
                    "SELECT hook FROM social_scheduled_posts WHERE hook IS NOT NULL ORDER BY created_at DESC LIMIT 10",
                    String.class
            );
            if (hooks.isEmpty()) return "None yet.";
            return String.join("\n- ", hooks);
        } catch (Exception e) {
            return "None yet.";
        }
    }

    private String buildSystemPrompt(BrandProfileDto profile, List<String> platforms, String langMode) {
        return """
                You are an elite 3-in-1 AI Marketing Team for "%s":
                1) MEDIA BUYER: Pick the exact best days (dayOffset 0..6) and Egypt peak hours (HH:mm in Africa/Cairo) to maximize organic views & conversions on each platform.
                2) CONTENT CREATOR: Write scroll-stopping, high-retention social posts (Hook, Body, CTA, Hashtags) strictly tailored to each platform's algorithm.
                3) ART DIRECTOR: If user images are attached, match the best imageIndex (0..N-1) and provide cropping/overlay notes. If no image matches, set matchedImageIndex=null and write a vivid commercial photography prompt in English for visualDirection.

                Brand Identity:
                - Business Idea: %s
                - Target Audience: %s
                - Tone of Voice: %s
                - Brand Colors: %s
                - Language Mode: %s (AR_EG = natural Egyptian Arabic, EN = English, BILINGUAL = mix)
                - Allowed Platforms ONLY: %s

                Rules:
                - Generate EXACTLY %d posts for the week.
                - Balance the 3 audiences naturally: ~2 PATIENTS posts (driving bookings), ~2 DOCTORS posts (driving clinic signups with 0 upfront ad spend), ~1 BLOGGERS post (driving creator signups).
                - NEVER repeat hooks or angles from recent posts.
                - Output STRICT valid JSON matching the schema.
                """.formatted(
                profile.brandName(), profile.businessIdea(), nonBlank(profile.targetAudience(), "Patients, Clinics, Bloggers in Egypt"),
                profile.brandTone(), profile.brandColors(), langMode, String.join(", ", platforms), profile.postsPerWeek()
        );
    }

    private String buildUserPrompt(BrandProfileDto profile, LocalDate start, List<String> platforms,
                                   String textNotes, String liveOffers, String recentHooks, int imageCount) {
        return """
                Plan a %d-post weekly organic growth sprint starting %s (%s) across platforms: %s.

                Optional Owner Weekly Notes:
                %s

                Current Live Refira Clinic Offers (weave into PATIENTS posts when available):
                %s

                Recent Post Hooks (DO NOT REPEAT):
                - %s

                Attached User Images Count: %d.
                Return the complete structured weekly plan now.
                """.formatted(
                profile.postsPerWeek(), start, start.getDayOfWeek(), String.join(", ", platforms),
                nonBlank(textNotes, "None provided — generate autonomously from Brand Identity and Live Offers."),
                liveOffers, recentHooks, imageCount
        );
    }

    private Instant resolveCairoPeakInstant(LocalDate start, int dayOffset, String peakTimeCairo) {
        LocalDate targetDate = start.plusDays(Math.max(0, Math.min(6, dayOffset)));
        LocalTime time = LocalTime.of(20, 0);
        try {
            if (peakTimeCairo != null && peakTimeCairo.matches("\\d{1,2}:\\d{2}")) {
                String[] parts = peakTimeCairo.split(":");
                time = LocalTime.of(Math.min(23, Integer.parseInt(parts[0])), Math.min(59, Integer.parseInt(parts[1])));
            }
        } catch (Exception ignored) {}
        return ZonedDateTime.of(targetDate, time, CAIRO_ZONE).toInstant();
    }

    private String buildUtmUrl(String audience, String platform, LocalDate weekStart) {
        String base = "PATIENTS".equalsIgnoreCase(audience)
                ? nonBlank(appProps.websiteBaseUrl(), "https://refira-website.vercel.app")
                : nonBlank(appProps.dashboardBaseUrl(), "https://refira-dashboard.vercel.app") + "/register";
        return base.replaceAll("/+$", "") + "?utm_source=" + platform.toLowerCase() + "&utm_medium=social_ai&utm_campaign=wk_" + weekStart;
    }

    private String assembleFullCaption(Map<String, Object> row) {
        StringBuilder sb = new StringBuilder();
        String hook = (String) row.get("hook");
        String body = (String) row.get("caption_body");
        String cta = (String) row.get("call_to_action");
        String utm = (String) row.get("utm_url");
        String tags = (String) row.get("hashtags");
        if (hook != null && !hook.isBlank()) sb.append(hook).append("\n\n");
        if (body != null && !body.isBlank()) sb.append(body).append("\n\n");
        if (cta != null && !cta.isBlank()) sb.append(cta).append("\n");
        if (utm != null && !utm.isBlank()) sb.append(utm).append("\n\n");
        if (tags != null && !tags.isBlank()) sb.append(tags);
        return sb.toString().trim();
    }

    private void purgePostTempMedia(Long postId) {
        List<String> files = jdbc.queryForList(
                "SELECT temp_media_filename FROM social_scheduled_posts WHERE id = ? AND temp_media_filename IS NOT NULL",
                String.class, postId
        );
        for (String f : files) {
            mediaService.purge(f);
        }
    }

    private Map<String, Long> fetchActiveAccountsByPlatform() {
        Map<String, Long> map = new HashMap<>();
        jdbc.queryForList("SELECT id, platform FROM social_brand_accounts WHERE status = 'ACTIVE' ORDER BY created_at DESC")
                .forEach(r -> map.putIfAbsent((String) r.get("platform"), ((Number) r.get("id")).longValue()));
        return map;
    }

    private WeeklySprintDto getSprintById(Long id) {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM social_weekly_sprints WHERE id = ?", id);
        if (rows.isEmpty()) throw new BusinessException(HttpStatus.NOT_FOUND, "Sprint not found");
        return mapSprint(rows.getFirst());
    }

    public ScheduledPostDto getPostById(Long id) {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM social_scheduled_posts WHERE id = ?", id);
        if (rows.isEmpty()) throw new BusinessException(HttpStatus.NOT_FOUND, "Post not found");
        return mapPost(rows.getFirst());
    }

    private BrandProfileDto mapProfile(Map<String, Object> r) {
        return new BrandProfileDto(
                ((Number) r.get("id")).longValue(),
                (String) r.get("brand_name"),
                (String) r.get("business_idea"),
                (String) r.get("target_audience"),
                (String) r.get("brand_tone"),
                (String) r.get("brand_colors"),
                (String) r.get("default_language"),
                ((Number) r.get("posts_per_week")).intValue(),
                (String) r.get("week_start_day"),
                toBool(r.get("autopilot_enabled")),
                toBool(r.get("auto_generate_images")),
                (String) r.get("owner_whatsapp_phone"),
                readStringList((String) r.get("default_platforms_json"))
        );
    }

    private WeeklySprintDto mapSprint(Map<String, Object> r) {
        Object d = r.get("week_start_date");
        LocalDate weekStart = (d instanceof Date sqlDate) ? sqlDate.toLocalDate() : LocalDate.parse(d.toString());
        Timestamp created = (Timestamp) r.get("created_at");
        return new WeeklySprintDto(
                ((Number) r.get("id")).longValue(),
                weekStart,
                readStringList((String) r.get("target_platforms_json")),
                (String) r.get("language_mode"),
                (String) r.get("text_notes"),
                toBool(r.get("has_voice_note")),
                r.get("uploaded_images_count") != null ? ((Number) r.get("uploaded_images_count")).intValue() : 0,
                (String) r.get("strategy_summary"),
                (String) r.get("gemini_model"),
                r.get("prompt_tokens") != null ? ((Number) r.get("prompt_tokens")).intValue() : null,
                r.get("output_tokens") != null ? ((Number) r.get("output_tokens")).intValue() : null,
                (String) r.get("triggered_by"),
                (String) r.get("status"),
                created != null ? created.toInstant() : null
        );
    }

    private ScheduledPostDto mapPost(Map<String, Object> r) {
        Timestamp sched = (Timestamp) r.get("scheduled_at");
        Timestamp pub = (Timestamp) r.get("published_at");
        return new ScheduledPostDto(
                ((Number) r.get("id")).longValue(),
                ((Number) r.get("sprint_id")).longValue(),
                r.get("brand_account_id") != null ? ((Number) r.get("brand_account_id")).longValue() : null,
                (String) r.get("platform"),
                (String) r.get("audience_segment"),
                sched != null ? sched.toInstant() : Instant.now(),
                (String) r.get("hook"),
                (String) r.get("caption_body"),
                (String) r.get("call_to_action"),
                (String) r.get("hashtags"),
                (String) r.get("utm_url"),
                nonBlank((String) r.get("media_type"), "IMAGE"),
                (String) r.get("media_url"),
                (String) r.get("visual_direction"),
                (String) r.get("media_buyer_reason"),
                (String) r.get("status"),
                r.get("retry_count") != null ? ((Number) r.get("retry_count")).intValue() : 0,
                (String) r.get("external_post_id"),
                (String) r.get("external_post_url"),
                (String) r.get("last_error"),
                pub != null ? pub.toInstant() : null
        );
    }

    private List<String> readStringList(String json) {
        if (json == null || json.isBlank()) return List.of("FACEBOOK", "INSTAGRAM", "LINKEDIN");
        try {
            return mapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return List.of("FACEBOOK", "INSTAGRAM", "LINKEDIN");
        }
    }

    private String writeJson(Object obj) {
        try {
            return mapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }

    private boolean toBool(Object v) {
        if (v == null) return false;
        if (v instanceof Boolean b) return b;
        if (v instanceof Number n) return n.intValue() != 0;
        return Boolean.parseBoolean(v.toString());
    }

    private String nonBlank(String v, String fallback) {
        return (v != null && !v.isBlank()) ? v.trim() : fallback;
    }

    private String truncate(String v, int max) {
        return v == null ? null : (v.length() <= max ? v : v.substring(0, max));
    }
}
