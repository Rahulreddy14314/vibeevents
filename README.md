# RapidCrew — Festival & Comic Con Student Volunteer Platform

RapidCrew (configurable in a single constant inside `src/lib/config.ts` via `APP_CONFIG.name`) is a full-stack Next.js 15 + Supabase platform for college-student event organisers running live concerts, Comic Cons, and campus tours staffed by student volunteers.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), TypeScript (strict), Tailwind CSS v4
- **UI & Motion:** shadcn/ui-style Radix primitives, Framer Motion, GSAP + ScrollTrigger, Lenis, React Three Fiber (lazy-loaded hero stage), Recharts
- **Backend & Security:** Supabase Postgres, Auth (Email/Password + Google OAuth), Storage (`posters` public, `ids` private), Row-Level Security (RLS) on every table, `@supabase/ssr` middleware
- **Validation & Utilities:** Zod + React Hook Form, TanStack Table, Resend (branded HTML transactional emails), `qrcode.react`, `html5-qrcode`, `jspdf`, `canvas-confetti`

---

## Project Tree

```text
├── .env.example
├── .prettierrc
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── tsconfig.json
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql
│   └── seed.sql
└── src/
    ├── middleware.ts
    ├── types/
    │   └── database.ts
    ├── lib/
    │   ├── config.ts
    │   ├── email.ts
    │   ├── pdf-pass.ts
    │   ├── posters.ts
    │   ├── rate-limit.ts
    │   ├── utils.ts
    │   ├── validations.ts
    │   └── supabase/
    │       ├── admin.ts
    │       ├── client.ts
    │       ├── middleware.ts
    │       └── server.ts
    ├── components/
    │   ├── admin/
    │   │   ├── applications-table-client.tsx
    │   │   ├── event-builder-client.tsx
    │   │   ├── overview-charts.tsx
    │   │   └── qr-checkin-client.tsx
    │   ├── auth/
    │   │   └── google-oauth-button.tsx
    │   ├── landing/
    │   │   ├── hero-stage-canvas.tsx
    │   │   └── landing-showcase.tsx
    │   ├── shared/
    │   │   ├── animated-counter.tsx
    │   │   ├── brand-logo.tsx
    │   │   ├── command-palette.tsx
    │   │   ├── custom-cursor.tsx
    │   │   ├── magnetic-button.tsx
    │   │   └── theme-toggle.tsx
    │   ├── ui/
    │   │   ├── badge.tsx
    │   │   ├── button.tsx
    │   │   ├── card.tsx
    │   │   ├── dialog.tsx
    │   │   ├── input.tsx
    │   │   └── radix-controls.tsx
    │   └── volunteer/
    │       ├── application-detail-client.tsx
    │       ├── application-wizard.tsx
    │       └── notifications-bell.tsx
    └── app/
        ├── globals.css
        ├── layout.tsx
        ├── page.tsx
        ├── error.tsx
        ├── not-found.tsx
        ├── robots.ts
        ├── sitemap.ts
        ├── actions/
        │   ├── admin.ts
        │   ├── auth.ts
        │   └── volunteer.ts
        ├── api/
        │   ├── reminders/route.ts
        │   ├── upload-id/route.ts
        │   └── upload-poster/route.ts
        ├── auth/callback/route.ts
        ├── login/page.tsx
        ├── signup/page.tsx
        ├── forgot-password/page.tsx
        ├── reset-password/page.tsx
        ├── dashboard/
        │   ├── layout.tsx
        │   ├── loading.tsx
        │   ├── page.tsx
        │   ├── applications/[id]/
        │   │   ├── loading.tsx
        │   │   └── page.tsx
        │   └── events/[slug]/
        │       ├── loading.tsx
        │       ├── page.tsx
        │       └── apply/page.tsx
        └── admin/
            ├── login/page.tsx
            └── (console)/
                ├── layout.tsx
                ├── loading.tsx
                ├── page.tsx
                ├── applications/page.tsx
                ├── audit/page.tsx
                ├── events/
                │   ├── page.tsx
                │   └── [id]/checkin/page.tsx
                └── volunteers/page.tsx
```

---

## 1. Supabase Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and run `supabase/migrations/0001_init.sql`. This creates:
   - All tables, enums, indexes, and triggers (`handle_new_user`, `handle_application_status_change`, `protect_profile_role`).
   - Strict RLS policies across every table.
   - Storage buckets `posters` (public read, admin write) and `ids` (private, owner + admin read/write).
