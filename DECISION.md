# Architectural Decisions & Engineering Journey (`Base92` Clinic Queue System)

This document captures the concrete product, security, architecture, and deployment decisions made while building **Base92 Clinic Queue System**, along with what was implemented at each stage.

---

## 1. End-to-End Build Journey

1. **Multi-Tenant Core API & Database Schema (`Server/`)**:
   - Built an Express 5 + TypeScript backend backed by PostgreSQL and Drizzle ORM (`clinics`, `users`, `doctors`, `queues`, `tokens`).
   - Enforced strict clinic tenant isolation (`clinicId` checks on every staff/queue/doctor query) and atomic sequential token numbering (`lastTokenNumber` incremented under `SELECT ... FOR UPDATE`).
2. **Auth Hardening, Validation & Queue Safety**:
   - Added immediate session revocation via database-backed `tokenVersion` and `isActive` checks in `auth.middleware.ts`, pinned `HS256` algorithm + issuer/audience in `jwt.ts`, and lowered request body limits to `100kb`.
   - Tightened Zod validators (`strongPasswordSchema`, strict email normalization, canonical phone validation) and wired rate limiters (`express-rate-limit`) on auth, registration, and public patient endpoints.
   - Blocked walk-ins on `paused` and `closed` queues, prevented duplicate active bookings per phone number, and prioritized `isPriority` tokens ahead of standard waiting tokens (`ORDER BY is_priority DESC, token_number ASC`).
3. **CI/CD & Containerization**:
   - Added multi-stage [Dockerfile](Server/Dockerfile), [docker-compose.yml](docker-compose.yml), [render.yaml](render.yaml), [netlify.toml](netlify.toml), and GitHub Actions CI/CD ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
4. **React + Tailwind + Redux Frontend (`Client/`)**:
   - Built the clinic portal (`Base92`) with React 19, TypeScript, Vite, Tailwind CSS v4, Redux Toolkit, React Hook Form + Zod, Lucide icons, `qrcode.react`, and Sonner.
   - Implemented role-tailored views for Clinic Admins, Receptionists, Doctors, and public patient QR check-in (`/q/:publicId`) + live tracking (`/t/:publicId`).
5. **Strict Option-1 RBAC Enforcement**:
   - Refined role separation across both backend routes and frontend dashboards (`OverviewPage`, `QueuesPage`, `LiveMonitorPage`):
     - Admins manage clinic settings, staff onboarding/lifecycle, password governance, analytics, and audit trails, with read-only visibility into active consultations.
     - Receptionists open/pause/close queues, register walk-in/appointment/priority patients, and triage visit requests.
     - Doctors exclusively control clinical queue progression (`Call Next`, `Complete`, `Skip`, `No-Show`, `Mark Notified`) scoped strictly to their own queue (`doctors.userId === req.user.userId`).
6. **Clinic Editing, Staff Lifecycle & Password Governance**:
   - Added clinic profile editing (`PATCH /api/clinics/me`), doctor/staff editing (`PATCH /api/staff/:id`), deactivate/reactivate endpoints, and an **Admin-governed staff password workflow** (`password_change_requests` + Resend email reset tokens for Clinic Admins).
7. **Pre-Deployment Hardening (`pino` + Automated Test Suite)**:
   - Replaced all `console.*` calls with structured `pino` + `pinoHttp` logging (`X-Request-Id` tracing and automatic `[REDACTED]` masking of auth headers, cookies, passwords, reset tokens, and patient contacts).
   - Fixed canonical Indian 10-digit vs `+91` phone normalization (`normalizePhone`) and built a permanent Jest + Supertest unit and PostgreSQL integration test suite.
8. **Analytics Board, Audit Trail, Email Alerts, TV Display & Operational Roadmap**:
   - Built `GET /api/clinics/me/analytics` (`Today` / `7d` / `30d` SQL aggregations + interactive charts & per-doctor breakdown).
   - Built immutable `audit_logs` tracking across all clinic, staff, schedule, password, queue, token, and visit-request mutations with `/audit-logs` filtering.
   - Wired email-only turn notifications (`notifiedAt` -> Resend via optional `patientEmail`), top `NotificationBanner` alerts, Web Audio chimes, and Web Browser notifications across dashboard and `/t/:publicId`.
   - Built the privacy-safe Waiting-Room TV Display Board (`/display/:publicId`), dedicated `@media print` QR Poster in `QrCodeDialog`, automatic + one-click End-of-Day Stale Queue Cleanup, Doctor Duty Schedules (`doctor_schedules`), formula-safe CSV exports, and the Multi-Doctor Visit Requests triage desk (`visit_requests`).

---

## 2. Key Architectural & Product Decisions

### Decision 1: Option-1 RBAC (Separation of Duties)
- **Context**: Needed to choose whether Clinic Admins can intervene in live patient consultations (`Call Next`, `Complete`, `Skip`, `No-Show`, `Notify`) or whether Admin monitoring should stay read-only while doctors run consultations.
- **Decision**: Locked in **Option 1** on both Express route middleware (`requireRole("doctor")` on consultation action routes + doctor ownership check in `queueOperations.service.ts`) and UI (`LiveMonitorPage.tsx`). Reception and Admin retain queue lifecycle (`open`, `pause`, `resume`, `close`), desk token issuance, and `cancel` powers.
- **Trade-off**: Prevents accidental clinical intervention by non-clinical admins in multi-doctor clinics; in solo-practitioner setups the practitioner simply signs in with a Doctor account (or uses a separate Admin account for configuration).

