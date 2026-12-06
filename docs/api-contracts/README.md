# Refira API & Swagger Organization

All Refira backend services follow one consistent OpenAPI 3 / Swagger grouping and URL naming convention so frontend, mobile, and QA teams can navigate APIs cleanly as the platform grows.

## Service & Swagger Group Architecture

| Phase | Service | Port (Local) | Swagger UI | Swagger Groups |
|---|---|---|---|---|
| **01** | `landing-backend` | `8081` | `http://localhost:8081/swagger-ui.html` | `01-landing-all`, `01a-landing-public`, `01b-landing-admin` |
| **02** | `website-backend` (Planned) | `8082` | `http://localhost:8082/swagger-ui.html` | `02-website-all`, `02a-website-offers`, `02b-website-bookings`, `02c-website-affiliate` |
| **03** | `dashboard-backend` (Planned) | `8083` | `http://localhost:8083/swagger-ui.html` | `03-dashboard-all`, `03a-auth`, `03b-admin`, `03c-doctor`, `03d-receptionist`, `03e-blogger` |

## URL & Security Conventions
- Base prefix: `/api/v1/...`
  - Public endpoints: `/api/v1/public/**` (rate-limited, no JWT)
  - Authenticated endpoints: `/api/v1/{role-or-domain}/**` (JWT Bearer token in Dashboard, `X-Admin-Key` in Landing)
- Internationalization: every service supports `Accept-Language: ar` (default) and `Accept-Language: en`.
- Uniform response envelope:
  ```json
  {
    "success": true,
    "message": "Localized message",
    "data": {},
    "errors": null
  }
  ```
- Production toggle: set `SWAGGER_ENABLED=false` in production environments if docs should stay internal.