3. Run `supabase/seed.sql` in **SQL Editor** to load:
   - 2 admin users (`arjun.organiser@crewpass.example`, `zoya.ops@crewpass.example` — password `CrewPassAdmin!2026`)
   - 12 volunteer users (`ananya.rao@campus.example` … `dev.malhotra@campus.example` — password `Volunteer!2026`)
   - 4 sample events (*Sunidhi Chauhan Live*, *Hyderabad Comic Con*, *Neon Static: Indie Music Night*, *Campus Cosplay Masquerade*) with days, roles, and 12 mixed-status applications.
4. Configure **Authentication → Providers**:
   - Enable **Email** (and toggle "Confirm email" ON for production verification).
   - Enable **Google** OAuth and paste your Google Client ID & Secret.
5. Configure **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` (or your production domain)
   - Additional Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://your-domain.com/auth/callback`

---

## 2. How to Create a New Admin User

Admin accounts have no public signup route. To create or promote an admin:

1. Create the user in **Supabase Dashboard → Authentication → Users → Add User** (or have them sign up once).
2. Run this SQL in **Supabase SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'new.organiser@yourdomain.com';
```

3. Sign in at `/admin/login`. Non-admin accounts are automatically signed out and rejected.

---

## 3. Environment Setup & Local Run

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `EMAIL_FROM` (e.g. `CrewPass <crew@yourdomain.com>`)
- `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000` locally)

Install dependencies & start the dev server:

```bash
npm install
npm run dev
```

Verify typecheck, lint, and production build:

```bash
npm run typecheck
npm run lint
npm run build
```

---

## 4. Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it in **Vercel**.
2. In **Vercel → Project Settings → Environment Variables**, add all 6 variables from `.env.example`, setting `NEXT_PUBLIC_SITE_URL` to your production URL (e.g. `https://crewpass.yourdomain.com`).
3. Deploy the project.
4. In **Supabase → Authentication → URL Configuration**:
   - Update **Site URL** to `https://your-vercel-domain.vercel.app` (or custom domain).
   - Add `https://your-vercel-domain.vercel.app/auth/callback` to **Redirect URLs**.
5. In **Vercel → Domains**, attach your custom domain, verify DNS, and add the domain's `/auth/callback` URL to Supabase Redirect URLs and Google Cloud OAuth Authorized Redirect URIs.
6. Verify your sending domain in **Resend** so transactional emails deliver reliably.

---

## 5. Manual QA Checklist

### Volunteer Flow
- [ ] Visit `/` — verify kinetic hero headline, interactive R3F particles, marquee, horizontal-scroll event cards, counters, 3-step section, testimonials, FAQ.
- [ ] Sign up at `/signup` — verify email verification prompt and `profiles` row creation in Supabase.
- [ ] Sign in at `/login` (email/password & Google OAuth) — verify redirect to `/dashboard`.
- [ ] On `/dashboard`, confirm KPI counters, open events grid, notifications bell unread count, and `Cmd/Ctrl+K` command palette.
- [ ] Open `/dashboard/events/hyderabad-comic-con` — confirm halftone + comic-panel styling, shift call times, roles, and perks.
- [ ] Complete all 6 steps of `/dashboard/events/[slug]/apply`:
  - [ ] Refresh mid-way and confirm `localStorage` draft restores.
  - [ ] Upload College ID & Govt ID (≤5MB jpg/png/pdf) and confirm preview.
  - [ ] Attempt to mismatch e-signature — verify Zod blocks advancement.
  - [ ] Submit — verify confetti, confirmation email, and redirect to `/dashboard/applications/[id]`.
- [ ] On `/dashboard/applications/[id]`, download the PDF summary, test editing while `pending`, and test duplicate-application block when revisiting `/apply`.
- [ ] Once accepted by an admin, verify the `"You're in!"` card, assigned role, confirmed days, call time, and QR code pass render.

### Admin Flow
- [ ] Attempt to log into `/admin/login` with a volunteer account — confirm immediate sign-out + error message.
- [ ] Log into `/admin/login` with an admin account — confirm redirect to `/admin`.
- [ ] Inspect `/admin` KPIs, Recharts applications/day area chart, per-event funnel, slot progress bars, and recent activity feed.
- [ ] On `/admin/events`, create/edit an event with poster upload, multi-day schedule, roles, and live card preview.
- [ ] On `/admin/applications`, test filters (event, status, day, role, college, year), search, column toggle, CSV export, bulk status update, and single-application drawer review (signed ID links, day confirm/decline, role assignment, Accept/Waitlist/Reject + Resend email).
- [ ] On `/admin/events/[id]/checkin`, test QR camera scan and manual search check-in/check-out + live attendance counters.
- [ ] Inspect `/admin/volunteers` and `/admin/audit`.
