package com.refira.landing.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Strongly-typed application settings (prefix: refira).
 */
@ConfigurationProperties(prefix = "refira")
public record AppProperties(
        Cors cors,
        RateLimit rateLimit,
        Admin admin,
        boolean trustProxy
) {
    public record Cors(List<String> allowedOrigins) {}

    /**
     * @param perMinute max lead submissions per IP per minute
     * @param perHour   max lead submissions per IP per hour
     */
    public record RateLimit(int perMinute, int perHour) {}

    /**
     * @param apiKey key required in the X-Admin-Key header to read leads. Empty = admin API disabled.
     */
    public record Admin(String apiKey) {}
}
