# DelTrack

Personal consumer package tracking web application built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Leaflet (OpenStreetMap)**, **Supabase / PostgreSQL**, and **AfterShip**.

## Key Features

- **Live Multi-Carrier Tracking:** Automatic carrier detection with check-digit verification (UPS, USPS, FedEx, DHL, Amazon, OnTrac, LaserShip, Canada Post, Royal Mail) + server-side AfterShip syncing and idempotent checkpoint storage in Supabase.
- **Interactive GPS Route Map:** Keyless OpenStreetMap view per package that opens recentered on the package's current location, plots exact checkpoint GPS coordinates, and switches cleanly between current zoom and full route.
- **Mobile-First PWA:** Installable via **Add to Home Screen** (`/manifest.webmanifest`, dynamic app icons) with native-feel **swipe-down-to-refresh**.
- **Personal Passcode Lock:** Optional single-owner passcode gate (`APP_PASSCODE`) protecting pages and API routes with a 30-day `HttpOnly` HMAC-signed session cookie.
- **Automatic Webhook Updates:** `POST /api/webhooks/aftership` verifies AfterShip's `aftership-hmac-sha256` signature and automatically updates Supabase when carriers scan your packages.
- **Light / System / Dark Theme:** Zero-flash theme preference inside the Profile & Settings menu.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run `supabase/migrations/001_init_deltrack.sql` in your Supabase **SQL Editor**.
3. Copy `.env.example` to `.env.local` and fill in your credentials (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `TRACKING_PROVIDER=aftership`, `TRACKING_API_KEY`).
4. Start the dev server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel + Your Custom Domain

1. Push `deltrack/` to GitHub (never commit `.env.local` — it is gitignored).
2. Import the repository at [vercel.com](https://vercel.com) (Hobby plan is free for personal use).
3. Add these **Environment Variables** in Vercel:
   - `SUPABASE_URL`
   - `SUPABASE_SECRET_KEY`
   - `TRACKING_PROVIDER` = `aftership`
   - `TRACKING_API_KEY`
   - `APP_PASSCODE` *(choose a strong private passcode to protect your domain)*
   - `APP_SESSION_SECRET` *(optional random string)*
   - `AFTERSHIP_WEBHOOK_SECRET` *(after adding the webhook below)*
4. In Vercel → **Settings → Domains**, add your custom domain and configure the DNS record shown by Vercel.
5. *(Optional automatic updates)* In AfterShip → **Settings → Webhooks**, add:
   - URL: `https://your-domain.com/api/webhooks/aftership`
   - Copy the webhook secret into Vercel as `AFTERSHIP_WEBHOOK_SECRET` and redeploy.

## Scripts

```bash
npm run dev       # Local development server
npm test          # Unit tests (carrier detection, validation, auth, webhooks, mappers, geo)
npm run lint      # ESLint
npm run build     # Production build
```
