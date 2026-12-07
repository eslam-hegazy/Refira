package com.refira.dashboard.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Organized OpenAPI / Swagger configuration matching landing-backend conventions:
 *   01.* -> Landing Service (landing-backend :8081)
 *   02.* -> Public Website Service (website-backend :8082)
 *   03.* -> Multi-Role Dashboard Service (this app :8083)
 */
@Configuration
public class OpenApiConfig {

    public static final String BEARER_SCHEME = "BearerAuth";

    @Bean
    public OpenAPI refiraDashboardOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Refira Platform — 03. Dashboard Service API")
                        .version("v1.0.0")
                        .description("""
                                Multi-role Dashboard APIs for **Refira (ريفيرا)** — Super Admin, Doctor, Receptionist, and Blogger.

                                **Authentication:**
                                Call `POST /api/v1/auth/login` with email + password, then click **Authorize** and paste your JWT `accessToken`.

                                **Internationalization (AR / EN):**
                                Pass `Accept-Language: ar` (default) or `Accept-Language: en` to receive localized messages.

                                **Platform API Roadmap:**
                                - `01. Landing` — Pre-launch Doctor & Blogger Leads (Live)
                                - `02. Website` — Public Offers Catalog, Affiliate Tracking & Bookings (Planned)
                                - `03. Dashboard` — Auth/RBAC, Leads Conversion, Clinics, Services, QR/OTP Check-in, Wallets, InstaPay/E-Wallet Settlements & Anti-Bypass Strikes (Active)
                                """)
                        .contact(new Contact()
                                .name("Refira Team (WhatsApp: 01557888572)")
                                .url("https://wa.me/201557888572")))
                .components(new Components()
                        .addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("JWT Bearer access token returned by POST /api/v1/auth/login")));
    }

    @Bean
    public GroupedOpenApi dashboardAllGroup() {
        return GroupedOpenApi.builder()
                .group("03-dashboard-all")
                .displayName("03. Dashboard — All Endpoints")
                .pathsToMatch("/api/v1/**", "/actuator/health")
                .build();
    }

    @Bean
    public GroupedOpenApi authGroup() {
        return GroupedOpenApi.builder()
                .group("03a-auth")
                .displayName("03-A. Auth (Login, Register, Refresh)")
                .pathsToMatch("/api/v1/auth/**")
                .build();
    }

    @Bean
    public GroupedOpenApi adminGroup() {
        return GroupedOpenApi.builder()
                .group("03b-admin")
                .displayName("03-B. Admin (Leads, Approvals, Settings, Strikes, Finance)")
                .pathsToMatch("/api/v1/admin/**")
                .build();
    }

    @Bean
    public GroupedOpenApi doctorGroup() {
        return GroupedOpenApi.builder()
                .group("03c-doctor")
                .displayName("03-C. Doctor (Clinic, Services, Staff, Settlements, Charts)")
                .pathsToMatch("/api/v1/doctor/**")
                .build();
    }

    @Bean
    public GroupedOpenApi receptionistGroup() {
        return GroupedOpenApi.builder()
                .group("03d-receptionist")
                .displayName("03-D. Receptionist & Doctor (Bookings Queue & QR/OTP Check-in)")
                .pathsToMatch("/api/v1/bookings/**", "/api/v1/receptionist/**")
                .build();
    }

    @Bean
    public GroupedOpenApi bloggerGroup() {
        return GroupedOpenApi.builder()
                .group("03e-blogger")
                .displayName("03-E. Blogger (Marketplace, Referral Links, Wallet, Payouts)")
                .pathsToMatch("/api/v1/blogger/**")
                .build();
    }
}
