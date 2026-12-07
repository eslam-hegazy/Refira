package com.refira.website.common.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refira.dashboard.config.AppProperties;
import com.refira.website.common.response.ApiResponse;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

@Component
public class PublicRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_BUCKETS = 50_000;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AppProperties props;
    private final ObjectMapper objectMapper;

    public PublicRateLimitFilter(AppProperties props, ObjectMapper objectMapper) {
        this.props = props;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        String path = req.getRequestURI();
        String method = req.getMethod();

        Bucket bucket = null;
        if ("POST".equalsIgnoreCase(method) && path.startsWith("/api/v1/public/bookings")) {
            String key = "book:" + clientIp(req);
            if (buckets.size() > MAX_BUCKETS) buckets.clear();
            bucket = buckets.computeIfAbsent(key, k -> Bucket.builder()
                    .addLimit(Bandwidth.builder().capacity(props.rateLimit().bookingPerMinute()).refillGreedy(props.rateLimit().bookingPerMinute(), Duration.ofMinutes(1)).build())
                    .addLimit(Bandwidth.builder().capacity(props.rateLimit().bookingPerHour()).refillGreedy(props.rateLimit().bookingPerHour(), Duration.ofHours(1)).build())
                    .build());
        } else if ("GET".equalsIgnoreCase(method) && path.startsWith("/api/v1/public/r/")) {
            String key = "ref:" + clientIp(req);
            if (buckets.size() > MAX_BUCKETS) buckets.clear();
            bucket = buckets.computeIfAbsent(key, k -> Bucket.builder()
                    .addLimit(Bandwidth.builder().capacity(props.rateLimit().redirectPerMinute()).refillGreedy(props.rateLimit().redirectPerMinute(), Duration.ofMinutes(1)).build())
                    .build());
        } else if ("GET".equalsIgnoreCase(method) && (path.startsWith("/api/v1/public/offers") || path.startsWith("/api/v1/public/clinics"))) {
            String key = "cat:" + clientIp(req);
            int limit = props.rateLimit().catalogPerMinute() > 0 ? props.rateLimit().catalogPerMinute() : 90;
            if (buckets.size() > MAX_BUCKETS) buckets.clear();
            bucket = buckets.computeIfAbsent(key, k -> Bucket.builder()
                    .addLimit(Bandwidth.builder().capacity(limit).refillGreedy(limit, Duration.ofMinutes(1)).build())
                    .build());
        }

        if (bucket != null) {
            ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
            if (!probe.isConsumed()) {
                long retryAfter = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
                res.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                res.setHeader("Retry-After", String.valueOf(retryAfter));
                res.setContentType(MediaType.APPLICATION_JSON_VALUE);
                res.setCharacterEncoding(StandardCharsets.UTF_8.name());
                objectMapper.writeValue(res.getWriter(), ApiResponse.error("Too many requests. Please try again shortly."));
                return;
            }
        }

        chain.doFilter(req, res);
    }

    public String clientIp(HttpServletRequest req) {
        if (props.trustProxy()) {
            String fwd = req.getHeader("X-Forwarded-For");
            if (fwd != null && !fwd.isBlank()) {
                return fwd.split(",")[0].trim();
            }
        }
        return req.getRemoteAddr();
    }
}
