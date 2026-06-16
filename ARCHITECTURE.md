# Teriyaki Turf — Technical & Functional Architecture

> **Scope note.** This document reflects the architecture as actually implemented in the
> repository (Next.js 15 App Router, Prisma/PostgreSQL, NextAuth, Stripe). It supersedes the
> description in `CLAUDE.md`, which still describes an earlier Vite + React single-page
> prototype and is out of date.

---

## 1. System Overview & Purpose

**Teriyaki Turf** is a hyperlocal, subscription-style web application that gives Kansas City
homeowners a personalized, season-by-season lawn care plan. The entire product is tuned to a
**single market** — the KC metro, **USDA Zone 6a**, and the region's heavy **clay soil** — which
is what lets it give concrete, opinionated guidance ("apply pre-emergent before soil hits 55 °F")
rather than the generic advice of national tools. KC coordinates (`38.9717, -94.6672`) are
hardcoded in the weather and cron services.

### Core value proposition

- **Live soil-temperature triggers.** A weather service polls real soil temperature and converts
  it into actionable lawn states (dormant → pre-emergent window open → window closing → summer
  stress → overseeding).
- **A concrete, sequenced task plan.** A fixed annual schedule of ~8 tasks (pre-emergents,
  fertilizers, grub control, mowing heights) each carries a product, label rate, dollar/time
  estimate, application window, and a plain-English "why it matters for KC clay."
- **Auto-computed shopping list & quantities.** Product amounts are calculated from the user's
  lawn square footage (`lbs = (sqft / 1000) × labelRate`).
- **Weekly reminder emails.** A cron job emails paid users when a task window opens, personalized
  with their city, lawn size, and the live soil temperature.

### Business model

Freemium with a single **$67 one-time "lifetime" purchase** (`lawn_plan_lifetime`) that unlocks
the full plan, calendar, checklist, milestones, and shopping list. Two email-capture waitlists
(a Year-2 private-label **fertilizer** pre-sell and a future **multi-property** dashboard) seed
future revenue lines.

---

## 2. Functional Architecture

### 2.1 User roles / states

The app has no admin UI; "roles" are really **entitlement tiers** derived from auth + payment
state (`src/types/index.ts`, `src/hooks/useUserState.ts`):

| State | How reached | Capabilities |
|---|---|---|
| **Guest** | No session; lawn prefs in `localStorage` only | Marketing pages, weather widget, calculators, plan teaser (gated content blurred/locked) |
| **Free** | Email captured (signup or `markFree`) | Same as guest + account; lawn profile persisted server-side; still locked out of paid plan content |
| **Paid** | `User.planPurchased === true` after Stripe checkout | Full dashboard, checklist, calendar, milestones, shopping list with product names + quantities, weekly reminder emails |

`isPaid` is **server-verified** — read from the JWT (`token.planPurchased`, refreshed from the DB
on every token cycle) and enforced at the edge, so it cannot be spoofed from the browser.

### 2.2 Key business logic

- **Plan task model** (`src/lib/planTasks.ts`, `PLAN_TASKS`): a hardcoded, KC-specific annual task
  list. Each `LawnTask` has a `tier` (1–5 priority), `dueDate`/`dueRange` strings, `labelRate`,
  `productName`, `taskType`, compliance badges, and cost/time estimates.
- **Hero-task selection** (`selectHeroTask`): surfaces the single highest-priority incomplete task
  (lowest tier number wins).
- **Season progress** (`computeSeasonProgress`): of the tasks whose window has already opened, how
  many are complete → `ahead` (≥80%) / `on-track` (≥50%) / `behind`, driving the progress bar and
  post-completion toast copy.
- **Shopping-list builder** (`buildShoppingList`): the access-control boundary for paid product
  data. Free/guest users receive `{ products: [], isLocked: true }` — **no product names or
  quantities ever leave the function** for them. Paid users get a deduplicated buy list with
  quantities totaled for their lawn and the soonest-due window surfaced.
- **Quantity & savings math** (`src/types/index.ts`): `calculateQuantity` and `calculateSavings`
  (annual pro vs. DIY cost comparison used by the savings counter).
