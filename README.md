# Base92 — Clinic Queue Management System

A full-stack, multi-tenant clinic queue and consultation workflow platform built with **Express 5**, **TypeScript**, **PostgreSQL (Drizzle ORM)**, **React 19**, **Redux Toolkit**, and **Tailwind CSS v4**.

Base92 enables clinics to onboard doctors and receptionists, manage daily consultation queues, support patient QR walk-ins and shared reception triage, broadcast live waiting-room TV displays, enforce strict role-based security, and monitor clinic throughput with privacy-safe analytics and audit logs.

---

## Key Capabilities

### Role-Based Portals (Option-1 Separation of Duties)
- **Clinic Admin (`/`)**:
  - Register a clinic + admin account, update clinic profile (`PATCH /api/clinics/me`), and review clinic staff counts and alerts.
  - Create, edit, deactivate (instant session revocation), and reactivate Doctors and Receptionists (`/staff`).
  - Configure weekly Monday–Sunday **Doctor Duty Schedules** (`doctor_schedules`).
  - Govern staff passwords: approve/reject staff password-change requests, handle escalated forgotten-password requests, or reset staff passwords directly.
  - Monitor live queues (read-only on clinical call-up), open/pause/resume/close queues, trigger one-click **Stale Queue Cleanup**, view the **Analytics Board** (`/analytics`), inspect the **Audit Log** (`/audit-logs`), and export **CSV reports**.
- **Receptionist (`/queues`, `/visit-requests`, `/monitor`)**:
  - Open, pause, resume, or close daily doctor queues and print waiting-room **QR Posters** or launch **TV Display Boards**.
  - Register walk-in, appointment, and priority patients manually (`Add Patient`) and cancel waiting/called tokens.
  - Triage walk-in patients from the shared **Multi-Doctor Visit Requests** desk (`/visit-requests`) into any open doctor queue.
- **Doctor (`/monitor`)**:
  - View and manage **only their own consultation queue** (`Call Next`, `Complete`, `Skip`, `No-Show`, `Mark Notified`).
  - Priority tokens automatically jump ahead of standard waiting tokens (`isPriority DESC, tokenNumber ASC`).
- **Patient (No Login Required)**:
  - **Direct Doctor Queue Join (`/q/:publicId`)**: Scan a doctor's QR poster to join with name, phone, and optional email (canonical duplicate phone checks prevent double booking).
  - **Shared Clinic Check-In (`/v/clinic/:clinicPublicId` -> `/v/:publicId`)**: Check in once with a visit reason and wait while reception assigns the right doctor, then auto-redirect to `/t/:publicId`.
  - **Live Token Tracker (`/t/:publicId`)**: Auto-refreshing token status with *"You Are Next in Line"* and *"It's Your Turn"* top banners, Web Audio chimes, browser notifications, and optional Resend turn email alerts.
  - **Waiting-Room TV Display Board (`/display/:publicId`)**: High-contrast, privacy-safe clinic screen displaying **Now Serving**, **Up Next** token numbers, embedded QR check-in, and turn chimes with zero patient PII.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Node.js 22, Express 5, TypeScript 7, Drizzle ORM, PostgreSQL 16, Zod 4 |
| **Auth & Security** | `jsonwebtoken` (HS256 + `issuer`/`audience`), `bcrypt` (12 rounds), `helmet`, `cors`, `express-rate-limit`, `tokenVersion` + `isActive` session revocation |
| **Logging & Email** | `pino`, `pino-http` (`X-Request-Id` correlation + secret/PII redaction), Resend HTTP API |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Redux Toolkit, React Router 7, React Hook Form + Zod, Axios, Lucide React, `qrcode.react`, Sonner |
| **Testing & DevOps** | Jest 30, Supertest, Docker + Docker Compose, GitHub Actions CI/CD, Render + Netlify ready |

---

## Repository Structure

