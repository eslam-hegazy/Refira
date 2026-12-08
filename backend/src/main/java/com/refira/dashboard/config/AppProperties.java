package com.refira.dashboard.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "refira")
public record AppProperties(
        boolean trustProxy,
        String websiteBaseUrl,
        String dashboardBaseUrl,
        String dashboardMediaBaseUrl,
        Cors cors,
        Jwt jwt,
        Seed seed,
        RateLimit rateLimit,
        Admin admin
) {
    public record Cors(List<String> allowedOrigins) {}

    public record Jwt(
            String secret,
            long accessExpirationMinutes,
            long refreshExpirationDays,
            boolean cookieSecure,
            String cookieSameSite
    ) {}

    public record Seed(
            String adminEmail,
            String adminPassword,
            String adminName,
            boolean demoEnabled
    ) {}

    public record RateLimit(
            int perMinute,
            int perHour,
            int authPerMinute,
            int checkinPerMinute,
            int writePerMinute,
            int bookingPerMinute,
            int bookingPerHour,
            int redirectPerMinute,
            int catalogPerMinute
    ) {}

    public record Admin(String apiKey) {}
}