- **Soil-temperature state machine** (`src/app/api/weather/route.ts`): maps a live soil reading to
  one of five lawn states plus a human-readable alert.

> **Note on completion tracking:** task completion is stored **client-side in `localStorage`**
> (`tt_task_completions`), not in the database. The reminder cron is therefore *window-driven*
> (it reminds about windows opening this week) rather than per-user completion-aware.

### 2.3 Major use cases / workflows

1. **Onboarding / capture** — visitor enters ZIP & lawn size → measures lawn via Google Maps
   (`/measure`, `LawnMeasurementMap`) → email captured (synced to Kit) → free account.
2. **Purchase / unlock** — free user hits the `/plan` upsell → `POST /api/stripe/checkout` creates
   a Stripe Checkout Session → Stripe redirects back to `/dashboard?unlocked=true` → the
   **webhook** (`/api/stripe/webhook`) flips `planPurchased` and records the `Purchase`.
3. **Plan execution** — paid user works the dashboard hero task, checklist, calendar, and
   milestones; marks tasks complete (localStorage); views the auto-built shopping list.
4. **Weekly nudge** — Vercel Cron → `/api/cron/task-reminders` → emails all paid, opted-in users
   the task whose window opens within 7 days, with live soil temp via Resend.
5. **Account lifecycle** — credentials or Google sign-in, password reset (token + Resend email),
   profile/settings edits, reminder opt-out.
6. **Future-demand capture** — fertilizer and multi-property waitlist submissions (DB + Kit tag).

---

## 3. Technical Architecture

### 3.1 High-level topology

```
                         ┌──────────────────────────────────────────────┐
                         │              Browser (React 18)               │
                         │  Next.js App Router pages + client components  │
                         │  next-auth/react session · localStorage prefs │
                         └───────────────┬──────────────────────────────┘
                                         │ HTTPS
                         ┌───────────────▼──────────────────────────────┐
                         │        Vercel (Next.js 15 runtime)            │
                         │                                                │
   Edge middleware ─────►│  middleware.ts  → gate /dashboard /checklist  │
   (paid-route guard)    │                    /milestones /calendar      │
                         │                                                │
                         │  Route handlers (/api/*)   Server components   │
                         │  ─ auth, stripe, weather,  RSC data fetching   │
                         │    cron, waitlists, user                       │
                         │                                                │
                         │  Vercel Cron ──► /api/cron/task-reminders      │
                         └───┬───────────┬───────────┬──────────┬────────┘
                             │ Prisma    │           │          │
                   ┌─────────▼──┐  ┌─────▼────┐ ┌────▼────┐ ┌───▼──────────┐
                   │ PostgreSQL │  │  Stripe  │ │ Resend  │ │ Kit /        │
                   │ (Supabase) │  │ payments │ │ email   │ │ ConvertKit   │
                   └────────────┘  └──────────┘ └─────────┘ └──────────────┘
                             │
            External read-only APIs (no DB): Open-Meteo (weather/soil temp),
            Google Maps JS API (lawn measurement, browser-side)
```

- **Single deployable**: one Next.js app on Vercel; no separate backend service. "Backend" =
  App Router **route handlers** (`src/app/api/**`) + **server components** + **server actions**
  (`src/app/settings/actions.ts`).
- **Access control at the edge**: `src/middleware.ts` (`withAuth`) blocks the paid route group
  before any RSC/data payload is rendered, so gated content can't be scraped by guests/free users.

### 3.2 Technology stack