### Decision 2: Stateful JWT Revocation via `tokenVersion` & `isActive`
- **Context**: Stateless JWTs normally remain valid until expiry even after a user clicks **Log out**, changes their password, or gets deactivated by an Admin.
- **Decision**: Added `tokenVersion` (integer) and `isActive` (boolean) to `users`, checked on every authenticated request in `auth.middleware.ts`. Logout, staff deactivation, password changes, and password resets atomically increment `tokenVersion`.
- **Trade-off**: Adds one indexed primary-key lookup per authenticated request in PostgreSQL in exchange for instant session invalidation without maintaining a separate Redis token blocklist.

### Decision 3: Admin-Governed Staff Passwords (vs Self-Service Staff Resets)
- **Context**: Clinic staff accounts (`doctor`, `receptionist`) are clinic-managed roles rather than independent consumer signups.
- **Decision**: Clinic Admins retain standard self-service password change and Resend email `/forgot-password` recovery (`password_reset_tokens` stored as SHA-256 hashes). Staff members must either submit a change-permission request (single-use, 24-hour Admin approval window in `password_change_requests`) or escalate forgotten passwords to their Clinic Admin, who can also issue direct resets (`PATCH /api/staff/:id/reset-password`).
- **Trade-off**: Prevents compromised staff email accounts from resetting clinic credentials silently while keeping full auditability.

### Decision 4: Email-Only Patient Turn Alerts (`notifiedAt`) — No SMS / WhatsApp
- **Context**: Evaluated connecting `notifiedAt` to SMS/WhatsApp gateways (Twilio) vs transactional email + in-browser alerts.
- **Decision**: Removed SMS/WhatsApp dependencies and standardized external messaging on **Resend email** (`Server/src/utils/mailer.ts`) using an optional `patientEmail` column on `tokens` and `visit_requests`, paired with live Web Audio chimes, Browser Notification API prompts, and top UI `NotificationBanner` alerts on `/t/:publicId` and the staff dashboard.
- **Trade-off**: Keeps infrastructure single-provider (Resend) with zero third-party telephony costs or compliance overhead; patients who omit email still receive real-time in-browser/sound alerts on `/t/:publicId` and waiting-room TV updates.

### Decision 5: Zero-PII Guarantee on Analytics, CSV Reports, TV Screen, Public Tracker & Audit Logs
- **Context**: Healthcare waiting rooms and management reports must minimize exposure of patient personal information.
- **Decision**:
  - `GET /api/clinics/me/analytics`, `GET /api/clinics/me/analytics/export`, and `GET /api/public/queues/:publicId/display` query only counts, token numbers, flags, and timestamps — never `patientName`, `patientPhone`, or `patientEmail`.
  - `GET /api/public/tokens/:publicId` and `GET /api/public/visit-requests/:publicId` expose status, queue/triage position, clinic/doctor metadata, and timestamps without returning patient PII.
  - `audit_logs` records actor identity, entity references, and token numbers while intentionally omitting patient personal data and secret values.
  - CSV exports prefix cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` to prevent spreadsheet formula injection.

### Decision 6: Canonical Phone Normalization (`91` + 10 Digits)
- **Context**: `+919876500001`, `919876500001`, and `9876500001` represent the same Indian mobile number and previously bypassed duplicate booking checks when formatted differently.
- **Decision**: Standardized `normalizePhone` (`Server/src/utils/phone.ts`) so 10-digit numbers normalize to `91<10-digits>`, applied consistently on queue joins, staff token creation, and public clinic visit requests.
- **Trade-off**: Assumes 10-digit unprefixed entries belong to `+91`; international numbers must be entered with their explicit country code (`+1...`, `+44...`, etc.).

### Decision 7: TypeScript 7 (`tsc`) + Jest ESM Test Compilation (`dist-test/`)
- **Context**: `Server/` uses `"typescript": "^7.0.2"` (native compiler) and `"type": "module"`, while `ts-jest@29` requires the legacy TypeScript <7 JS compiler API.
- **Decision**: Configured [tsconfig.test.json](Server/tsconfig.test.json) to compile `src/` + `src/__tests__/` into `dist-test/` in ~0.5s with full type checking, then execute Jest natively with `--experimental-vm-modules` and `transform: {}` against real PostgreSQL in both local runs and GitHub Actions CI (`postgres:16-alpine` service container).

### Decision 8: Render + Netlify Deployment With First-Party `/api/*` Proxy Option
- **Context**: Hosting `Client` on `*.netlify.app` and `Server` on `*.onrender.com` across different root domains causes modern browsers that block third-party cookies to drop `HttpOnly` auth cookies on refresh.
- **Decision**: Added an optional Netlify `/api/* -> https://<your-render-service>.onrender.com/api/:splat` `200` proxy rule in [netlify.toml](netlify.toml) paired with `VITE_API_URL=/api` (with bearer token hydration also kept in memory in `authSlice.ts`).
- **Trade-off**: Proxying through Netlify keeps cookies strictly first-party without buying a custom domain up front, while `render.yaml` and `Server/Dockerfile` remain standard and portable to any container host.