```text
ClinicQueueSystem/
├── .github/workflows/ci.yml   # CI pipeline: Server build/migrations/Jest/audit + Client build/lint/audit + Docker
├── Client/                    # React + Vite + Tailwind frontend
│   ├── src/
│   │   ├── api/               # Axios client & endpoint wrappers (auth, clinic, queue, staff, visitRequest, publicQueue)
│   │   ├── components/        # DashboardShell, NotificationBanner, AnalyticsCharts, DoctorScheduleModal, QrCodeDialog, UI primitives
│   │   ├── lib/               # Turn sound/browser alerts, CSV blob download, IST formatters
│   │   ├── pages/             # Overview, Queues, VisitRequests, LiveMonitor, Staff, Analytics, AuditLogs, Settings & Public pages
│   │   ├── schemas/           # Zod form schemas
│   │   ├── store/             # Redux Toolkit slices (authSlice, dashboardSlice)
│   │   └── types/             # Frontend TypeScript interfaces
│   └── .env.example
├── Server/                    # Express + Drizzle PostgreSQL API
│   ├── src/
│   │   ├── __tests__/         # Jest unit (unit.test.ts) & Supertest PostgreSQL integration tests (api.rbac-and-auth.test.ts)
│   │   ├── config/            # Zod-validated env.ts & PostgreSQL pool db.ts
│   │   ├── controllers/       # Route handlers
│   │   ├── drizzle/           # schema.ts + SQL migrations (0000–0009) + migrate.ts
│   │   ├── middleware/        # requireAuth, requireRole, rate limiters, Zod validators, errorMiddleware
│   │   ├── routes/            # auth, clinic, doctor, staff, queue, visitRequest, publicQueue
│   │   ├── services/          # Transactional domain logic, analytics SQL aggregations, audit logging, stale cleanup
│   │   ├── types/             # Shared backend domain types
│   │   ├── utils/             # JWT, Pino logger, Resend mailer, CSV escaping, phone normalization, queue rules
│   │   └── validators/        # Request Zod schemas
│   ├── Dockerfile             # Multi-stage Node 22 Alpine production image running migrations on boot
│   └── .env.example
├── docker-compose.yml         # Local Postgres 16 + Server stack
├── netlify.toml               # Client build, security headers, SPA fallback & /api/* proxy template
├── render.yaml                # Render Blueprint (PostgreSQL DB + Docker Web Service)
├── README.md
└── DECISION.md                # Architectural decision log & build journey
```

---

## Database Schema (PostgreSQL + Drizzle ORM)

Managed via SQL migrations under `Server/src/drizzle/migrations/`:

1. **`clinics`**: Multi-tenant clinic profiles (`id`, `publicId`, `name`, `address`, `phone`).
2. **`users`**: Admins, receptionists, and doctors (`email` case-insensitive unique, `passwordHash`, `role`, `isActive`, `tokenVersion`).
3. **`doctors`**: Doctor profiles linked to `users` and `clinics` (`specialization`).
4. **`doctor_schedules`**: Weekly consultation hours per doctor (`dayOfWeek` `0–6`, `startTime`, `endTime`, `isActive`).
5. **`queues`**: Daily per-doctor queues (`publicId`, `queueDate`, `status`: `open | paused | closed`, `lastTokenNumber`).
6. **`tokens`**: Queue tokens (`publicId`, `tokenNumber`, `patientName`, `patientPhone`, optional `patientEmail`, `status`, `source`: `walk_in | appointment`, `isPriority`, `notifiedAt`, `calledAt`, `completedAt`).
7. **`visit_requests`**: Multi-doctor reception triage requests (`publicId`, `reason`, `preferredDoctorId`, `status`: `pending | assigned | cancelled`, assigned queue & token link).
8. **`password_reset_tokens`**: Single-use SHA-256 hashed Admin email reset tokens with expiry.
9. **`password_change_requests`**: Admin-governed staff password change permissions and forgotten-password escalations.
10. **`audit_logs`**: Immutable clinic-scoped activity trail (`clinic`, `staff`, `password`, `queue`, `token`, `schedule`, `visit_request`) without patient PII or secrets.

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js 22+** and npm
- **PostgreSQL 16+** (local install or via `docker compose up -d postgres`)

### 1. Configure Environment Variables

**Backend (`Server/.env`)** — copy from [Server/.env.example](Server/.env.example):
```env
NODE_ENV=development
PORT=5001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/clinic_queue
DB_SSL=false
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
JWT_EXPIRES_IN=1h
COOKIE_SAME_SITE=lax
CLIENT_URL=http://localhost:5173
RESET_TOKEN_TTL_MINUTES=15
MAIL_FROM=onboarding@resend.dev
RESEND_API_KEY=
```

**Frontend (`Client/.env`, optional)** — Vite automatically proxies `/api` to `http://localhost:5001` via [Client/vite.config.ts](Client/vite.config.ts). For custom API origins, copy [Client/.env.example](Client/.env.example).

### 2. Install, Migrate & Run

