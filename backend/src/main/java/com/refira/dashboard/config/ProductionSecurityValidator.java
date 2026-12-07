package com.refira.dashboard.config;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/**
 * Production security fail-fast guardrails.
 * Prevents deploying to Railway/production with default dev secrets, insecure cookies, or wildcard CORS.
 */
@Component
@Profile("prod")
public class ProductionSecurityValidator {

    private static final Logger log = LoggerFactory.getLogger(ProductionSecurityValidator.class);
    private final AppProperties props;

    public ProductionSecurityValidator(AppProperties props) {
        this.props = props;
    }

    @PostConstruct
    public void validateProductionSecurity() {
        String secret = props.jwt() != null ? props.jwt().secret() : null;
        if (secret == null || secret.length() < 32 || secret.contains("dev-only")) {
            throw new IllegalStateException("SECURITY ERROR: JWT_SECRET must be set to a strong random secret (>= 32 chars) in prod profile.");
        }

        String sameSite = props.jwt().cookieSameSite() != null ? props.jwt().cookieSameSite() : "Lax";
        if ("None".equalsIgnoreCase(sameSite) && !props.jwt().cookieSecure()) {
            throw new IllegalStateException("SECURITY ERROR: COOKIE_SAME_SITE=None requires COOKIE_SECURE=true in prod profile.");
        }

        if (props.cors() != null && props.cors().allowedOrigins() != null) {
            boolean hasWildcard = props.cors().allowedOrigins().stream().anyMatch(o -> "*".equals(o.trim()));
            if (hasWildcard) {
                throw new IllegalStateException("SECURITY ERROR: Wildcard '*' is forbidden in CORS_ALLOWED_ORIGINS when credentials are enabled.");
            }
        }

        if (props.seed() != null && "Admin@123456".equals(props.seed().adminPassword())) {
            throw new IllegalStateException("SECURITY ERROR: SUPER_ADMIN_PASSWORD must be changed from the default dev password in prod profile.");
        }

        if (props.seed() != null && props.seed().demoEnabled()) {
            log.warn("SECURITY WARNING: DEMO_SEED_ENABLED=true is active in prod profile. Disable it after initial testing.");
        }
    }
}
