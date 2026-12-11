# Kryzora Solutions Business Hub

**Tagline:** Innovate | Build | Scale

Kryzora Solutions Business Hub is a mobile-first client operations and growth portal built for small and home-based businesses selling on Instagram, WhatsApp groups, and lean storefronts. Each registered business receives a rule-based Growth Roadmap, one dedicated Focal Person, and unified tracking for service requests, quotes, deliverables, content calendars, Meta ad results, product evaluations, suppliers, COD orders, invoices, and messages.

---

## Tech Stack (Vercel Serverless)

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict), Node.js runtime
- **Styling & UI:** Tailwind CSS design tokens, hand-styled Radix UI primitives, `lucide-react`, Recharts, `IBM Plex Serif` / `IBM Plex Sans` / `Noto Naskh Arabic`
- **Internationalization:** `next-intl` (English `en` & Urdu `ur` with full RTL layout support)
- **Database:** PostgreSQL + Prisma ORM (`DATABASE_URL` pooled + `DIRECT_URL` direct)
- **Auth & Security:** Auth.js v5 Credentials + `bcryptjs` (cost 12), HTTP-only JWT cookies, role-based middleware + per-action tenant isolation (`businessId`), Zod validation, security headers (CSP, X-Frame-Options, etc.), Upstash Redis rate limiting with PostgreSQL fallback
- **Files, Email & Scheduling:** Vercel Blob client uploads (PNG/JPG/PDF up to 4 MB), Resend transactional emails (console mock fallback), SWR 10-second polling chat behind `MessagingTransport`, Vercel Schedules (`vercel.json` -> `/api/cron/reminders`)
- **PWA:** Web app manifest, SVG icons, minimal service worker, and `/offline` fallback

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and configure your PostgreSQL connection strings and `AUTH_SECRET`:
   ```bash
   cp .env.example .env.local
   ```
3. Run migrations and seed demo data:
   ```bash
   npx prisma migrate deploy
   SEED_DEMO=true npm run db:seed
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

---

## Environment Variables

Documented in [`.env.example`](.env.example):

- `DATABASE_URL` — Pooled PostgreSQL connection string (Neon/Supabase/Prisma Postgres)
- `DIRECT_URL` — Direct (unpooled) PostgreSQL connection string for Prisma migrations (note: `scripts/prisma-build.mjs` also automatically maps `DATABASE_URL_UNPOOLED` or `POSTGRES_URL_NON_POOLING` if provided by Vercel Marketplace integrations)
- `AUTH_SECRET` — Random 32+ byte secret (`openssl rand -base64 32`)
- `AUTH_URL` — Canonical app URL (`http://localhost:3000` locally, `https://yourdomain.com` in production)
- `NEXT_PUBLIC_APP_URL` — Public base URL used in transactional email links
- `RESEND_API_KEY` — Resend API key (if omitted, emails log cleanly to the server console)
- `EMAIL_FROM` — Sender email address
- `CONTACT_NOTIFY_EMAIL` — Optional inbox email notified on public Contact Us submissions
- `BLOB_READ_WRITE_TOKEN` — Vercel Blob token for client uploads
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — Optional Upstash Redis rate limiting (falls back to PostgreSQL `RateLimitEntry` table when omitted)
- `CRON_SECRET` — Random 16+ char secret used by Vercel Schedules when calling `/api/cron/reminders`
- `SEED_DEMO` — `"true"` only for one-time demo seeding. **NEVER set `SEED_DEMO=true` on a real production database.**

---

## Demo Accounts (Password: `Demo@12345`)

- **Admin:** `admin@kryzora.test`
- **Focal Person:** `focal1@kryzora.test`
- **Team Member (Designer):** `team1@kryzora.test`
- **Business Owner 1 (Instagram clothing brand):** `owner1@kryzora.test`
- **Business Owner 2 (WhatsApp home bakery):** `owner2@kryzora.test`

---

## Step-by-Step Vercel Deployment

1. **Create a free PostgreSQL database** (Neon recommended) and copy the pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) connection strings.
2. **Push to GitHub and import into Vercel** using the Next.js framework preset.
3. **Add all environment variables** from `.env.example` in Vercel Project Settings (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`, plus optional Resend / Blob / Upstash keys).
4. **Build command:** Set Vercel Build Command to `npm run vercel-build` (runs `scripts/prisma-build.mjs deploy` which executes `prisma generate`, `prisma migrate deploy` when DB env vars are present, and `next build`).
5. **Scheduled reminders:** `vercel.json` configures a daily schedule (`0 8 * * *`) calling `/api/cron/reminders` protected by `CRON_SECRET`.
6. **Seed once for demo (optional):** Locally point `.env.local` to your hosted database and run `SEED_DEMO=true npm run db:seed`. Keep `SEED_DEMO=false` in Vercel settings and never run demo seeding on a live production database with real customer data.
7. **Custom domain:** Attach your domain in Vercel and update `AUTH_URL` and `NEXT_PUBLIC_APP_URL` to match.
8. **Serverless safety:** No local disk writes, in-memory state, or long-running processes are used anywhere.

---

## Testing

- **Typecheck & Lint:**
  ```bash
  npm run typecheck
  npm run lint
  ```
- **Unit tests (Vitest — roadmap rules, tenant isolation, permissions, stage transitions):**
  ```bash
  npm test
  ```
- **End-to-end test (Playwright):**
  ```bash
  npm run test:e2e
  ```

---

## What Is Mocked in This MVP

1. **Transactional Emails:** When `RESEND_API_KEY` is omitted, `sendTransactionalEmail` operates in mock mode and logs full email payloads to the server console.
2. **Payments:** No live payment gateway is wired; owners view Admin-configured bank/wallet instructions and submit a `"I have paid"` confirmation (`PaymentClaim`), which Focal Persons/Admins verify manually.
3. **Chat Transport:** Uses SWR 10-second polling (`/api/messages`) behind `src/lib/messaging/transport.ts` rather than persistent WebSockets.
4. **File Upload Fallback:** Direct browser uploads use `@vercel/blob/client`; if `BLOB_READ_WRITE_TOKEN` is unset in local/preview testing, forms gracefully allow pasting a document/image URL.

## Recommended Next Steps

1. Integrate a local payment gateway (PayFast / JazzCash / Stripe) with webhook verification for automatic invoice settlement.
2. Connect WhatsApp Business Cloud API so owners receive critical quote/deliverable alerts directly on WhatsApp.
3. Swap `PollingMessagingTransport` in `src/lib/messaging/transport.ts` for Pusher or Ably for sub-second real-time messaging.
4. Wrap the PWA with Capacitor or TWA for Play Store distribution.