```powershell
# 1. Start PostgreSQL (skip if using local Postgres directly)
docker compose up -d postgres

# 2. Install Backend dependencies, apply migrations & start API server
cd Server
npm install --legacy-peer-deps
npm run db:migrate
npm run dev

# 3. In a second terminal, install Frontend dependencies & start Vite dev server
cd Client
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Testing, Builds & Code Quality

### Server
```powershell
cd Server
npm run build            # Compile TypeScript (src -> dist)
npx drizzle-kit check    # Validate Drizzle schema matches generated SQL migrations
npm test                 # Compile test build (dist-test) + run Jest unit & Supertest PostgreSQL suites
npm run test:unit        # Run pure unit tests without requiring PostgreSQL
npm audit --omit=dev     # Audit runtime dependencies
```

### Client
```powershell
cd Client
npm run build            # TypeScript project check (tsc -b) + Vite production bundle
npm run lint             # ESLint validation
npm audit --omit=dev     # Audit runtime dependencies
```

---

## API Overview

All protected routes verify JWT (`HttpOnly` cookie or `Authorization: Bearer <token>`), `isActive`, `tokenVersion`, and `clinicId`.

- **Health**: `GET /health` (`SELECT 1` DB readiness probe)
- **Auth & Password Governance**:
  - `POST /api/register`, `POST /api/login`, `POST /api/logout`, `GET /api/me`
  - `PATCH /api/me/password`, `POST /api/me/password-request`, `GET /api/me/password-requests`
  - `POST /api/forgot-password`, `POST /api/reset-password`
- **Clinic, Analytics, Audit Log & Schedules**:
  - `GET /api/clinics/me`, `PATCH /api/clinics/me`, `GET /api/clinics/me/staff`
  - `GET /api/clinics/me/analytics?range=today|7d|30d`, `GET /api/clinics/me/analytics/export` (CSV)
  - `GET /api/clinics/me/audit-logs`, `GET /api/clinics/me/audit-logs/export` (CSV)
  - `GET /api/clinics/me/schedules`, `GET /api/doctors`, `GET /api/doctors/:id/schedules`, `PUT /api/doctors/:id/schedules`
- **Staff Management (`Admin` only)**:
  - `GET /api/staff`, `POST /api/staff`, `PATCH /api/staff/:id`, `PATCH /api/staff/:id/deactivate`, `PATCH /api/staff/:id/reactivate`, `PATCH /api/staff/:id/reset-password`
  - `GET /api/staff/password-requests`, `PATCH /api/staff/password-requests/:id/approve`, `PATCH /api/staff/password-requests/:id/reject`
- **Queues & Tokens**:
  - `GET /api/queues`, `POST /api/queues`, `PATCH /api/queues/:id/status`, `POST /api/queues/cleanup-stale`
  - `GET /api/queues/:id/tokens`, `POST /api/queues/:id/tokens`
  - `POST /api/queues/:id/next`, `PATCH /api/queues/:id/tokens/:tokenPublicId/{complete,skip,no-show,notified,cancel}`
- **Multi-Doctor Visit Requests (Desk)**:
  - `GET /api/visit-requests`, `POST /api/visit-requests/:id/assign`, `PATCH /api/visit-requests/:id/cancel`
- **Public Patient & TV Endpoints**:
  - `GET /api/public/queues/:publicId`, `POST /api/public/queues/:publicId/join`, `GET /api/public/queues/:publicId/display`
  - `GET /api/public/tokens/:publicId`
  - `GET /api/public/clinics/:publicId`, `POST /api/public/clinics/:publicId/visit-requests`, `GET /api/public/visit-requests/:publicId`

---

## Production Deployment (Render + Netlify)

1. **Backend on Render (Docker + PostgreSQL)**
   - Connect the repository to Render using [render.yaml](render.yaml) (provisions `clinic-queue-db` and the Docker web service `clinic-queue-api` via [Server/Dockerfile](Server/Dockerfile), which runs `migrate.js` automatically before starting the API).
   - Set `CLIENT_URL` on Render to your deployed Netlify origin (`https://<your-site>.netlify.app`).
   - Verify your sending domain on [Resend](https://resend.com/domains) and configure `MAIL_FROM` + `RESEND_API_KEY` on Render so admin password resets and patient turn emails deliver to external recipients.
2. **Frontend on Netlify**
   - Deploy `Client/` using [netlify.toml](netlify.toml) (`base = "Client"`, `command = "npm run build"`, `publish = "dist"`).
   - Once Render provides your live service URL, uncomment the `/api/*` redirect block in [netlify.toml](netlify.toml) replacing `<your-render-service>.onrender.com`, and set `VITE_API_URL=/api` in Netlify environment variables so auth cookies remain first-party.
