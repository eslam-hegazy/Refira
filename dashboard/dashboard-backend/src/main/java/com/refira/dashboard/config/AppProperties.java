package com.refira.dashboard.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "refira")
public record AppProperties(
        boolean trustProxy,
        String websiteBaseUrl,
        Cors cors,
        Jwt jwt,
        Seed seed,
        RateLimit rateLimit
) {
    public record Cors(List<String> allowedOrigins) {}

    public record Jwt(
            String secret,
            long accessExpirationMinutes,
            long refreshExpirationDays,
            boolean cookieSecure
    ) {}

    public record Seed(
            String adminEmail,
            String adminPassword,
            String adminName
    ) {}

    public record RateLimit(
            int authPerMinute,
            int checkinPerMinute,
            int writePerMinute
    ) {}
}
