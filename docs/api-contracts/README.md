# Refira Unified REST API Conventions

All Refira frontends (`landing/`, `website/`, `dashboard/`, and future `mobile/`) consume **one unified Spring Boot API** in `backend/` (port `8081`, MySQL 8, Swagger/OpenAPI disabled by design).

## Endpoint Groups (Single Backend `:8081`)

| Module | Base Path | Auth | Consumers |
|---|---|---|---|
| **Landing** | `/api/v1/public/leads` | Public (Rate-limited + Honeypot) | `landing/` |
| **Website Catalog & Tracking** | `/api/v1/public/offers`, `/api/v1/public/clinics/{id}`, `/api/v1/public/r/{refCode}`, `/api/v1/public/bookings` | Public (Rate-limited + 30m click dedup) | `website/` |
| **Auth** | `/api/v1/auth/**` | Public login/register/refresh; JWT for `/me`, `/change-password` | `dashboard/` |
| **Admin** | `/api/v1/admin/**` | JWT (`SUPER_ADMIN` / `FINANCE_ADMIN` / `SUPPORT_AGENT`) | `dashboard/` |
| **Doctor** | `/api/v1/doctor/**` | JWT (`DOCTOR` — tenant-scoped by JWT `clinicId`) | `dashboard/` |
| **Receptionist / Check-in** | `/api/v1/bookings/**` | JWT (`RECEPTIONIST` / `DOCTOR` — tenant-scoped) | `dashboard/` |
| **Blogger** | `/api/v1/blogger/**` | JWT (`BLOGGER`) | `dashboard/` |
| **Media & Receipts** | `/api/v1/uploads/clinic-photos/**` (public GET), `/api/v1/uploads/receipts/**` (JWT GET/POST) | Mixed | `dashboard/`, `website/` |
| **Health** | `/actuator/health` | Public | Railway / Monitoring |

## Response Envelope & Localization
- Every endpoint supports `Accept-Language: ar` (default) and `Accept-Language: en`.
- Standard JSON envelope:
  ```json
  {
    "success": true,
    "message": "Localized message",
    "data": {},
    "errors": null
  }
  ```
