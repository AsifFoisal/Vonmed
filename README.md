# Vonmed — Telehealth & Specialist Booking Client

A production-grade Next.js App Router frontend for **Vonmed**, a Bangladesh-focused telehealth and specialist booking platform. Patients can find BMDC-verified specialists, book clinic or online slots, pay through SSLCommerz sandbox, consult an AI triage assistant, and manage prescriptions and invoices. Doctors run their schedule, patient queue and earnings from a dedicated workspace, while administrators verify doctors, manage users, departments, appointments and transactions.

The app consumes the fixed **Vonmed API v1.0** (a separate Express + MongoDB service) and contains **no backend code, no mock API data and no invented endpoints**.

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

- **Home** — hero with live platform stats, specialty browsing, featured verified doctors, how-it-works, testimonials, trust/verification story and emergency guidance (999 / 16263).
- **Find doctors** (`/doctors`) — search, specialty chips, city filter, sort, pagination, filters synced with the URL, save/unsave specialists.
- **Doctor profile** (`/doctors/[id]`) — profile, BMDC licence, conditions treated, patient reviews, bookable slots grouped by date (online / in-person) and booking entry.
- **Checkout** (`/checkout/[appointmentId]`) — order summary, SSLCommerz sandbox notice, gateway initialisation and redirect.
- **Payment results** (`/payments/success|fail|cancel`) — verifies the appointment status with the backend rather than trusting URL parameters; cancel view releases the held slot.
- **Vonmed AI assistant** (`/ai-assistant`) — Markdown chat with triage urgency, 999 escalation notice, suggested departments/doctors and conversation reset.
- **About** and **Contact** — realistic editorial content and a validated support ticket form.
- **Profile** (`/profile`) — personal details, avatar upload, password change, saved doctors and doctor professional credentials; supports `?tab=` deep links.
- **Login / Register** — email + password and Google Identity Services sign-in; demo account quick-fill; password strength checklist; role choice on registration.
- **Patient dashboard** — overview, upcoming/completed/cancelled appointments (cancel with reason, review completed visits), payments and saved specialists.

### Doctor / operator workspace (`/dashboard/operator`)

- Practice overview with live analytics, monthly performance chart, rating and recent payments.
- Verification status banner reflecting admin review state and feedback.
- **Schedule planner** — weekly calendar, create/edit/delete slots with duration presets, fee and mode; booked and closed slots are locked.
- **Patients & consultations** — filter by date/status; record sheet with patient history, attendance marking, status workflow (`pending → confirmed → in-progress → completed`), cancellation with reason, prescription issuing, invoice/PDF downloads.
- **Earnings** — monthly revenue chart, revenue snapshot and payment records with paid invoices.

### Admin console (`/dashboard/admin`)

- Platform overview — revenue, users, doctors, pending verifications, active appointments, revenue/role/department charts and shortcuts.
- **Doctor verification** — pending/approved/rejected tabs, search, licence preview, approve/reject with feedback, verified-badge toggle and account suspension.
- **Users & roles** — search, role filter, role reassignment, suspend/restore, with protection against changing your own role or suspending yourself.
- **Departments** — full CRUD for specialties with auto-generated slug, icon picker and public visibility switch.
- **Appointments** — platform-wide read-only ledger with date/status filters and pagination.
- **Transactions** — SSLCommerz payment ledger with volume summary, search, status filters, invoice downloads and pagination.

### Platform-wide

- JWT auth stored in `localStorage.vonmed_token` plus a JS-readable `vonmed_token` cookie.
- Edge `middleware.ts` verifying HS256 JWTs with `jose` + `JWT_SECRET`; role routing; callback URL preservation; per-layout `RoleGuard`.
- Automatic session-expiry handling on `401` and forced logout on `403` suspension.
- Light/dark theme (`next-themes`) with the Vonmed palette, Plus Jakarta Sans headings and Inter body text.
- Loading skeletons, empty states, error states with retry, 404, route error boundary and global error boundary.
- Responsive from 360px phones to 1440px+ desktops, accessible landmarks, skip link, focus rings and reduced-motion support.
- All user notifications use Sonner toasts — native `alert`/`confirm`/`prompt` are blocked by ESLint.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js **16.5.3** (App Router, Turbopack, React Compiler) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 via `@tailwindcss/turbopack` |
| Components | shadcn-style Radix UI primitives, `lucide-react` icons |
| Motion | `motion/react` (respects `prefers-reduced-motion`) |
| Data fetching | TanStack Query v5 |
| Forms & validation | `react-hook-form` + `zod` |
| Charts | Recharts **3.11.3** (dynamically imported, client-only) |
| Dates | `date-fns` |
| Theming | `next-themes` |
| Toasts | Sonner |
| Auth edge verification | `jose` (HS256) |
| Markdown | `react-markdown` + `remark-gfm` |
| Images & fonts | `next/image` (via `SafeImage`), `next/font/google` |

