package com.refira.dashboard.security.filter;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.common.response.ApiResponse;
import com.refira.dashboard.common.util.MessageResolver;
import com.refira.dashboard.config.AppProperties;
import com.refira.dashboard.security.tenant.AuthenticatedUser;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_BUCKETS = 50_000;

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AppProperties props;
    private final ObjectMapper objectMapper;
    private final MessageResolver messages;

    public RateLimitFilter(AppProperties props, ObjectMapper objectMapper, MessageResolver messages) {
        this.props = props;
        this.objectMapper = objectMapper;
        this.messages = messages;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String method = request.getMethod();
        if ("GET".equalsIgnoreCase(method) || "OPTIONS".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method)) {
            chain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        if (path.startsWith("/api/v1/public/")) {
            chain.doFilter(request, response);
            return;
        }
        int limitPerMin;
        String scope;
        if (path.startsWith("/api/v1/auth/login") || path.startsWith("/api/v1/auth/register")) {
            limitPerMin = props.rateLimit().authPerMinute();
            scope = "auth:" + clientIp(request);
        } else if (path.startsWith("/api/v1/bookings/check-in")) {
            limitPerMin = props.rateLimit().checkinPerMinute();
            scope = "checkin:" + subjectKey(request);
        } else if (path.startsWith("/api/v1/")) {
            limitPerMin = props.rateLimit().writePerMinute();
            scope = "write:" + subjectKey(request);
        } else {
            chain.doFilter(request, response);
            return;
        }

        if (buckets.size() > MAX_BUCKETS) {
            buckets.clear();
        }

        Bucket bucket = buckets.computeIfAbsent(scope, k -> newBucket(limitPerMin));
        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            chain.doFilter(request, response);
            return;
        }

        long retryAfter = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
        Locale locale = resolveLocale(request);
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", String.valueOf(retryAfter));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(),
                ApiResponse.error(messages.get("common.ratelimit.exceeded", locale)));
    }

    private String subjectKey(HttpServletRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof AuthenticatedUser u) {
            return "u" + u.userId();
        }
        return clientIp(request);
    }

    private Bucket newBucket(int perMin) {
        return Bucket.builder()
                .addLimit(Bandwidth.builder()
                        .capacity(perMin)
                        .refillGreedy(perMin, Duration.ofMinutes(1))
                        .build())
                .build();
    }

    private String clientIp(HttpServletRequest request) {
        if (props.trustProxy()) {
            String fwd = request.getHeader("X-Forwarded-For");
            if (fwd != null && !fwd.isBlank()) {
                return fwd.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr();
    }

    private Locale resolveLocale(HttpServletRequest request) {
        String lang = request.getHeader("Accept-Language");
        if (lang != null && lang.toLowerCase(Locale.ROOT).startsWith("en")) {
            return Locale.ENGLISH;
        }
        return Locale.forLanguageTag("ar");
    }
}
