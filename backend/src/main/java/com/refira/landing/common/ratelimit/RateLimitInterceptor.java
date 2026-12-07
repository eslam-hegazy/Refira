package com.refira.landing.common.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.landing.common.i18n.MessageResolver;
import com.refira.landing.common.response.ApiResponse;
import com.refira.dashboard.config.AppProperties;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Component
public class RateLimitInterceptor implements HandlerInterceptor {

    private static final int MAX_TRACKED_IPS = 50_000;

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AppProperties props;
    private final ObjectMapper objectMapper;
    private final MessageResolver messages;

    public RateLimitInterceptor(AppProperties props, ObjectMapper objectMapper, MessageResolver messages) {
        this.props = props;
        this.objectMapper = objectMapper;
        this.messages = messages;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        if (!"POST".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        if (buckets.size() > MAX_TRACKED_IPS) {
            buckets.clear();
        }

        Bucket bucket = buckets.computeIfAbsent(clientIp(request), ip -> newBucket());
        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            return true;
        }

        Locale locale = resolveLocale(request);
        long retryAfter = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", String.valueOf(retryAfter));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(),
                ApiResponse.error(messages.get("lead.ratelimit.exceeded", locale)));
        return false;
    }

    private Locale resolveLocale(HttpServletRequest request) {
        String lang = request.getHeader("Accept-Language");
        if (lang != null && lang.toLowerCase(Locale.ROOT).startsWith("en")) {
            return Locale.ENGLISH;
        }
        return Locale.forLanguageTag("ar");
    }

    private Bucket newBucket() {
        var limits = props.rateLimit();
        return Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(limits.perMinute())
                        .refillGreedy(limits.perMinute(), Duration.ofMinutes(1)).build())
                .addLimit(Bandwidth.builder().capacity(limits.perHour())
                        .refillGreedy(limits.perHour(), Duration.ofHours(1)).build())
                .build();
    }

    private String clientIp(HttpServletRequest request) {
        if (props.trustProxy()) {
            String forwarded = request.getHeader("X-Forwarded-For");
            if (forwarded != null && !forwarded.isBlank()) {
                return forwarded.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }
}
