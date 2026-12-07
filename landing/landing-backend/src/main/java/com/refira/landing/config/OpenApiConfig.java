package com.refira.landing.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Organized OpenAPI / Swagger configuration.
 * Numbered groups follow the platform-wide convention:
 *   01.* -> Landing Service (this app)
 *   02.* -> Public Website Service (website-backend)
 *   03.* -> Multi-Role Dashboard Service (dashboard-backend)
 */
@Configuration
public class OpenApiConfig {

    public static final String ADMIN_KEY_SCHEME = "AdminApiKey";

    @Bean
    public OpenAPI refiraLandingOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Refira Platform — 01. Landing Service API")
                        .version("v1.0.0")
                        .description("""
                                Pre-launch lead generation APIs for **Refira (ريفيرا)**.
                                
                                **Internationalization (AR / EN):**
                                Pass `Accept-Language: ar` (default) or `Accept-Language: en` to receive localized responses and validation errors.
                                
                                **Platform API Roadmap:**
                                - `01. Landing` — Pre-launch Doctor & Blogger Leads (Active)
                                - `02. Website` — Public Offers Catalog, Affiliate Tracking & Bookings (Planned)
                                - `03. Dashboard` — Auth/RBAC, Receptionist Queue, Wallets & Settlements (Active — port 8083)
                                """)
                        .contact(new Contact()
                                .name("Refira Team (WhatsApp: 01557888572)")
                                .url("https://wa.me/201557888572")))
                .components(new Components()
                        .addSecuritySchemes(ADMIN_KEY_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER)
                                .name("X-Admin-Key")
                                .description("Static admin key required for /api/v1/admin/** endpoints")));
    }

    @Bean
    public GroupedOpenApi landingAllGroup() {
        return GroupedOpenApi.builder()
                .group("00-landing-all")
                .displayName("00. Landing — All Endpoints")
                .pathsToMatch("/api/v1/**", "/actuator/health")
                .build();
    }

    @Bean
    public GroupedOpenApi landingPublicGroup() {
        return GroupedOpenApi.builder()
                .group("01a-landing-public")
                .displayName("01-A. Landing — Public Leads")
                .pathsToMatch("/api/v1/public/**")
                .build();
    }

    @Bean
    public GroupedOpenApi landingAdminGroup() {
        return GroupedOpenApi.builder()
                .group("01b-landing-admin")
                .displayName("01-B. Landing — Admin Leads")
                .pathsToMatch("/api/v1/admin/**")
                .build();
    }
}