| Layer | Technology |
|---|---|
| Framework | **Next.js 15.5** (App Router), **React 18**, **TypeScript 5** (strict) |
| Styling | **Tailwind CSS 3.4**, custom theme (`tailwind.config.ts`), Google Fonts, **lucide-react** icons |
| Auth | **NextAuth v4** (`next-auth`) — JWT sessions, Google OAuth + Credentials, `@auth/prisma-adapter`, **bcryptjs** |
| ORM / DB | **Prisma 6** → **PostgreSQL** (hosted on **Supabase**) |
| Payments | **Stripe** (`stripe` SDK, Checkout + webhooks) |
| Transactional email | **Resend** (password resets, weekly reminders) |
| Marketing email | **Kit / ConvertKit** v3 API (list capture + tags) |
| Maps | **Google Maps JS API** (`@googlemaps/js-api-loader`) for lawn-area measurement |
| Weather | **Open-Meteo** (keyless) for current weather + soil temperature; OpenWeatherMap optional |
| Hosting / infra | **Vercel** (build, edge middleware, Cron, env management) |
| CI | **GitHub Actions** — `tsc --noEmit` + `next build` |
| Lint | ESLint (`eslint-config-next`); ignored during production builds |

### 3.3 Data model & flow

**Database:** a single PostgreSQL instance on Supabase, reached **exclusively through Prisma**
using a privileged connection role (`DATABASE_URL` pooled, `DIRECT_URL` direct for migrations).
The app does **not** use Supabase client libraries or the PostgREST/GraphQL Data API.

Prisma models (`prisma/schema.prisma`):

| Model | Purpose |
|---|---|
| `User` | Identity + lawn profile (`zip`, `lawnSqft`, `grassType`) + entitlement (`planPurchased`, `purchasedAt`) + `emailReminders` opt-out |
| `Account`, `Session`, `VerificationToken` | NextAuth adapter tables (Google OAuth links, etc.) |
| `PasswordResetToken` | Custom single-use, expiring reset tokens |
| `Purchase` | Stripe purchase records (session id, payment intent, amount cents, product type) |
| `FertilizerWaitlist` | Year-2 private-label pre-sell capture (`@@map("fertilizer_waitlist")`) |
| `MultiPropertyWaitlist` | Interest capture for a not-yet-built multi-property dashboard |

**Data-flow highlights:**

- **Entitlement read path:** DB `User.planPurchased` → refreshed into the JWT on every `jwt`
  callback → exposed on `session.user` → consumed by middleware (server enforcement) and
  `useUserState` (client UX).
- **Purchase write path:** Stripe webhook verifies signature → single Prisma `$transaction`
  creates the `Purchase` and sets `planPurchased = true` (idempotent via unique `stripeSessionId`).
- **Client-side state:** lawn preferences (`tt_sqft`, `tt_zip`, `tt_grass`, `tt_email`) and task
  completions (`tt_task_completions`) live in `localStorage` — treated as non-sensitive UX state.
- **Static plan data:** `PLAN_TASKS` is compiled into the bundle, not stored in the DB.

### 3.4 APIs & integration points

**Internal route handlers** (`src/app/api/**`):

| Endpoint | Method | Purpose | Protection |
|---|---|---|---|
| `/api/auth/[...nextauth]` | * | NextAuth (sign-in, callbacks, session) | NextAuth |
| `/api/auth/signup` | POST | Email/password account creation | Rate limit 5/10 min; input validation |
| `/api/auth/forgot-password` | POST | Issue reset token + email | Rate limit 3/15 min |
| `/api/auth/reset-password` | POST | Consume reset token | Rate limit 10/15 min |
| `/api/stripe/checkout` | POST | Create Checkout Session ($67) | Requires authenticated session |
| `/api/stripe/webhook` | POST | Mark user paid, record purchase | Stripe signature verification |
| `/api/stripe/verify` | — | Confirm checkout/session status | — |
| `/api/cron/task-reminders` | GET | Weekly reminder emails | `CRON_SECRET` bearer/header |
| `/api/weather` | GET | Current weather + soil temp + state | Public; cached 30 min |
| `/api/user/profile` | — | Read/update lawn profile | Session |
| `/api/user-count` | GET | Social-proof user count | Public |
| `/api/waitlist/fertilizer` | POST | Fertilizer waitlist capture | — |
| `/api/multi-property-waitlist` | POST | Multi-property interest capture | — |