---

## Getting started

### Prerequisites

- Node.js **20.9+** (see `engines` in `package.json`)
- npm
- A running instance of the **Vonmed API v1.0** backend (Express + MongoDB + Cloudinary/ImgBB + SSLCommerz sandbox + AI provider). The backend lives in a separate repository and is **not** included here.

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
| `NEXT_PUBLIC_API_URL` | Yes | Yes | Base URL of the Vonmed API including `/api` (e.g. `http://localhost:5000/api`). |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Yes | Public origin of this site, used for `metadataBase` / canonical URLs (e.g. `https://vonmed.vercel.app`). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional | Yes | Google OAuth 2.0 Web Client ID. If unset, Google sign-in degrades gracefully with a toast. Authorised JavaScript origins must include your site origin. |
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

- **Contract:** Vonmed API v1.0 — every request targets `${NEXT_PUBLIC_API_URL}`.
- **Response envelope:** `{ "success": true, "data": ... }` or `{ "success": false, "message": "...", "errors": [{ "path": "...", "message": "..." }] }`.
- **Transport:** `src/lib/api.ts` uses `cache: "no-store"`, `credentials: "omit"` and an `Authorization: Bearer <token>` header when a session exists. Only network errors, `408`, `429` and `5xx` responses are retried automatically.
- **Types:** all payloads are mirrored in `src/types/api.ts`.

