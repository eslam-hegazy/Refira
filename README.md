# Refira (ريفيرا)

Performance-based affiliate platform connecting medical & aesthetic clinics with bloggers/content creators.
Clinics pay a commission only for confirmed, completed patient visits.

## Brand
| Item | Value |
|---|---|
| Primary | Deep Teal `#0F4C5C` |
| Accent (CTAs) | Gold `#F59E0B` |
| Backgrounds | `#FFFFFF`, `#F8FAFC` |
| Font | Cairo / IBM Plex Sans Arabic |
| Direction | RTL, Arabic-first |

## Tech Stack
- **Frontend:** React (Vite) + Tailwind CSS, React Router, React Hook Form + Zod, Axios
- **Backend:** Java 21, Spring Boot 3, Spring Data JPA, PostgreSQL, Flyway
- **Dashboard extras:** Spring Security + JWT, TanStack Table, Recharts

## Repository Layout
```
Refira/
├── brand/                  Logo files & brand guidelines
├── docs/                   Architecture, DB schema, API contracts
├── infra/                  Nginx configs, deploy scripts
│
├── landing/                Phase 1: pre-launch lead collection
│   ├── landing-frontend/   React: one-page site (sections/*)
│   └── landing-backend/    Spring: POST /api/v1/public/leads
│
├── website/                Phase 2: public marketplace & booking
│   ├── website-frontend/   React: home, offers, offer details, booking success
│   └── website-backend/    Spring: public offers, bookings, affiliate click tracking
│
├── dashboard/              Phase 3: multi-role management
│   ├── dashboard-frontend/ React: admin / doctor / receptionist / blogger
│   └── dashboard-backend/  Spring: auth, RBAC, bookings state machine, wallets, ledger
│
└── mobile/                 FUTURE (not started): React Native app using the same APIs
```

## Responsive & Cross-Browser Requirements (all frontends)
No native mobile app for now. Every frontend must work perfectly on phones, tablets, and desktops.

**Approach:** Mobile-first Tailwind. Design for 360px first, then scale up.

| Breakpoint | Width | Target |
|---|---|---|
| base | 360px+ | Phones (Android / iPhone) |
| `sm` | 640px+ | Large phones |
| `md` | 768px+ | iPad portrait / tablets |
| `lg` | 1024px+ | iPad landscape / small laptops |
| `xl` | 1280px+ | Desktop |
| `2xl` | 1536px+ | Large screens |

**Supported browsers** (last 2 versions): Chrome, Firefox, Safari (macOS + iOS), Edge, Samsung Internet, Opera.

**Rules**
- Touch targets ≥ 44×44px; no hover-only interactions.
- Sticky navbar collapses into a hamburger drawer below `lg`.
- Dashboard tables switch to stacked cards on mobile; sidebar becomes an off-canvas drawer.
- Use `dvh` units with `vh` fallback (iOS Safari address bar).
- Inputs use correct types (`tel`, `email`, `number`) with font-size ≥ 16px to prevent iOS zoom.
- Full RTL support via Tailwind logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`).
- Images: responsive `srcset`, WebP/AVIF, lazy-loading.
- Autoprefixer + `browserslist` configured in each frontend.
- PWA-ready (manifest + icons) so users can "Add to Home Screen" before a native app exists.

**Testing checklist before each release:** Chrome DevTools device mode, real Android phone, real iPhone (Safari), iPad, Firefox desktop, Lighthouse mobile score ≥ 90.

## Conventions

### Frontend (feature-based)
```
src/
├── app/          router, providers, route guards
├── pages/        route-level screens (thin, compose features)
├── features/     business features: components + hooks + api per feature
├── components/   shared UI (ui/ primitives, layout/, common/)
├── services/api/ axios instance + endpoint clients
├── hooks/        shared hooks
├── store/        global state (auth, affiliate ref, etc.)
├── lib/          validators (zod), constants, utils
├── assets/       images, icons, fonts
└── styles/       tailwind & global css
```
The landing page uses `sections/` instead of `pages/` + `features/` because it is a single page.

### Backend (package-by-feature)
```
com.refira.<app>/
├── <feature>/
│   ├── controller/   REST endpoints only, no business logic
│   ├── service/      business logic & transactions
│   ├── repository/   Spring Data JPA
│   ├── entity/       JPA entities
│   ├── dto/          request/response records (never expose entities)
│   └── mapper/       entity <-> dto
├── config/           CORS, beans, OpenAPI
├── security/         (dashboard) JWT, filters, tenant isolation
└── common/           exceptions + global handler, API response wrapper, rate limiting
```

## Database Ownership
- `landing-backend` has its **own small database** (`refira_landing`) with `pre_launch_leads`.
- `website-backend` and `dashboard-backend` share **one database** (`refira_core`).
  - **Flyway migrations live ONLY in `dashboard-backend`** (single owner of the schema).
  - `website-backend` uses `ddl-auto: validate` and never alters the schema.

## Build Phases
1. **Landing:** collect clinics & bloggers, validate demand.
2. **Website + dashboard (receptionist + admin):** real bookings, attribution, OTP visit confirmation.
3. **Blogger dashboard, wallets, escrow, settlements.**