**External services:** Stripe (payments/webhooks), Resend (transactional email), Kit/ConvertKit
(list + tags; best-effort, never blocks the user flow), Google Maps (browser-side measurement),
Open-Meteo (server-side weather/soil temp, keyless, 30-min revalidation).

---

## 4. Security & Deployment

### 4.1 Authentication

- **NextAuth v4, JWT session strategy** (`src/lib/auth.ts`). Two providers:
  - **Credentials** — email + password; passwords hashed with **bcryptjs (cost 12)**. The
    `authorize` step is **rate-limited per IP (10/10 min) before any DB/bcrypt work**, and returns
    a generic `null` on throttle to avoid revealing the limiter.
  - **Google OAuth** — on first Google sign-in the email is best-effort synced to Kit.
- **JWT enrichment:** the `jwt` callback re-fetches `planPurchased`, `lawnSqft`, `grassType`,
  `zip` from the DB each cycle so entitlement is always fresh; the `session` callback projects them
  onto `session.user`.
- **Open-redirect hardening:** the `redirect` callback compares **parsed origins** (not a prefix
  check) so lookalike domains like `teriyakiturf.com.evil.com` are rejected.
- **Password reset:** single-use, 1-hour-expiry tokens (`PasswordResetToken`) delivered via Resend.

### 4.2 Authorization

- **Edge enforcement** (`src/middleware.ts`): the route group `/dashboard`, `/checklist`,
  `/milestones`, `/calendar` is gated on `token.planPurchased === true`; unauthorized users are
  redirected to the `/plan` upsell. This is the real boundary — client redirects are UX only.
- **Content-level gating:** `buildShoppingList` returns no paid product data to non-paid users,
  enforcing entitlement in the data layer as well as at the route layer.
- **API authorization:** Stripe checkout requires a server session and uses the **server-verified
  email** (never client-supplied); the webhook verifies the Stripe signature; the cron requires
  `CRON_SECRET`.

### 4.3 Defensive controls

- **In-process rate limiter** (`src/lib/rateLimit.ts`) on all sensitive auth endpoints. Documented
  caveat: counters are per-instance on serverless and reset on cold start — intended to be swapped
  for a shared store (Upstash Redis) as traffic grows.
- **Input validation** on signup (email format/length, password 8–200 chars, ZIP `^\d{5}$`, lawn
  sqft 100–100 000).
- **Secret hygiene:** all provider secrets are server-only; only `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
  is exposed to the browser (and must be HTTP-referrer + API restricted — see `SECURITY.md`).
- **Database exposure:** RLS enabled on all tables; Prisma's privileged role bypasses it.
  Recommended belt-and-suspenders is disabling the Supabase Data API entirely (`SECURITY.md §1`).
- **Logging discipline:** payment logs reference only the Stripe session id, never PII.

### 4.4 Deployment strategy

- **Host:** Vercel. `npm run build` runs `prisma generate && next build`; `postinstall` also runs
  `prisma generate`.
- **Scheduled jobs:** `vercel.json` registers a Cron hitting `/api/cron/task-reminders` weekly
  (`0 14 * * 1` — Mondays 14:00 UTC), authorized by `CRON_SECRET`.
- **Routing config:** `next.config.mjs` permanently redirects `/app → /dashboard` and ignores
  ESLint during builds (type-check still runs in CI).
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`) on push to `main`/`master` and PRs runs
  `npm ci`, `tsc --noEmit`, and `next build` with read-only permissions and placeholder env vars.
- **Configuration:** environment-driven (`.env.example`) — auth secrets, Google OAuth/Maps, Kit,
  Resend, Stripe, Supabase `DATABASE_URL`/`DIRECT_URL`, and `CRON_SECRET`. Production requires
  `NEXTAUTH_URL` set to the real domain and live Stripe keys.

### 4.5 Pre-launch checklist (from `SECURITY.md`)

1. Verify Supabase RLS / disable Data API. 2. Restrict the Google Maps key by referrer + API.
3. Confirm all secrets are server-side and `NEXTAUTH_URL` is the production domain.
4. Run one real signup → login → Stripe checkout against the live DB to validate the end-to-end
   auth/payment flow.