### Endpoints consumed

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/me` |
| Public | `GET /departments`, `GET /doctors`, `GET /doctors/featured`, `GET /doctors/:id`, `GET /doctors/:id/slots`, `GET /stats/public`, `GET /testimonials`, `POST /ai/chat`, `POST /contact` |
| User | `PATCH /users/me`, `PATCH /users/me/password`, `POST /uploads`, `GET /saved-doctors`, `POST /saved-doctors`, `DELETE /saved-doctors/:doctorId` |
| Patient | `POST /appointments`, `GET /appointments/mine`, `GET /appointments/:id`, `PATCH /appointments/:id/cancel`, `POST /reviews`, `GET /payments/mine`, `POST /payments/init`, `GET /appointments/:id/invoice`, `GET /appointments/:id/prescription.pdf` |
| Operator | `GET /slots/mine`, `POST /slots`, `PATCH /slots/:id`, `DELETE /slots/:id`, `GET /appointments/operator`, `PATCH /appointments/:id/status`, `PATCH /appointments/:id/attendance`, `POST /appointments/:id/prescription`, `GET /analytics/operator` |
| Admin | `GET /analytics/admin`, `GET /admin/doctors`, `PATCH /admin/doctors/:id/verify`, `PATCH /admin/doctors/:id/badge`, `GET /admin/users`, `PATCH /admin/users/:id/role`, `PATCH /admin/users/:id/suspend`, `GET /admin/appointments`, `GET /admin/transactions`, `POST /departments`, `PATCH /departments/:id`, `DELETE /departments/:id` |

> If the backend is offline, public screens show graceful error states with retry instead of fabricated data. Payments run in the **SSLCommerz sandbox** — the UI displays “Payments are processed securely via SSLCommerz sandbox in this demo.”

---

## Auth & security model

1. On login/register/Google sign-in, the API's JWT is stored in `localStorage` (`vonmed_token`) **and** a JS-readable cookie (`vonmed_token`) so the edge middleware can verify it.
2. `src/middleware.ts` runs on `/dashboard/:path*`, `/profile`, `/checkout/:path*`, `/login` and `/register`. It verifies the JWT with `jose` (HS256, `JWT_SECRET`):
   - no/invalid token on a private route → `/login?callbackUrl=<encoded path>`
   - wrong role for a dashboard → redirect to that user's own dashboard
   - signed-in user visiting `/login` or `/register` → redirect to their dashboard
3. Each dashboard layout wraps its pages in `RoleGuard`, and `AuthProvider` keeps the cached user fresh via `GET /auth/me`.
4. API `401` responses clear the session and toast “Your session expired. Please sign in again.” A `403` suspension response logs the user out and notifies them. Both are handled centrally in `AuthProvider`.
5. Post-auth redirects are sanitised — only same-origin absolute paths are honoured, and role-incompatible callback URLs fall back to the user's own dashboard.
6. Next.js 16 emits a deprecation notice suggesting `proxy.ts`; `middleware.ts` is intentionally kept because the project security contract specifies that filename.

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
├─ middleware.ts                  # jose HS256 JWT + role middleware
├─ next.config.ts                 # React Compiler, Tailwind v4 loader, image hosts
├─ .env.example                   # Documented environment template
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx               # Fonts, metadata, skip link, providers
│  │  ├─ loading.tsx / error.tsx / global-error.tsx / not-found.tsx
│  │  ├─ (auth)/                  # /login, /register (split layout)
│  │  ├─ (marketing)/             # /, /doctors, /doctors/[id], /checkout/[id],
│  │  │                           # /payments/*, /ai-assistant, /about, /contact, /profile
│  │  └─ dashboard/
│  │     ├─ page.tsx              # Role-based /dashboard redirect
│  │     ├─ patient/              # Overview, appointments, payments, saved
│  │     ├─ operator/             # Overview, schedule, patients, earnings
│  │     └─ admin/                # Overview, doctors, users, departments,
│  │                              # appointments, transactions
│  ├─ components/
│  │  ├─ ui/                      # Radix/shadcn-style primitives
│  │  ├─ common/                  # EmptyState, ErrorState, badges, PDF button, etc.
│  │  ├─ dashboard/               # Shell, page header, stat cards, charts
│  │  ├─ doctors/                 # Doctor cards
│  │  ├─ auth/                    # RoleGuard, Google button, password checklist
│  │  ├─ payments/                # Payment result client
│  │  ├─ auth-provider.tsx        # Session state, login/logout, 401/403 handling
│  │  ├─ query-provider.tsx       # TanStack Query defaults
│  │  └─ providers.tsx            # Theme + Query + Auth + Toaster
│  ├─ hooks/                      # useDebouncedValue, useSavedDoctors
│  ├─ lib/                        # api, errors, session, roles, validation,
│  │                              # query-keys, adapters, appointments, utils
│  └─ types/                      # api.ts contract types, google.d.ts
```

Every route's `page.tsx` is a server component that exports `metadata` (including OpenGraph) and renders a colocated `*Client.tsx`. Private dashboard routes are `noindex, nofollow`.

---

## Design system

- **Light theme:** background `#F6FAF9`, primary `#0F766E`, white surfaces, soft teal-tinted shadows.
- **Dark theme:** background `#071317`, surface `#0D2024`, elevated `#122A2F`, primary `#2DD4BF`.
- **Typography:** Plus Jakarta Sans for headings (`font-display`), Inter for body text, loaded with `next/font`.
- **Cards:** 16px radius (`rounded-card`), equal-height grids (`auto-rows-fr`, `h-full flex flex-col`) with actions pinned to the bottom.
- **Accessibility:** semantic landmarks, `<main id="main-content">`, h1 per page, visible focus rings, ARIA labelling on icon buttons, screen-reader data tables behind charts, and AA-conscious contrast.
- **Motion:** entrance and micro animations use `motion/react` with `useReducedMotion` checks; charts are client-only via `next/dynamic(..., { ssr: false })`.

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

> **Current status:** deployment is blocked in this environment because there is no Git remote and no Vercel CLI/login/token available. Nothing has been published yet; the app has been verified locally with `npm run typecheck`, `npm run lint`, `npm run build` and a `next start` smoke test.

---

## Notes & limitations

- A running Vonmed API backend is required for real data. It was not present in this workspace during development, so end-to-end flows against live data could not be executed here; all screens were verified against the typed contract and production build.
- Google sign-in requires a valid `NEXT_PUBLIC_GOOGLE_CLIENT_ID`; otherwise the button explains that Google sign-in isn't configured.
- Payments use the SSLCommerz sandbox only.
- The AI assistant provides general health information and triage guidance, not diagnosis; emergency cases escalate to 999.
