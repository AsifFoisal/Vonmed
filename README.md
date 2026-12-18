# Vonmed — Next-Gen Telehealth & Specialist Care Booking Platform

A production-grade Next.js App Router frontend for **Vonmed**, a Bangladesh-focused telehealth and specialist booking platform. Patients can find BMDC-verified specialists, book clinic or online slots, pay through SSLCommerz sandbox, consult an AI triage assistant, and manage prescriptions and invoices. Doctors run their schedule, patient queue and earnings from a dedicated workspace, while administrators verify doctors, manage users, departments, appointments and transactions.

The UI is built from the refreshed **Vonmed design system** and consumes the external **Vonmed REST API** configured through `NEXT_PUBLIC_API_URL`. This repository is **frontend-only**: there are no API route handlers, no database, no Drizzle/Postgres code and no mock data. The Companion Express + MongoDB API lives in the sibling `server/` directory.

---

## Live deployment

| Item | Status |
| --- | --- |
| Production URL | **Pending — not deployed yet** |
| Repository remote | None configured locally |

The build is Vercel-ready, but this workspace has no Git remote, Vercel CLI/token or deployment credentials, so a live URL could not be created from here. See [Deploying to Vercel](#deploying-to-vercel) for the exact steps; replace this row with the production URL once the first deployment is done.

---

## Features

### Public & patient-facing

- **Home** (`/`) — animated hero with specialty/location search, live platform stats, department grid, featured BMDC-verified specialists, how-it-works steps, rotating patient testimonials and emergency guidance (999 / 16263).
- **Find doctors** (`/doctors`) — URL-synced filters for search, department, city, BDT fee range, sort order and verified-only toggle with server pagination; save/unsave specialists.
- **Doctor profile** (`/doctors/[id]`) — profile, BMDC licence number, clinic, conditions treated, patient reviews, 14-day bookable slots grouped by date and a booking dialog with optional symptoms (≤500 chars) leading into checkout.
- **Vonmed AI assistant** (`/ai-assistant`) — multi-turn triage chat sending the latest 12 messages to `POST /ai/chat`; renders urgency badges, emergency 999 escalation, recommended departments and bookable specialist cards.
- **About** and **Contact** — editorial content, emergency/support cards, FAQ accordion and a validated support ticket form that surfaces the created ticket reference.
- **Checkout** (`/checkout/[appointmentId]`) — order summary, SSLCommerz sandbox notice, payment initialisation/redirect and pending-appointment cancellation that releases the slot.
- **Payment results** (`/payments/success|fail|cancel`) — read the callback's `appointmentId` / `tran_id`, verify the appointment through the API, show downloadable PDF invoice and retry/contact actions.
- **Profile** (`/profile`) — personal details, avatar upload via `POST /uploads`, password change, saved specialists for patients and professional credentials (department, BMDC licence, clinic, experience, fee, conditions treated) for operators.
- **Login / Register** — email + password and Google Identity Services sign-in; demo account quick-fill; password checklist; patient or doctor-operator role selection.
- **Patient dashboard** — overview KPIs and next appointment, upcoming/completed/cancelled appointment tabs (cancel with reason, review completed visits, downloadable invoice/prescription PDFs), payment history with receipts, saved specialists.

### Doctor / operator workspace (`/dashboard/operator`)

- Practice overview with live analytics, monthly volume/revenue charts, average rating and recent patient payments.
- Verification status banner reflecting admin review state.
- **Schedule** — 7-day planner for the next 14 days; create/edit/delete slots with date, start/end time, fee and mode, with overlap/booking error surfacing from the API.
- **Patients** — status/date-filtered queue; consultation drawer with patient visit history, attendance marking (`present`/`absent`), status workflow (`in-progress`, `completed`, `cancelled`), digital prescription builder (1–10 medications, advice ≤600 chars, notes ≤400 chars) and prescription PDF download.
- **Earnings** — net verified earnings, completion rate, rating, monthly revenue chart, monthly ledger and recent settlements.

### Admin console (`/dashboard/admin`)

- **Overview** — platform revenue, users, doctors, pending verifications, active appointments, revenue/department charts, role breakdown, recent contact tickets with resolve/reopen and shortcuts.
- **Doctors** — pending/approved/rejected verification tabs, search, licence document preview, approve/reject with feedback, verified-badge toggle and account suspension.
- **Users** — search, role filter, role reassignment, suspend/reactivate, with guards against changing your own role or suspending yourself.
- **Departments** — full CRUD for specialties with auto-generated slug, Lucide icon picker, active toggle and deactivate action.
- **Appointments** — platform-wide ledger with status/date filters, detail dialog, invoice PDF download and pagination.
- **Transactions** — SSLCommerz payment ledger with volume summary, status/date filters, party columns and pagination.

### Platform-wide

- JWT auth stored in `localStorage.vonmed_token` plus a JS-readable `vonmed_token` cookie.
- Edge `middleware.ts` verifying HS256 JWTs with `jose` + `JWT_SECRET`; role routing; callback URL preservation; per-role layout guards via `RoleGuard`.
- Automatic session-expiry handling on `401` and forced logout on `403` suspension.
- Light/dark theme (`next-themes`) with the Vonmed royal-blue palette and Plus Jakarta Sans throughout.
- Route-level loading skeletons (`/`, `/doctors`, `/profile`, `/dashboard/*`), empty states, error states with retry, 404, route error boundary and global error boundary.
- Responsive layouts with keyboard-navigable menus/dialogs, focus rings and reduced-motion support via `motion/react`'s `useReducedMotion`.
- All user notifications use Sonner toasts — native `alert`/`confirm`/`prompt` are blocked by ESLint (`no-alert: error`).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js **16.5.3** (App Router, Turbopack, React Compiler) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 via `@tailwindcss/turbopack` |
| Components | shadcn-style Radix UI primitives, `lucide-react` icons |
| Motion | `motion/react` (from the `motion` package, respects `prefers-reduced-motion`) |
| Data fetching | TanStack Query v5 |
| Forms & validation | `react-hook-form` + `zod` |
| Charts | Recharts **3.11.3** |
| Dates | `date-fns` |
| Theming | `next-themes` |
| Toasts | Sonner |
| Auth edge verification | `jose` (HS256) |
| Images & fonts | `next/image` with local + remote patterns, `next/font/google` |

---

## Getting started

### Prerequisites

- Node.js **20.9+** (see `engines` in `package.json`)
- npm
- A running **Vonmed API** (Express + MongoDB + Cloudinary/ImgBB + SSLCommerz sandbox + AI provider). The API lives in the sibling `server/` directory of this milestone and is not included in this repository.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the template and fill in real values:

```bash
cp .env.example .env.local
```

`.env.local` is gitignored. Only variables prefixed with `NEXT_PUBLIC_` are bundled into the browser; `JWT_SECRET` stays server-only.

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Ensure the API is reachable at the URL in `NEXT_PUBLIC_API_URL` (default `http://localhost:5000/api`).

### 4. Production check

```bash
npm run typecheck
npm run lint
npm run build
npm run start
```

---

## Environment variables

| Variable | Required | Exposed to browser | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Yes | Base URL of the Vonmed API including `/api` (e.g. `http://localhost:5000/api`). Falls back to `/api` if unset. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Yes | Public origin of this site, used for `metadataBase` / canonical URLs (e.g. `https://vonmed.vercel.app`). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional | Yes | Google OAuth 2.0 Web Client ID. If unset, Google sign-in degrades gracefully with an explanatory button. Authorised JavaScript origins must include your site origin. |
| `JWT_SECRET` | Yes | **No** | Same HS256 secret as the backend. Used only by `src/middleware.ts` to verify the `vonmed_token` cookie. |

---

## Test accounts

Seeded demo credentials from the Vonmed backend seed script:

| Role | Email | Password | Lands on |
| --- | --- | --- | --- |
| Admin | `admin@vonmed.com` | `Admin@1234` | `/dashboard/admin` |
| Doctor / Operator | `operator@vonmed.com` | `Doctor@1234` | `/dashboard/operator` |
| Patient | `patient@vonmed.com` | `Patient@1234` | `/dashboard/patient` |

The login screen also offers one-click quick-fill chips for these accounts.

---

## Backend API contract

- **Contract:** Vonmed API — every request targets `${NEXT_PUBLIC_API_URL}`.
- **Response envelope:** `{ "success": true, "data": ... }` or `{ "success": false, "message": "...", "errors": [{ "path": "...", "message": "..." }] }`.
- **Transport:** `src/lib/api.ts` (`apiFetch`) sends `cache: "no-store"`, attaches `Authorization: Bearer <token>` when a session exists, uses JSON unless the body is `FormData`, and clears the session + redirects on `401` (unless `skipAuthRedirect` is set). Suspended-account `403` responses trigger a forced logout. Binary PDFs are fetched with the bearer token by `downloadPdfBlob`.
- **Types:** all payloads are mirrored in `src/types/vonmed.ts`.

### Endpoints consumed

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/me` |
| Public | `GET /departments`, `GET /doctors`, `GET /doctors/featured`, `GET /doctors/:id`, `GET /doctors/:id/slots`, `GET /stats/public`, `GET /testimonials`, `POST /ai/chat`, `POST /contact` |
| User | `PATCH /users/me`, `PATCH /users/me/password`, `POST /uploads`, `GET /saved-doctors`, `POST /saved-doctors`, `DELETE /saved-doctors/:doctorId` |
| Patient | `POST /appointments`, `GET /appointments/mine`, `GET /appointments/:id`, `PATCH /appointments/:id/cancel`, `POST /reviews`, `GET /payments/mine`, `POST /payments/init`, `GET /appointments/:id/invoice`, `GET /appointments/:id/prescription.pdf` |
| Operator | `GET /slots/mine`, `POST /slots`, `PATCH /slots/:id`, `DELETE /slots/:id`, `GET /appointments/operator`, `PATCH /appointments/:id/status`, `PATCH /appointments/:id/attendance`, `POST /appointments/:id/prescription`, `GET /analytics/operator` |
| Admin | `GET /analytics/admin`, `GET /admin/doctors`, `PATCH /admin/doctors/:id/verify`, `PATCH /admin/doctors/:id/badge`, `GET /admin/users`, `PATCH /admin/users/:id/role`, `PATCH /admin/users/:id/suspend`, `GET /admin/appointments`, `GET /admin/transactions`, `GET /admin/contact-tickets`, `PATCH /admin/contact-tickets/:id`, `POST /departments`, `PATCH /departments/:id`, `DELETE /departments/:id` |

> If the backend is offline, screens show graceful error states with retry instead of fabricated data. Payments run in the **SSLCommerz sandbox** — the UI displays the sandbox checkout notice.

### Contract compatibility notes

- Contact ticket statuses follow the API enum `new` / `resolved`.
- Appointment responses do not include a `hasReview` flag. The patient appointments page tracks reviewed consultations locally in the session and also treats a `409` conflict from `POST /reviews` as "already reviewed".
- Doctor cards from the API do not include `nextAvailableSlot`; the card renders that block only when present and the profile page loads real slots from `/doctors/:id/slots` within the next 14 days.
- Payment objects expose `appointment` and optional `patient` / `doctor` parties; all UI reads guard those fields.
- `GET /departments` returns inactive departments for authenticated admins automatically (the admin page's `includeInactive=true` query is harmless).
- Admin and operator analytics responses use the server's `summary` / `monthly` / `recentPayments` and `revenueByMonth` / `topDepartments` / `roleBreakdown` shapes.
- AI chat input is capped client-side at 2000 characters and the request sends the last 12 messages ending with the user turn, matching the server validator.
- The former `/sslcommerz-sandbox` route is not part of this client.

---

## Auth & security model

1. On login/register/Google sign-in, the API's JWT is stored in `localStorage` (`vonmed_token`) **and** a JS-readable cookie (`vonmed_token`) so the edge middleware can verify it.
2. `src/middleware.ts` runs on `/dashboard/:path*`, `/profile`, `/checkout/:path*`, `/login` and `/register`. It verifies the JWT with `jose` (HS256, `JWT_SECRET`):
   - no/invalid token on a private route → `/login?callbackUrl=<encoded path>` (and clears an invalid cookie)
   - wrong role for a dashboard or `/checkout` → redirect to that user's own dashboard
   - signed-in user visiting `/login` or `/register` → redirect to their dashboard
3. Each dashboard layout wraps its pages in `RoleGuard`, and `AuthProvider` keeps the cached user fresh via `GET /auth/me` (suspended users are signed out on refresh).
4. API `401` responses clear the session and toast “Your session expired. Please sign in again.” A `403` suspension response logs the user out and notifies them once. Both are handled centrally in `AuthProvider`.
5. Post-auth redirects are sanitised — only same-origin absolute paths are honoured, and role-incompatible callback URLs fall back to the user's own dashboard.
6. Next.js 16 emits a deprecation notice suggesting `proxy.ts`; `middleware.ts` is intentionally kept because the Vonmed security contract specifies that filename.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server (Turbopack). |
| `npm run build` | Create an optimised production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript + `no-alert: error`). |
| `npm run typecheck` | `tsc --noEmit` strict type check. |

---

## Project structure

```text
nexmed/
├─ next.config.ts                 # React Compiler, Tailwind v4 loader, image remote patterns
├─ .env.example                   # Documented environment template
├─ public/
│  └─ images/                     # Local JPG assets (hero, about, doctor avatars)
├─ src/
│  ├─ middleware.ts               # jose HS256 JWT + role middleware
│  ├─ app/
│  │  ├─ layout.tsx               # Fonts, metadata, Theme/Query/Auth/Toaster providers
│  │  ├─ loading.tsx / error.tsx / global-error.tsx / not-found.tsx
│  │  ├─ page.tsx                 # Home (Navbar + HomeClient + Footer)
│  │  ├─ about/  contact/  ai-assistant/
│  │  ├─ doctors/                 # Directory + loading + [id] profile
│  │  ├─ checkout/[appointmentId]/
│  │  ├─ payments/                # success, fail, cancel
│  │  ├─ profile/                 # Profile + loading
│  │  ├─ login/  register/
│  │  └─ dashboard/
│  │     ├─ page.tsx               # Role-based /dashboard redirect
│  │     ├─ loading.tsx
│  │     ├─ patient/              # Overview, appointments, payments, saved
│  │     ├─ operator/             # Overview, schedule, patients, earnings
│  │     └─ admin/                # Overview, doctors, users, departments,
│  │                              # appointments, transactions
│  ├─ components/
│  │  ├─ ui/                      # Radix/shadcn-style primitives
│  │  ├─ layout/                  # Navbar, Footer, ThemeToggle
│  │  ├─ brand/                   # VonmedLogo
│  │  ├─ home/                    # HomeClient (hero, departments, doctors, testimonials)
│  │  ├─ doctors/                 # DoctorCard, DoctorsDirectory, DoctorProfileClient
│  │  ├─ departments/             # DepartmentIcon
│  │  ├─ dashboard/               # DashboardShell
│  │  ├─ auth/                    # RoleGuard, GoogleSignInButton
│  │  └─ motion/                  # Motion primitives
│  ├─ providers/                  # AuthProvider, QueryProvider, ThemeProvider
│  ├─ lib/                        # api.ts, utils.ts
│  └─ types/                      # vonmed.ts (API contract types)
```

Every route has a colocated `page.tsx`; loading states exist for the home, doctors directory, profile and dashboard segments, plus route-level and global error boundaries.

---

## Design system

- **Light theme:** canvas `#D9DADC`, surface `#FFFFFF`, elevated `#F6F7F9`, ink `#0D1117`, muted `#4B5563`, primary `#0066FF`, primary-deep `#0052CC`, accent `#A3C8FF`, coral `#FF6B57`.
- **Dark theme:** background `#080D17`, surface `#0F1726`, elevated `#172033`, primary `#4D94FF`, primary-deep `#3B82F6`, accent `#A3C8FF`.
- **Typography:** Plus Jakarta Sans for both display and body text (`font-display` / `font-sans`), loaded with `next/font`.
- **Primitives:** blue-tinted Tailwind v4 tokens (`bg-background`, `bg-surface`, `text-foreground`, `text-muted`, `border-border`, `bg-primary`, …) defined in `src/app/globals.css`, with pill buttons and the hero's blue glass-card treatment (`.hero-blue-card`, `.dept-pill`, `.hero-doctor-card`).
- **Motion:** `motion/react` entrance/reveal helpers gate animations behind `useReducedMotion`; counts and reveals degrade gracefully when motion is reduced.
- **Accessibility:** semantic landmarks, skip-to-content link, per-page h1, visible focus rings, ARIA labels on icon buttons and AA-conscious contrast.

---

## Deploying to Vercel

The project is Vercel-ready (`npm run build` passes). To publish it:

1. Create a Git repository (e.g. on GitHub) and push this project:
   ```bash
   git remote add origin https://github.com/<your-account>/vonmed.git
   git push -u origin master
   ```
2. In Vercel, **Add New → Project** and import the repository (framework preset: Next.js; no build command overrides needed).
3. Add these environment variables for **Production** and **Preview**:
   - `NEXT_PUBLIC_API_URL` — deployed Vonmed API URL ending in `/api`
   - `NEXT_PUBLIC_SITE_URL` — your Vercel production origin (e.g. `https://vonmed.vercel.app`)
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — optional; add the Vercel domain to the Google OAuth authorised JavaScript origins
   - `JWT_SECRET` — **exactly the same** HS256 secret configured on the backend
4. Deploy. After the first deployment, copy the production URL into the [Live deployment](#live-deployment) table above.
5. On the backend, allow the Vercel origin in CORS settings and set `NEXT_PUBLIC_SITE_URL` to the final domain so metadata and OpenGraph URLs resolve correctly.

---

## Notes & limitations

- A running Vonmed API backend is required for real data. It was not reachable from this workspace during development, so end-to-end flows against live data could not be executed here; all request/response payloads were reviewed against the sibling `server/` validators and serializers, and the client was verified with `npm run typecheck`, `npm run lint` and `npm run build`.
- Google sign-in requires a valid `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; otherwise the button explains that Google sign-in isn't configured.
- Payments use the SSLCommerz sandbox only.
- The AI assistant provides general health information and triage guidance, not diagnosis; emergency cases escalate to 999.
- `next.config.ts` allows remote images over `https` and over `http` on any host so locally hosted API/upload URLs render during development; tighten `remotePatterns` for a locked-down production deployment if needed.
